import { createHash, randomUUID } from 'node:crypto';

export const allAccessKeys = Object.freeze([
  'command', 'autopilot', 'timeMachine', 'winLab', 'decisionTwin', 'advisor', 'review', 'intake',
  'import', 'governance', 'bidDesk', 'calendar', 'risk', 'tenders', 'tenderInsights', 'projects',
  'projectInsights', 'forecast', 'clients', 'contracts', 'documents', 'reminders', 'closeout',
  'reports', 'pitch', 'buildPhase', 'membership',
]);
export const grantableAccessKeys = Object.freeze(allAccessKeys.filter((key) => !['pitch', 'buildPhase', 'membership'].includes(key)));
const commercialKeys = new Set([
  'tenderInsights', 'projectInsights', 'forecast', 'clients', 'contracts', 'reports', 'advisor',
  'autopilot', 'timeMachine', 'winLab', 'decisionTwin', 'command',
]);
const crossRecordKeys = new Set([
  'command', 'advisor', 'autopilot', 'timeMachine', 'winLab', 'decisionTwin', 'review', 'import',
  'governance', 'calendar', 'risk', 'forecast', 'clients', 'contracts', 'documents', 'reminders', 'closeout', 'reports',
]);
const prohibitedKeys = new Set(['__proto__', 'prototype', 'constructor']);
const roles = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' };
const recordTypes = ['EOI', 'Tender', 'Project'];
const defaultCategories = ['Civil', 'Digital & Telecom', 'E&I', 'Operations', 'Software'];
const coreFields = {
  type: 10, reference: 100, client: 160, title: 240, category: 100, status: 160,
  startDate: 30, endDate: 30, owner: 160, notes: 4000, sourceSheet: 160,
};
const extraTextFields = {
  department: 160, clientGroup: 160, currency: 12, valueText: 400, latestActivity: 4000,
  agreementNo: 160, loaReceived: 160, agreementReceived: 160, sourceWorkbook: 400,
};
const commercialFields = {
  valueText: '', valueAmount: null, latestActivity: '', agreementNo: '', loaReceived: '', agreementReceived: '', rounds: [],
};
const roundTextFields = {
  label: 160, receivedDate: 40, submittedPrice: 1000, targetPrice: 1000, providedPrice: 1000, response: 4000,
};
const recordKeys = ['id', 'companyId', 'version', ...Object.keys(coreFields), ...Object.keys(extraTextFields), 'valueAmount', 'rounds'];
const intakeTextFields = {
  status: 30, type: 10, reference: 100, client: 160, title: 240, category: 100,
  endDate: 30, valueText: 400, owner: 160, channel: 200, notes: 4000, convertedRecordId: 128,
};
const linkedStores = { bidDecisions: 'bidDesk', submissionReady: 'bidDesk', governanceReviews: 'governance' };
const recordSelect = `COALESCE(workspace_record_id, id) AS id, type, reference, reference_key, client, title, category, status,
  start_date AS startDate, end_date AS endDate, owner, notes, source_sheet AS sourceSheet, record_payload`;

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function parse(value, fallback) {
  return typeof value === 'string' ? JSON.parse(value) : fallback;
}

export function sanitizeAccess(access) {
  if (!Array.isArray(access) || access.length > grantableAccessKeys.length || access.some((key) => !grantableAccessKeys.includes(key))) {
    fail(400, 'Choose valid workspace sections to grant.');
  }
  return [...new Set(access)];
}

export function accessForUser(user) {
  if (String(user.role).toLowerCase() === 'admin') return [...allAccessKeys];
  const stored = Array.isArray(user.access) ? user.access : parse(user.access_json, []);
  const granted = [...new Set(stored.filter((key) => grantableAccessKeys.includes(key)))];
  return granted.length ? granted : ['tenders', 'projects'];
}

