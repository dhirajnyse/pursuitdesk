import { createHash, randomBytes, randomUUID, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { exportRecords, previewImport } from './csv.mjs';
import { initializeWorkspace, readWorkspace, saveWorkspace, accessForUser, sanitizeAccess,
  canReadWorkspaceRecord, canWriteWorkspaceRecord, configuredCategories, configuredStatuses } from './workspace.mjs';

const roles = ['admin', 'editor', 'viewer'];
const recordTypes = ['EOI', 'Tender', 'Project'];
const fields = {
  type: 10, reference: 100, client: 160, title: 240, category: 100, status: 80,
  startDate: 10, endDate: 10, owner: 160, notes: 4000, sourceSheet: 160,
};
const sessionSeconds = 12 * 60 * 60;
const signInWindow = 15 * 60_000;
const passwordOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const derivePassword = promisify(scrypt);
const absentSalt = randomBytes(16).toString('hex');
const absentHash = randomBytes(64);
const recordColumns = `
  id, version, type, reference, client, title, category, status,
  start_date AS startDate, end_date AS endDate, owner, notes, source_sheet AS sourceSheet
`;
const staticFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/pursuitdesk-mark.svg', ['pursuitdesk-mark.svg', 'image/svg+xml']],
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(path) {
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL');
    transaction(db, () => {
      const { user_version: version } = db.prepare('PRAGMA user_version').get();
      if (version === 1) return;
      if (version !== 0) throw new Error(`Unsupported pilot database version ${version}.`);
      db.exec(`
        CREATE TABLE companies (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL
        ) STRICT;
        CREATE TABLE users (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL REFERENCES companies(id),
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('admin', 'editor', 'viewer')),
          active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
          password_salt TEXT NOT NULL,
          password_hash TEXT NOT NULL
        ) STRICT;
        CREATE INDEX users_by_company ON users(company_id, email);
        CREATE TABLE sessions (
          token_hash TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id),
          expires_at INTEGER NOT NULL
        ) STRICT;
        CREATE INDEX sessions_by_user ON sessions(user_id);
        CREATE INDEX sessions_by_expiry ON sessions(expires_at);
        CREATE TABLE records (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL REFERENCES companies(id),
          version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
          type TEXT NOT NULL CHECK (type IN ('EOI', 'Tender', 'Project')),
          reference TEXT NOT NULL,
          reference_key TEXT NOT NULL,
          client TEXT NOT NULL,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          status TEXT NOT NULL,
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          owner TEXT NOT NULL,
          notes TEXT NOT NULL,
          source_sheet TEXT NOT NULL,
          updated_at INTEGER NOT NULL,
          UNIQUE(company_id, reference_key)
        ) STRICT;
        CREATE INDEX records_by_company ON records(company_id, updated_at DESC, id);
        CREATE TABLE audit_events (
          id TEXT PRIMARY KEY,
          company_id TEXT NOT NULL REFERENCES companies(id),
          user_id TEXT NOT NULL REFERENCES users(id),
          action TEXT NOT NULL,
          subject_id TEXT NOT NULL,
          occurred_at INTEGER NOT NULL,
          details TEXT NOT NULL
        ) STRICT;
        CREATE INDEX audit_by_company ON audit_events(company_id, occurred_at);
        PRAGMA user_version = 1;
      `);
    });
    initializeWorkspace(db);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function audit(db, companyId, userId, action, subjectId, details = {}) {
  db.prepare(`
    INSERT INTO audit_events (id, company_id, user_id, action, subject_id, occurred_at, details)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(randomUUID(), companyId, userId, action, subjectId, Date.now(), JSON.stringify(details));
}

function cleanText(value, label, max, { required = false, multiline = false } = {}) {
  const text = typeof value === 'string' ? value.trim() : null;
  const controls = multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/ : /[\u0000-\u001F\u007F]/;
  if (text === null || text.length > max || controls.test(text) || (required && !text)) {
    throw new HttpError(400, `${label} must ${required ? 'be present and ' : ''}contain at most ${max} characters.`);
  }
  return text;
}

function cleanEmail(value) {
  const email = cleanText(value, 'Email', 254, { required: true }).toLowerCase();
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(email)) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  return email;
}

function validPassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128 || !password.trim()) {
    throw new HttpError(400, 'Password must contain 12 to 128 characters.');
  }
  return password;
}

function cleanRole(role) {
  if (!roles.includes(role)) throw new HttpError(400, 'Choose Admin, Editor or Viewer.');
  return role;
}

function publicUser(user) {
  return {
    id: user.id, companyId: user.company_id, email: user.email, name: user.name,
    role: user.role, active: Boolean(user.active), access: accessForUser(user),
  };
}

function insertUser(db, companyId, { email, name, role, salt, hash, access = [] }) {
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw new HttpError(409, 'That email cannot be used for a new account.');
  }
  const id = randomUUID();
  db.prepare(`
    INSERT INTO users (id, company_id, email, name, role, password_salt, password_hash, access_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, companyId, email, name, role, salt, hash, JSON.stringify(access));
  return publicUser({ id, company_id: companyId, email, name, role, active: true, access_json: JSON.stringify(access) });
}

export function bootstrapCompany(db, { companyName, email, name, password }) {
  const company = {
    id: randomUUID(),
    name: cleanText(companyName, 'Company name', 160, { required: true }),
  };
  const salt = randomBytes(16).toString('hex');
  const userInput = {
    email: cleanEmail(email),
    name: cleanText(name, 'Name', 160, { required: true }),
    role: 'admin',
    salt,
    hash: scryptSync(validPassword(password), salt, 64, passwordOptions).toString('hex'),
  };
  return transaction(db, () => {
    db.prepare('INSERT INTO companies (id, name) VALUES (?, ?)').run(company.id, company.name);
    const user = insertUser(db, company.id, userInput);
    audit(db, company.id, user.id, 'company.created', company.id);
    return { company, user };
  });
}

function checkKeys(input, allowed) {
  if (Object.keys(input).some((key) => !allowed.includes(key))) {
    throw new HttpError(400, 'This request includes unsupported fields.');
  }
}

function normalizeRecord(input) {
  const record = {};
  for (const [field, limit] of Object.entries(fields)) {
    record[field] = cleanText(input[field] ?? '', field, limit, {
      required: field === 'reference' || field === 'title',
      multiline: field === 'notes',
    });
  }
  if (!recordTypes.includes(record.type)) throw new HttpError(400, 'Choose EOI, Tender or Project.');
  for (const date of [record.startDate, record.endDate]) {
    if (!date) continue;
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== date) {
      throw new HttpError(400, 'Use a valid calendar date in YYYY-MM-DD format.');
    }
  }
  if (record.startDate && record.endDate && record.startDate > record.endDate) {
    throw new HttpError(400, 'End date must be on or after start date.');
  }
  record.status ||= 'Open';
  return record;
}

function referenceKey(reference) {
  return reference.normalize('NFKC').toLowerCase();
}

function getRecord(db, companyId, id) {
  const record = db.prepare(`SELECT ${recordColumns} FROM records WHERE company_id = ? AND id = ?`).get(companyId, id);
  if (!record) throw new HttpError(404, 'Record not found.');
  return record;
}

function listRecords(db, companyId) {
  return db.prepare(`SELECT ${recordColumns} FROM records WHERE company_id = ? ORDER BY updated_at DESC, id`).all(companyId);
}

function recordParams(db, companyId, id, record) {
  const current = db.prepare('SELECT reference, reference_key FROM records WHERE company_id = ? AND id = ?').get(companyId, id);
  const key = current?.reference_key.startsWith('\u0001workspace:')
    ? current.reference_key : referenceKey(record.reference);
  const unchanged = current && referenceKey(current.reference) === referenceKey(record.reference);
  const duplicate = !unchanged && db.prepare('SELECT id, reference FROM records WHERE company_id = ? AND id <> ?')
    .all(companyId, id).some((row) => referenceKey(row.reference) === referenceKey(record.reference));
  if (duplicate) {
    throw new HttpError(409, 'That reference already exists in this company.');
  }
  return { ...record, companyId, id, key, now: Date.now() };
}

function insertRecord(db, companyId, input) {
  const record = normalizeRecord(input);
  const categories = configuredCategories(db, companyId);
  if (categories && !categories.includes(record.category)) throw new HttpError(400, 'Choose a category from the workspace list.');
  const statuses = configuredStatuses(db, companyId);
  if (statuses && !statuses.includes(record.status)) throw new HttpError(400, 'Choose a status from the workspace list.');
  const id = randomUUID();
  db.prepare(`
    INSERT INTO records (id, company_id, type, reference, reference_key, client, title,
      category, status, start_date, end_date, owner, notes, source_sheet, updated_at)
    VALUES ($id, $companyId, $type, $reference, $key, $client, $title,
      $category, $status, $startDate, $endDate, $owner, $notes, $sourceSheet, $now)
  `).run(recordParams(db, companyId, id, record));
  return { id, version: 1, ...record };
}

function updateRecord(db, companyId, id, input) {
  if (!Number.isSafeInteger(input.version) || input.version < 1) {
    throw new HttpError(400, 'A record version is required.');
  }
  const previous = getRecord(db, companyId, id);
  if (previous.version !== input.version) throw new HttpError(409, 'This record changed. Refresh before saving again.');
  const record = normalizeRecord({ ...previous, ...input });
  const categories = configuredCategories(db, companyId);
  if (categories && record.category !== previous.category && !categories.includes(record.category)) {
    throw new HttpError(400, 'Choose a category from the workspace list.');
  }
  const statuses = configuredStatuses(db, companyId);
  if (statuses && record.status !== previous.status && !statuses.includes(record.status)) {
    throw new HttpError(400, 'Choose a status from the workspace list.');
  }
  db.prepare(`
    UPDATE records SET type = $type, reference = $reference, reference_key = $key, client = $client,
      title = $title, category = $category, status = $status, start_date = $startDate, end_date = $endDate,
      owner = $owner, notes = $notes, source_sheet = $sourceSheet, updated_at = $now, version = version + 1
    WHERE company_id = $companyId AND id = $id
  `).run(recordParams(db, companyId, id, record));
  return { id, version: previous.version + 1, ...record };
}

function cookieToken(request, cookieName) {
  const prefix = `${cookieName}=`;
  const cookie = (request.headers.cookie ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix));
  const token = cookie?.slice(prefix.length);
  return /^[a-zA-Z0-9_-]{43}$/.test(token ?? '') ? token : null;
}

function tokenHash(token) {
  return token ? createHash('sha256').update(token).digest('hex') : null;
}

function findPrincipal(db, hash) {
  if (!hash) return null;
  return db.prepare(`
    SELECT u.id, u.company_id, u.email, u.name, u.role, u.active, u.access_json, c.name AS companyName
    FROM sessions AS s JOIN users AS u ON u.id = s.user_id JOIN companies AS c ON c.id = u.company_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1
  `).get(hash, Date.now());
}

function requireRole(db, hash, allowed = roles) {
  const user = findPrincipal(db, hash);
  if (!user) throw new HttpError(401, 'Sign in to continue.');
  if (!allowed.includes(user.role)) throw new HttpError(403, 'Your role does not have access to this action.');
  return user;
}

function sessionResponse(user) {
  return { user: publicUser(user), company: { name: user.companyName } };
}

function protectMutation(request, secure, publicOrigin) {
  const origin = request.headers.origin;
  const fetchSite = request.headers['sec-fetch-site'];
  const expectedOrigin = publicOrigin ?? `${secure ? 'https' : 'http'}://${request.headers.host}`;
  if ((origin && origin !== expectedOrigin) || (fetchSite && !['same-origin', 'none'].includes(fetchSite))) {
    throw new HttpError(403, 'Open PursuitDesk directly to make changes.');
  }
}

async function readJson(request, maxBytes = 32_768) {
  if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new HttpError(415, 'Send the request as JSON.');
  }
  if (Number(request.headers['content-length']) > maxBytes) throw new HttpError(413, 'This request is too large.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBytes) throw new HttpError(413, 'This request is too large.');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {
    // Keep parse errors independent of supplied data.
  }
  throw new HttpError(400, 'Send a valid JSON object.');
}

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function importPreview(db, companyId, text, tenderOnly) {
  const references = db.prepare('SELECT reference FROM records WHERE company_id = ?').all(companyId);
  try {
    return previewImport(text, references.map(({ reference }) => reference), {
      tenderOnly, statuses: configuredStatuses(db, companyId),
    });
  } catch (error) {
    throw new HttpError(400, error.message);
  }
}