export function initializeWorkspace(db) {
  db.exec('SAVEPOINT workspace_schema');
  try {
    const columns = (table) => db.prepare(`PRAGMA table_info(${table})`).all().map(({ name }) => name);
    if (!columns('records').includes('record_payload')) {
      db.exec("ALTER TABLE records ADD COLUMN record_payload TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(record_payload))");
    }
    if (!columns('records').includes('workspace_record_id')) {
      db.exec('ALTER TABLE records ADD COLUMN workspace_record_id TEXT');
    }
    if (!columns('users').includes('access_json')) {
      db.exec("ALTER TABLE users ADD COLUMN access_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(access_json))");
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS company_workspace (
        company_id TEXT PRIMARY KEY REFERENCES companies(id),
        revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
        data_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(data_json))
      ) STRICT;
      CREATE UNIQUE INDEX IF NOT EXISTS records_workspace_id
        ON records(company_id, COALESCE(workspace_record_id, id));
    `);
    for (const [table, columnList] of [
      ['records', ''], ['users', ' OF name, email, role, active, access_json'],
    ]) {
      for (const operation of ['INSERT', 'UPDATE', 'DELETE']) {
        const row = operation === 'DELETE' ? 'OLD' : 'NEW';
        const event = operation === 'UPDATE' ? `UPDATE${columnList}` : operation;
        db.exec(`
          CREATE TRIGGER IF NOT EXISTS workspace_${table}_${operation.toLowerCase()} AFTER ${event} ON ${table}
          BEGIN
            INSERT INTO company_workspace (company_id, revision) VALUES (${row}.company_id, 1)
            ON CONFLICT(company_id) DO UPDATE SET revision = revision + 1;
          END;
        `);
      }
    }
    db.exec('RELEASE workspace_schema');
  } catch (error) {
    db.exec('ROLLBACK TO workspace_schema; RELEASE workspace_schema');
    throw error;
  }
}

function workspaceState(db, companyId) {
  const row = db.prepare('SELECT revision, data_json FROM company_workspace WHERE company_id = ?').get(companyId);
  const stored = parse(row?.data_json, {});
  return {
    revision: row?.revision ?? 0,
    stores: {
      intakeRequests: stored.intakeRequests ?? {}, bidDecisions: stored.bidDecisions ?? {},
      submissionReady: stored.submissionReady ?? {}, governanceReviews: stored.governanceReviews ?? {},
      commandMemory: stored.commandMemory ?? {},
      tenderCommandMemory: stored.tenderCommandMemory ?? {},
      categories: stored.categories ?? null,
      statuses: stored.statuses ?? null,
    },
  };
}

function categoryOptions(db, companyId, configured) {
  if (configured) return configured;
  const existing = db.prepare("SELECT DISTINCT category FROM records WHERE company_id = ? AND TRIM(category) <> ''").all(companyId);
  return [...new Set([...defaultCategories, ...existing.map(({ category }) => category)])].sort((a, b) => a.localeCompare(b));
}

export function configuredCategories(db, companyId) {
  return workspaceState(db, companyId).stores.categories;
}

export function configuredStatuses(db, companyId) {
  return workspaceState(db, companyId).stores.statuses;
}

function cleanCategories(values) {
  const categories = list(values, 200).map((value) => text(value, 100, 'Category').trim());
  if (!categories.length || categories.some((value) => !value)
    || new Set(categories.map((value) => value.toLowerCase())).size !== categories.length) {
    fail(400, 'Enter at least one category and remove blank or repeated names.');
  }
  return categories;
}

function workspaceActor(db, principal) {
  const user = db.prepare(`
    SELECT id, company_id, name, email, role, active, access_json FROM users
    WHERE id = ? AND company_id = ? AND active = 1
  `).get(principal.id, principal.company_id);
  if (!user) fail(401, 'Sign in to continue.');
  const access = new Set(accessForUser(user));
  return { ...user, access, admin: user.role === 'admin', commercial: [...access].some((key) => commercialKeys.has(key)) };
}

function publicUser(user) {
  return {
    id: user.id, companyId: user.company_id, name: user.name, email: user.email, role: roles[user.role],
    active: Boolean(user.active), access: accessForUser(user),
  };
}

function recordFromRow(row, companyId) {
  const { record_payload: payload, reference_key: key, ...core } = row;
  return {
    department: core.category, clientGroup: core.client, currency: 'AED', sourceWorkbook: '', ...commercialFields,
    ...parse(payload, {}), ...core, companyId,
  };
}

function readRecords(db, companyId) {
  const rows = db.prepare(`SELECT ${recordSelect} FROM records WHERE company_id = ? ORDER BY updated_at DESC, id`).all(companyId);
  return rows.map((row) => recordFromRow(row, companyId));
}

function canReadRecord(actor, type) {
  if (actor.admin || [...actor.access].some((key) => crossRecordKeys.has(key))) return true;
  return type === 'Project'
    ? actor.access.has('projects') || actor.access.has('projectInsights')
    : actor.access.has('tenders') || actor.access.has('tenderInsights') || actor.access.has('bidDesk');
}

function canWriteRecord(actor, type) {
  if (actor.admin) return true;
  return actor.access.has(type === 'Project' ? 'projects' : 'tenders');
}

export function canReadWorkspaceRecord(user, type) {
  return canReadRecord({ admin: user.role === 'admin', access: new Set(accessForUser(user)) }, type);
}

export function canWriteWorkspaceRecord(user, type) {
  return user.role !== 'viewer'
    && canWriteRecord({ admin: user.role === 'admin', access: new Set(accessForUser(user)) }, type);
}

function readAudit(db, actor) {
  if (!actor.access.has('governance')) return [];
  const events = db.prepare(`
    SELECT e.id, e.user_id, e.action, e.subject_id, e.occurred_at, e.details, u.name, u.role,
      COALESCE(r.workspace_record_id, r.id, '') AS workspace_record_id
    FROM audit_events AS e JOIN users AS u ON u.id = e.user_id
    LEFT JOIN records AS r ON r.company_id = e.company_id AND r.id = e.subject_id
    WHERE e.company_id = ? ORDER BY e.occurred_at DESC, e.rowid DESC LIMIT 300
  `).all(actor.company_id);
  const labels = { 'workspace.saved': 'Workspace saved', 'user.updated': 'User updated', 'user.created': 'User added',
    'session.signed_in': 'Signed in', 'session.signed_out': 'Signed out', 'company.created': 'Workspace created',
    'record.created': 'Record created', 'record.updated': 'Record updated', 'import.committed': 'Import committed' };
  return events.map((event) => {
    const report = parse(event.details, {});
    const isClientReport = event.action === 'workspace.client_event';
    return {
      id: isClientReport ? report.clientId : event.id, companyId: actor.company_id,
      ts: new Date(event.occurred_at).toISOString(), actorId: event.user_id,
      actor: event.name, role: isClientReport ? report.actorRole : roles[event.role],
      action: isClientReport ? report.action : labels[event.action] ?? event.action,
      target: isClientReport && actor.commercial ? report.target : '',
      detail: isClientReport && actor.commercial ? report.detail : '',
      recordId: isClientReport ? event.subject_id : event.action.startsWith('record.') ? event.workspace_record_id : '',
      tone: isClientReport ? report.tone : 'teal',
    };
  });
}

export function readWorkspace(db, principal, { tenderOnly = false } = {}) {
  const actor = workspaceActor(db, principal);
  const { revision, stores } = workspaceState(db, actor.company_id);
  const company = db.prepare('SELECT id, name FROM companies WHERE id = ?').get(actor.company_id);
  const users = actor.admin ? db.prepare(`
    SELECT id, company_id, name, email, role, active, access_json FROM users
    WHERE company_id = ? AND active = 1 ORDER BY email
  `).all(actor.company_id) : [actor];
  const allRecords = readRecords(db, actor.company_id);
  const records = allRecords
    .filter(({ type }) => (!tenderOnly || type !== 'Project') && canReadRecord(actor, type))
    .map((record) => actor.commercial ? record : { ...record, ...commercialFields });
  const visibleIds = new Set(records.map(({ id }) => id));
  const projected = (key) => actor.access.has(linkedStores[key])
    ? Object.fromEntries(Object.entries(stores[key]).filter(([id]) => visibleIds.has(id))) : {};
  const intakeRequests = actor.access.has('intake')
    ? Object.values(stores.intakeRequests).filter((item) => !tenderOnly || item.type !== 'Project').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((request) => actor.commercial ? request : { ...request, valueText: '' }) : [];
  const projectIds = new Set(tenderOnly ? allRecords.filter(({ type }) => type === 'Project').map(({ id }) => id) : []);
  return {
    revision,
    data: {
      company: { ...company, currency: 'AED', billingCurrency: 'USD', billingCycle: 'monthly', pricePerUser: 5 },
      accessModelVersion: 55, tenderOnly, users: users.map(publicUser), records,
      audit: readAudit(db, actor).filter((event) => !projectIds.has(event.recordId)), intakeRequests,
      categories: categoryOptions(db, actor.company_id, stores.categories),
      statuses: stores.statuses,
      bidDecisions: projected('bidDecisions'), submissionReady: projected('submissionReady'),
      governanceReviews: projected('governanceReviews'), commandMemory: actor.commercial ? (tenderOnly ? stores.tenderCommandMemory : stores.commandMemory) : {},
    },
  };
}

function object(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(400, 'A workspace change must be an object.');
  for (const key of Object.keys(value)) {
    if (prohibitedKeys.has(key) || (keys && !keys.includes(key))) fail(400, 'A workspace change includes an unsupported field.');
  }
  return value;
}

function text(value, maximum, field, multiline = false) {
  const controls = multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/ : /[\u0000-\u001F\u007F]/;
  if (typeof value !== 'string' || value.length > maximum || controls.test(value)) {
    fail(400, `${field} must contain at most ${maximum} characters.`);
  }
  return value;
}

function idValue(value) {
  if (typeof value !== 'string' || prohibitedKeys.has(value) || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value)) {
    fail(400, 'A workspace change has an invalid ID.');
  }
  return value;
}

function list(value, max) {
  if (!Array.isArray(value) || value.length > max) fail(400, 'A workspace change contains too many entries.');
  return value;
}

function ensureCompany(input, companyId) {
  if (Object.hasOwn(input, 'companyId') && input.companyId !== companyId) fail(403, 'Workspace changes must belong to your company.');
}

function isEmptyCommercial(key, value) {
  return key === 'rounds' ? Array.isArray(value) && value.length === 0 : value === commercialFields[key] || value == null;
}

function allowedRecord(actor, old, input) {
  object(input, recordKeys);
  ensureCompany(input, actor.company_id);
  const next = { ...old };
  if (!old && !recordTypes.includes(input.type)) fail(400, 'Choose EOI, Tender or Project.');
  for (const [key, limit] of Object.entries({ ...coreFields, ...extraTextFields })) {
    if (!Object.hasOwn(input, key)) continue;
    if (!actor.commercial && Object.hasOwn(commercialFields, key)) {
      if (!isEmptyCommercial(key, input[key])) fail(403, 'Commercial details require commercial access.');
      continue;
    }
    next[key] = text(input[key] ?? '', limit, key, ['notes', 'latestActivity'].includes(key));
  }
  for (const key of ['valueAmount', 'rounds']) {
    if (!Object.hasOwn(input, key)) continue;
    if (!actor.commercial) {
      if (!isEmptyCommercial(key, input[key])) fail(403, 'Commercial details require commercial access.');
      continue;
    }
    if (key === 'valueAmount') {
      if (input[key] !== null && !Number.isFinite(input[key])) fail(400, 'Record amount must be a number.');
      next[key] = input[key];
    } else {
      next.rounds = list(input.rounds, 100).map((round) => {
        object(round, ['round', ...Object.keys(roundTextFields)]);
        if (!Number.isSafeInteger(round.round) || round.round < 0) fail(400, 'Invalid negotiation round number.');
        return { round: round.round, ...Object.fromEntries(Object.entries(roundTextFields)
          .map(([field, limit]) => [field, text(round[field] ?? '', limit, field, true)])) };
      });
    }
  }
  if (!recordTypes.includes(next.type)) fail(400, 'Choose EOI, Tender or Project.');
  if (!canWriteRecord(actor, next.type) || (old && !canWriteRecord(actor, old.type))) fail(403, 'Your account cannot edit this record type.');
  return { ...next, id: input.id, companyId: actor.company_id };
}

function updateRecords(db, actor, original, result, change, stores, categories, tenderOnly) {
  object(change, ['upsert', 'remove']);
  const remove = list(change.remove ?? [], 10_000).map(idValue);
  const upsert = list(change.upsert ?? [], 10_000);
  const touched = new Set();
  for (const row of upsert) {
    object(row, recordKeys);
    const id = idValue(row.id);
    if (touched.has(id)) fail(400, 'A record change repeats the same ID.');
    touched.add(id);
    const previous = original.get(id);
    const next = allowedRecord(actor, previous, row);
    if (tenderOnly && (previous?.type === 'Project' || next.type === 'Project')) {
      fail(403, 'Projects are disabled in this workspace.');
    }
    if ((!previous || next.category !== previous.category) && !categories.includes(next.category)) {
      fail(400, 'Choose a category from the workspace list.');
    }
    if (stores.statuses && (!previous || next.status !== previous.status) && !stores.statuses.includes(next.status)) {
      fail(400, 'Choose a status from the workspace list.');
    }
    result.set(id, next);
  }
  for (const id of remove) {
    if (touched.has(id)) fail(400, 'A record change repeats the same ID.');
    touched.add(id);
    if (!original.has(id)) fail(404, 'Record not found.');
    if (tenderOnly && original.get(id).type === 'Project') fail(403, 'Projects are disabled in this workspace.');
    if (!canWriteRecord(actor, original.get(id).type)) fail(403, 'Your account cannot delete this record type.');
    result.delete(id);
  }
  if (result.size > 10_000) fail(400, 'The workspace can hold up to 10,000 records.');
  const deleteRecord = db.prepare('DELETE FROM records WHERE company_id = ? AND COALESCE(workspace_record_id, id) = ?');
  for (const id of remove) {
    deleteRecord.run(actor.company_id, id);
    for (const key of Object.keys(linkedStores)) delete stores[key][id];
  }
  const update = db.prepare(`
    UPDATE records SET type = $type, reference = $reference, reference_key = $referenceKey, client = $client,
      title = $title, category = $category, status = $status, start_date = $startDate, end_date = $endDate,
      owner = $owner, notes = $notes, source_sheet = $sourceSheet, record_payload = $payload,
      workspace_record_id = $id, version = version + 1, updated_at = $now
    WHERE company_id = $companyId AND COALESCE(workspace_record_id, id) = $id
  `);
  const insert = db.prepare(`
    INSERT INTO records (id, workspace_record_id, company_id, type, reference, reference_key, client, title, category, status,
      start_date, end_date, owner, notes, source_sheet, record_payload, updated_at)
    VALUES ($storageId, $id, $companyId, $type, $reference, $referenceKey, $client, $title, $category, $status,
      $startDate, $endDate, $owner, $notes, $sourceSheet, $payload, $now)
  `);
  for (const { id } of upsert) {
    const record = result.get(id);
    const payload = Object.fromEntries([...Object.keys(extraTextFields), 'valueAmount', 'rounds']
      .filter((key) => Object.hasOwn(record, key)).map((key) => [key, record[key]]));
    const bind = Object.fromEntries(Object.keys(coreFields).map((key) => [key, record[key] ?? '']));
    try {
      // The full tracker treats references as labels. Its row IDs distinguish records that share one.
      const parameters = { ...bind, id, companyId: actor.company_id, now: Date.now(),
        referenceKey: `\u0001workspace:${id}`, payload: JSON.stringify(payload) };
      if (original.has(id)) update.run(parameters);
      else insert.run({ ...parameters, storageId: randomUUID() });
    } catch (error) {
      if (error.errcode === 1555 || error.errcode === 2067) fail(409, 'A record ID is already in use.');
      throw error;
    }
  }
}

function recordInScope(actor, records, id) {
  const record = records.get(id);
  if (!record || !canReadRecord(actor, record.type)) fail(404, 'Record not found.');
  return record;
}

function updateIntake(actor, stores, records, change, tenderOnly) {
  if (!actor.access.has('intake')) fail(403, 'Your account cannot edit intake requests.');
  object(change, ['upsert', 'remove']);
  const intake = stores.intakeRequests;
  const touched = new Set();
  for (const input of list(change.upsert ?? [], 10_000)) {
    object(input, ['id', 'companyId', ...Object.keys(intakeTextFields), 'createdAt', 'createdBy', 'approvedAt', 'approvedBy']);
    ensureCompany(input, actor.company_id);
    const id = idValue(input.id);
    if (touched.has(id)) fail(400, 'An intake change repeats the same ID.');
    touched.add(id);
    const prior = Object.hasOwn(intake, id) ? intake[id] : undefined;
    if (tenderOnly && (prior?.type === 'Project' || input.type === 'Project')) fail(403, 'Projects are disabled in this workspace.');
    const request = { ...prior, id, companyId: actor.company_id, createdAt: prior?.createdAt ?? new Date().toISOString(),
      createdBy: prior?.createdBy ?? actor.name, approvedAt: prior?.approvedAt ?? '', approvedBy: prior?.approvedBy ?? '' };
    for (const [field, limit] of Object.entries(intakeTextFields)) {
      if (!Object.hasOwn(input, field)) continue;
      if (field === 'valueText' && !actor.commercial) {
        if (!isEmptyCommercial(field, input[field])) fail(403, 'Intake amounts require commercial access.');
        continue;
      }
      request[field] = text(input[field] ?? '', limit, field, field === 'notes');
    }
    if (!recordTypes.includes(request.type) || !['Pending', 'Approved', 'Rework'].includes(request.status)) {
      fail(400, 'Choose a valid intake type and status.');
    }
    if (request.status === 'Approved') {
      const record = recordInScope(actor, records, idValue(request.convertedRecordId));
      if (record.type !== request.type && !(request.type === 'EOI' && record.type === 'Tender')) {
        fail(400, 'An intake request must link to a matching record.');
      }
      if (prior?.status !== 'Approved' || prior.convertedRecordId !== request.convertedRecordId) {
        request.approvedAt = new Date().toISOString();
        request.approvedBy = actor.name;
      }
    } else {
      request.convertedRecordId = '';
      request.approvedAt = '';
      request.approvedBy = '';
    }
    intake[id] = request;
  }
  for (const id of list(change.remove ?? [], 10_000).map(idValue)) {
    if (touched.has(id)) fail(400, 'An intake change repeats the same ID.');
    touched.add(id);
    if (!Object.hasOwn(intake, id)) fail(404, 'Intake request not found.');
    if (tenderOnly && intake[id].type === 'Project') fail(403, 'Projects are disabled in this workspace.');
    delete intake[id];
  }
  if (Object.keys(intake).length > 10_000) fail(400, 'The workspace can hold up to 10,000 intake requests.');
}

function updateLinkedStore(actor, key, records, store, change) {
  if (!actor.access.has(linkedStores[key])) fail(403, 'Your account cannot edit this workspace section.');
  object(change, ['set', 'remove']);
  const set = object(change.set ?? {});
  for (const [id, value] of Object.entries(set)) {
    const record = recordInScope(actor, records, idValue(id));
    if (key !== 'governanceReviews' && record.type === 'Project') fail(400, 'Bid controls apply to tenders and EOIs.');
    object(value, key === 'bidDecisions' ? ['by', 'at', 'decision'] : ['by', 'at']);
    const stamped = { by: actor.name, at: new Date().toISOString() };
    if (key === 'bidDecisions') {
      if (!['Bid', 'Watch', 'No-bid'].includes(value.decision)) fail(400, 'Choose Bid, Watch or No-bid.');
      stamped.decision = value.decision;
    }
    store[id] = stamped;
  }
  for (const id of list(change.remove ?? [], 10_000).map(idValue)) {
    if (Object.hasOwn(set, id)) fail(400, 'A workspace change repeats the same ID.');
    recordInScope(actor, records, id);
    delete store[id];
  }
}

function safeMemory(value, depth = 0) {
  if (depth > 20) fail(400, 'Command memory is nested too deeply.');
  if (value === null || typeof value === 'boolean' || Number.isFinite(value)) return value;
  if (typeof value === 'string') return text(value, 250_000, 'Command memory', true);
  if (Array.isArray(value)) return list(value, 2000).map((entry) => safeMemory(entry, depth + 1));
  return Object.fromEntries(Object.entries(object(value)).map(([key, entry]) => [text(key, 200, 'Command memory key'), safeMemory(entry, depth + 1)]));
}

function updateMemory(actor, store, change) {
  if (!actor.commercial) fail(403, 'Command memory requires commercial access.');
  object(change, ['set', 'remove']);
  const set = object(change.set ?? {});
  for (const [key, value] of Object.entries(set)) {
    if (!key) fail(400, 'Command memory entries need a key.');
    store[text(key, 200, 'Command memory key')] = safeMemory(value);
  }
  for (const key of list(change.remove ?? [], 1000)) {
    text(key, 200, 'Command memory key');
    if (Object.hasOwn(set, key) || prohibitedKeys.has(key)) fail(400, 'A command memory change includes an invalid key.');
    delete store[key];
  }
  if (Object.keys(store).length > 1000) fail(400, 'The workspace can hold up to 1,000 command memory entries.');
}

function workspaceAudit(db, actor, records, entries, summary) {
  const add = db.prepare(`
    INSERT INTO audit_events (id, company_id, user_id, action, subject_id, occurred_at, details)
    VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
  `);
  for (const entry of list(entries ?? [], 100)) {
    object(entry, ['id', 'companyId', 'ts', 'actorId', 'actor', 'role', 'action', 'target', 'detail', 'recordId', 'tone']);
    ensureCompany(entry, actor.company_id);
    const clientId = idValue(entry.id);
    const eventId = createHash('sha256').update(`${actor.company_id}:workspace:${clientId}`).digest('hex');
    const subject = entry.recordId ? idValue(entry.recordId) : '';
    const details = {
      clientId, action: text(entry.action ?? '', 120, 'Audit action'), target: text(entry.target ?? '', 400, 'Audit target'),
      detail: text(entry.detail ?? '', 4000, 'Audit detail', true), actorRole: roles[actor.role],
      tone: ['teal', 'green', 'red', 'amber', 'blue'].includes(entry.tone) ? entry.tone : 'teal',
    };
    add.run(eventId, actor.company_id, actor.id, 'workspace.client_event', records.has(subject) ? subject : '', Date.now(), JSON.stringify(details));
  }
  add.run(randomUUID(), actor.company_id, actor.id, 'workspace.saved', actor.company_id, Date.now(), JSON.stringify(summary));
}

export function saveWorkspace(db, principal, input, { tenderOnly = false } = {}) {
  object(input, ['revision', 'changes']);
  const actor = workspaceActor(db, principal);
  if (actor.role === 'viewer') fail(403, 'Your account cannot edit this workspace.');
  if (!Number.isSafeInteger(input.revision) || input.revision < 0) fail(400, 'A workspace revision is required.');
  const current = workspaceState(db, actor.company_id);
  if (current.revision !== input.revision) fail(409, 'The workspace changed. Refresh before saving again.');
  const changes = object(input.changes, ['records', 'intakeRequests', ...Object.keys(linkedStores), 'commandMemory', 'audit', 'categories', 'statuses']);
  if (!Object.keys(changes).length) return { revision: current.revision };
  const stores = current.stores;
  if (Object.hasOwn(changes, 'categories')) {
    if (!actor.admin) fail(403, 'Only an administrator can manage categories.');
    stores.categories = cleanCategories(changes.categories);
  }
  if (Object.hasOwn(changes, 'statuses')) {
    if (!actor.admin) fail(403, 'Only an administrator can manage statuses.');
    const statuses = list(changes.statuses, 200).map((value) => text(value, 80, 'Status').trim());
    if (!statuses.length || statuses.some((value) => !value || value.toLowerCase() === 'all')
      || new Set(statuses.map((value) => value.toLowerCase())).size !== statuses.length) {
      fail(400, 'Enter unique status names and leave out the reserved name All.');
    }
    stores.statuses = statuses;
  }
  const original = new Map(readRecords(db, actor.company_id).map((record) => [record.id, record]));
  const records = new Map(original);
  if (Object.hasOwn(changes, 'records')) {
    updateRecords(db, actor, original, records, changes.records, stores, categoryOptions(db, actor.company_id, stores.categories), tenderOnly);
  }
  const scopedRecords = tenderOnly ? new Map([...records].filter(([, record]) => record.type !== 'Project')) : records;
  if (Object.hasOwn(changes, 'intakeRequests')) updateIntake(actor, stores, scopedRecords, changes.intakeRequests, tenderOnly);
  for (const key of Object.keys(linkedStores)) {
    if (Object.hasOwn(changes, key)) updateLinkedStore(actor, key, scopedRecords, stores[key], changes[key]);
  }
  if (Object.hasOwn(changes, 'commandMemory')) updateMemory(actor, tenderOnly ? stores.tenderCommandMemory : stores.commandMemory, changes.commandMemory);
  const payload = JSON.stringify(stores);
  const recordBytes = Buffer.byteLength(JSON.stringify([...records.values()]));
  if (Buffer.byteLength(payload) + recordBytes > 12 * 1024 * 1024) {
    fail(400, 'This workspace is too large for the pilot.');
  }
  const row = db.prepare(`
    INSERT INTO company_workspace (company_id, revision, data_json) VALUES (?, 1, ?)
    ON CONFLICT(company_id) DO UPDATE SET data_json = excluded.data_json, revision = revision + 1
    RETURNING revision
  `).get(actor.company_id, payload);
  workspaceAudit(db, actor, records, changes.audit, { revision: row.revision, sections: Object.keys(changes) });
  return { revision: row.revision };
}