function signInLimiter() {
  const counters = new Map();
  return function begin(ip, email) {
    const now = Date.now();
    const keys = [`ip:${ip}`, `user:${ip}:${email}`];
    const attempts = keys.map((key) => {
      const item = counters.get(key);
      return item && item.expiresAt > now ? item : { count: 0, expiresAt: now + signInWindow };
    });
    if (attempts[0].count >= 30 || attempts[1].count >= 8) {
      throw new HttpError(429, 'Too many password attempts. Try again later.');
    }
    keys.forEach((key, index) => {
      const item = attempts[index];
      item.count += 1;
      counters.delete(key);
      counters.set(key, item);
    });
    while (counters.size > 4096) counters.delete(counters.keys().next().value);
    return (success = false) => {
      if (success) attempts.forEach((item) => { item.count -= 1; });
    };
  };
}

export function createPilotServer({ db, publicDir, secureCookies = false, publicOrigin, workspaceRoot, tenderOnly = false }) {
  const cookieName = secureCookies ? '__Host-pursuitdesk_session' : 'pursuitdesk_session';
  const beginSignIn = signInLimiter();
  const editableFields = Object.keys(fields).filter((field) => field !== 'sourceSheet');
  const editors = ['admin', 'editor'];
  const scope = { tenderOnly };
  const enabledType = (type) => !tenderOnly || type !== 'Project';
  const admins = ['admin'];
  const configuredOrigin = publicOrigin ? new URL(publicOrigin).origin : undefined;
  let pendingHashes = 0;
  const connectedFiles = new Map([
    ['/workspace/', [fileURLToPath(new URL('./workspace.html', import.meta.url)), 'text/html; charset=utf-8']],
    ['/workspace/bridge.js', [fileURLToPath(new URL('./workspace-bridge.js', import.meta.url)), 'text/javascript; charset=utf-8']],
    ['/workspace/loader.js', [fileURLToPath(new URL('./workspace-loader.js', import.meta.url)), 'text/javascript; charset=utf-8']],
    ['/workspace/connected.css', [fileURLToPath(new URL('./connected.css', import.meta.url)), 'text/css; charset=utf-8']],
  ]);
  if (workspaceRoot) {
    connectedFiles.set('/workspace/app.js', [join(workspaceRoot, 'app.js'), 'text/javascript; charset=utf-8']);
    connectedFiles.set('/workspace/styles.css', [join(workspaceRoot, 'styles.css'), 'text/css; charset=utf-8']);
    connectedFiles.set('/workspace/exceljs.min.js', [join(workspaceRoot, 'node_modules', 'exceljs', 'dist', 'exceljs.min.js'), 'text/javascript; charset=utf-8']);
    for (const asset of ['pursuitdesk-mark.svg', 'pursuitdesk-logo-3d.svg']) {
      connectedFiles.set(`/workspace/assets/${asset}`, [join(workspaceRoot, 'assets', asset), 'image/svg+xml']);
    }
  }

  async function passwordKey(password, salt) {
    if (pendingHashes >= 4) throw new HttpError(503, 'The sign-in service is busy. Try again shortly.');
    pendingHashes += 1;
    try {
      return await derivePassword(password, salt, 64, passwordOptions);
    } finally {
      pendingHashes -= 1;
    }
  }

  function setSessionCookie(response, token, age) {
    const secureAttribute = secureCookies ? '; Secure' : '';
    response.setHeader('Set-Cookie', `${cookieName}=${token}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${secureAttribute}`);
  }

  function insertSession(userId, token) {
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .run(tokenHash(token), userId, Date.now() + sessionSeconds * 1000);
  }

  async function signIn(request, response, oldHash) {
    const { email: rawEmail, password } = await readJson(request);
    const credentialsError = new HttpError(401, 'Email or password is incorrect.');
    if (typeof rawEmail !== 'string' || rawEmail.length > 254 || typeof password !== 'string' || password.length > 128) {
      throw credentialsError;
    }
    const email = rawEmail.trim().toLowerCase();
    const finishAttempt = beginSignIn(request.socket.remoteAddress ?? 'unknown', email);
    let success = false;
    try {
      const user = db.prepare(`
        SELECT u.*, c.name AS companyName FROM users AS u JOIN companies AS c ON c.id = u.company_id
        WHERE u.email = ? AND u.active = 1
      `).get(email);
      const key = await passwordKey(password, user?.password_salt ?? absentSalt);
      const expected = user ? Buffer.from(user.password_hash, 'hex') : absentHash;
      if (!timingSafeEqual(key, expected) || !user) throw credentialsError;

      const token = randomBytes(32).toString('base64url');
      transaction(db, () => {
        const current = db.prepare('SELECT active, role, password_hash FROM users WHERE id = ?').get(user.id);
        if (!current?.active || current.password_hash !== user.password_hash) throw credentialsError;
        user.role = current.role;
        db.prepare('DELETE FROM sessions WHERE expires_at <= ? OR token_hash = ?').run(Date.now(), oldHash);
        insertSession(user.id, token);
        audit(db, user.company_id, user.id, 'session.signed_in', user.id);
      });
      success = true;
      setSessionCookie(response, token, sessionSeconds);
      json(response, 200, sessionResponse(user));
    } finally {
      finishAttempt(success);
    }
  }

  async function changePassword(request, response, hash) {
    requireRole(db, hash);
    const input = await readJson(request);
    checkKeys(input, ['currentPassword', 'newPassword']);
    const { currentPassword, newPassword } = input;
    const incorrectPassword = new HttpError(400, 'Current password is incorrect.');
    if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length > 128) throw incorrectPassword;
    validPassword(newPassword);
    if (newPassword === currentPassword) throw new HttpError(400, 'Choose a different new password.');

    const user = requireRole(db, hash);
    const previous = db.prepare('SELECT password_salt, password_hash FROM users WHERE id = ?').get(user.id);
    const finishAttempt = beginSignIn(request.socket.remoteAddress ?? 'unknown', user.email);
    let verified = false;
    try {
      const key = await passwordKey(currentPassword, previous.password_salt);
      verified = timingSafeEqual(key, Buffer.from(previous.password_hash, 'hex'));
      if (!verified) throw incorrectPassword;
    } finally {
      finishAttempt(verified);
    }

    const salt = randomBytes(16).toString('hex');
    const key = (await passwordKey(newPassword, salt)).toString('hex');
    const token = randomBytes(32).toString('base64url');
    const current = transaction(db, () => {
      const actor = requireRole(db, hash);
      const changed = db.prepare('UPDATE users SET password_salt = ?, password_hash = ? WHERE id = ? AND password_hash = ?')
        .run(salt, key, actor.id, previous.password_hash);
      if (!changed.changes) throw new HttpError(409, 'Your password changed before this request completed.');
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(actor.id);
      insertSession(actor.id, token);
      audit(db, actor.company_id, actor.id, 'user.password_changed', actor.id);
      return actor;
    });
    setSessionCookie(response, token, sessionSeconds);
    json(response, 200, sessionResponse(current));
  }

  async function handle(request, response) {
    const method = request.method;
    const url = new URL(request.url, 'http://pilot.local');
    const path = url.pathname;
    const route = `${method} ${path}`;
    const hash = tokenHash(cookieToken(request, cookieName));
    if (method !== 'GET' && method !== 'HEAD') protectMutation(request, secureCookies, configuredOrigin);

    switch (route) {
      case 'GET /api/workspace': {
        const user = requireRole(db, hash);
        return json(response, 200, readWorkspace(db, user, scope));
      }
      case 'PATCH /api/workspace': {
        requireRole(db, hash, editors);
        const input = await readJson(request, 12 * 1024 * 1024);
        checkKeys(input, ['revision', 'changes']);
        const saved = transaction(db, () => saveWorkspace(db, requireRole(db, hash, editors), input, scope));
        return json(response, 200, saved);
      }
      case 'GET /api/health':
        db.prepare('SELECT 1').get();
        return json(response, 200, { status: 'ok' });
      case 'GET /api/session':
        return json(response, 200, sessionResponse(requireRole(db, hash)));
      case 'POST /api/session':
        return signIn(request, response, hash);
      case 'PATCH /api/session':
        return changePassword(request, response, hash);
      case 'DELETE /api/session': {
        transaction(db, () => {
          const user = findPrincipal(db, hash);
          if (!user) return;
          db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash);
          audit(db, user.company_id, user.id, 'session.signed_out', user.id);
        });
        setSessionCookie(response, '', 0);
        response.writeHead(204).end();
        return;
      }
      case 'GET /api/records': {
        const user = requireRole(db, hash);
        return json(response, 200, { records: listRecords(db, user.company_id).filter((record) => enabledType(record.type) && canReadWorkspaceRecord(user, record.type)) });
      }
      case 'POST /api/records': {
        requireRole(db, hash, editors);
        const input = await readJson(request);
        checkKeys(input, editableFields);
        const record = transaction(db, () => {
          const user = requireRole(db, hash, editors);
          if (!enabledType(input.type) || !canWriteWorkspaceRecord(user, input.type)) throw new HttpError(403, 'Your account cannot edit this record type.');
          const created = insertRecord(db, user.company_id, input);
          audit(db, user.company_id, user.id, 'record.created', created.id);
          return created;
        });
        return json(response, 201, { record });
      }
      case 'GET /api/records.csv': {
        const user = requireRole(db, hash);
        const csv = exportRecords(listRecords(db, user.company_id).filter((record) => enabledType(record.type) && canReadWorkspaceRecord(user, record.type)));
        response.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="pursuitdesk-records.csv"',
        }).end(csv);
        return;
      }
      case 'POST /api/import/preview':
      case 'POST /api/import/commit': {
        requireRole(db, hash, admins);
        const input = await readJson(request, 2 * 1024 * 1024);
        checkKeys(input, ['text']);
        if (typeof input.text !== 'string') throw new HttpError(400, 'Paste or upload CSV or Excel rows.');
        const commit = route.endsWith('/commit');
        const run = () => {
          const user = requireRole(db, hash, admins);
          const { records, ...preview } = importPreview(db, user.company_id, input.text, tenderOnly);
          if (!commit) return preview;
          for (const record of records) {
            const created = insertRecord(db, user.company_id, record);
            audit(db, user.company_id, user.id, 'record.created', created.id, { source: 'import' });
          }
          if (records.length) {
            audit(db, user.company_id, user.id, 'import.committed', randomUUID(), { count: records.length });
          }
          return { ...preview, importedCount: records.length };
        };
        return json(response, 200, commit ? transaction(db, run) : run());
      }
      case 'GET /api/users': {
        const user = requireRole(db, hash, admins);
        const users = db.prepare('SELECT id, company_id, email, name, role, active, access_json FROM users WHERE company_id = ? ORDER BY email').all(user.company_id);
        return json(response, 200, { users: users.map(publicUser) });
      }
      case 'POST /api/users': {
        requireRole(db, hash, admins);
        const input = await readJson(request);
        checkKeys(input, ['email', 'name', 'password', 'role', 'access']);
        const userInput = {
          email: cleanEmail(input.email),
          name: cleanText(input.name, 'Name', 160, { required: true }),
          role: cleanRole(input.role),
          access: sanitizeAccess(input.access ?? []),
          salt: randomBytes(16).toString('hex'),
        };
        userInput.hash = (await passwordKey(validPassword(input.password), userInput.salt)).toString('hex');
        const user = transaction(db, () => {
          const actor = requireRole(db, hash, admins);
          const created = insertUser(db, actor.company_id, userInput);
          audit(db, actor.company_id, actor.id, 'user.created', created.id, { role: created.role });
          return created;
        });
        return json(response, 201, { user });
      }
    }

    const recordId = /^\/api\/records\/([0-9a-f-]{36})$/.exec(path)?.[1];
    if (method === 'PATCH' && recordId) {
      requireRole(db, hash, editors);
      const input = await readJson(request);
      checkKeys(input, [...editableFields, 'version']);
      const record = transaction(db, () => {
        const user = requireRole(db, hash, editors);
        const previous = getRecord(db, user.company_id, recordId);
        if (!enabledType(previous.type) || !enabledType(input.type) || !canWriteWorkspaceRecord(user, previous.type) || !canWriteWorkspaceRecord(user, input.type ?? previous.type)) {
          throw new HttpError(403, 'Your account cannot edit this record type.');
        }
        const updated = updateRecord(db, user.company_id, recordId, input);
        audit(db, user.company_id, user.id, 'record.updated', recordId, { version: updated.version });
        return updated;
      });
      return json(response, 200, { record });
    }

    const userId = /^\/api\/users\/([0-9a-f-]{36})$/.exec(path)?.[1];
    if (method === 'PATCH' && userId) {
      requireRole(db, hash, admins);
      const input = await readJson(request);
      checkKeys(input, ['role', 'active', 'access', 'name', 'email']);
      if ('role' in input) cleanRole(input.role);
      if ('active' in input && typeof input.active !== 'boolean') throw new HttpError(400, 'Choose whether the account is active.');
      if ('access' in input) sanitizeAccess(input.access);
      if ('name' in input) cleanText(input.name, 'Name', 160, { required: true });
      if ('email' in input) cleanEmail(input.email);
      const user = transaction(db, () => {
        const actor = requireRole(db, hash, admins);
        if (actor.id === userId && ['role', 'active', 'access'].some((key) => key in input)) {
          throw new HttpError(403, 'Ask another admin to change your access.');
        }
        const previous = db.prepare('SELECT id, company_id, email, name, role, active, access_json FROM users WHERE company_id = ? AND id = ?')
          .get(actor.company_id, userId);
        if (!previous) throw new HttpError(404, 'User not found.');
        const role = input.role ?? previous.role;
        const active = input.active ?? Boolean(previous.active);
        const name = input.name === undefined ? previous.name : cleanText(input.name, 'Name', 160, { required: true });
        const email = input.email === undefined ? previous.email : cleanEmail(input.email);
        if (db.prepare('SELECT 1 FROM users WHERE email = ? AND id <> ?').get(email, userId)) {
          throw new HttpError(409, 'That email cannot be used for this account.');
        }
        const access = input.access === undefined ? previous.access_json : JSON.stringify(sanitizeAccess(input.access));
        db.prepare('UPDATE users SET role = ?, active = ?, name = ?, email = ?, access_json = ? WHERE company_id = ? AND id = ?')
          .run(role, Number(active), name, email, access, actor.company_id, userId);
        if (!active) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
        audit(db, actor.company_id, actor.id, 'user.updated', userId, { role, active });
        return publicUser({ ...previous, role, active, name, email, access_json: access });
      });
      return json(response, 200, { user });
    }

    if (workspaceRoot && (path === '/' || path === '/workspace') && (method === 'GET' || method === 'HEAD')) {
      response.writeHead(302, { Location: '/workspace/' }).end();
      return;
    }
    const connectedAsset = workspaceRoot && connectedFiles.get(path);
    if ((method === 'GET' || method === 'HEAD') && connectedAsset) {
      const [filename, contentType] = connectedAsset;
      const contents = await readFile(filename);
      response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': contents.length })
        .end(method === 'HEAD' ? undefined : contents);
      return;
    }
    const asset = staticFiles.get(path);
    if ((method === 'GET' || method === 'HEAD') && asset && publicDir) {
      const [filename, contentType] = asset;
      try {
        const contents = await readFile(join(publicDir, filename));
        response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': contents.length })
          .end(method === 'HEAD' ? undefined : contents);
        return;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }

    throw new HttpError(404, 'Page not found.');
  }

  return createServer({ requestTimeout: 30_000, headersTimeout: 10_000 }, (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    if (secureCookies) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    handle(request, response).catch((error) => {
      if (response.destroyed || response.writableEnded) return;
      if (response.headersSent) {
        response.destroy();
        return;
      }
      request.resume();
      if (error instanceof HttpError || [400, 403, 404, 409, 413].includes(error.status)) {
        if (error.status === 413) response.setHeader('Connection', 'close');
        if (error.status === 429) response.setHeader('Retry-After', '900');
        json(response, error.status, { error: error.message });
        return;
      }
      console.error('Pilot request failed:', error.code ?? error.name);
      json(response, 500, { error: 'PursuitDesk could not complete this request.' });
    });
  });
}
