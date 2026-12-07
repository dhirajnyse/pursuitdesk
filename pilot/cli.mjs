import { mkdir, open, rm } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { backup, DatabaseSync } from "node:sqlite";
import { bootstrapCompany, createPilotServer, openDatabase } from "./server.mjs";

const command = process.argv[2];
const defaultDataParent = process.env.LOCALAPPDATA || process.env.XDG_DATA_HOME || join(homedir(), ".local", "share");
const databasePath = resolve(process.env.PILOT_DATA_DIR || join(defaultDataParent, "PursuitDesk", "Pilot"), "pursuitdesk.sqlite");
const publicDir = fileURLToPath(new URL("./public/", import.meta.url));
const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));

function requirePrivateLocation(path) {
  const within = relative(repositoryRoot, path);
  if (!isAbsolute(within) && within !== ".." && !within.startsWith(`..${sep}`)) {
    throw new Error("Choose a data or backup location outside the public demo checkout.");
  }
}

function getOptions(options) {
  return parseArgs({ args: process.argv.slice(3), options }).values;
}

async function setup() {
  requirePrivateLocation(databasePath);
  const { company, email, name } = getOptions({
    company: { type: "string" }, email: { type: "string" }, name: { type: "string" },
  });
  const password = process.env.PILOT_ADMIN_PASSWORD;
  if (!company?.trim() || !email?.trim() || !name?.trim() || !password) {
    throw new Error("Provide --company, --email, --name, and the PILOT_ADMIN_PASSWORD environment variable.");
  }
  await mkdir(dirname(databasePath), { recursive: true, mode: 0o700 });
  const db = openDatabase(databasePath);
  try {
    bootstrapCompany(db, { companyName: company, email, name, password });
    console.log("Company and administrator created.");
  } finally {
    db.close();
  }
}

async function start() {
  requirePrivateLocation(databasePath);
  const host = process.env.PILOT_HOST || "127.0.0.1";
  const port = Number(process.env.PILOT_PORT || 4180);
  const secureCookies = process.env.PILOT_SECURE_COOKIES === "1";
  const configuredOrigin = process.env.PILOT_PUBLIC_ORIGIN;
  let publicOrigin;
  if (configuredOrigin) {
    const url = new URL(configuredOrigin);
    if (url.origin !== configuredOrigin || url.protocol !== "https:") {
      throw new Error("PILOT_PUBLIC_ORIGIN must be an HTTPS origin with no trailing slash or path.");
    }
    publicOrigin = url.origin;
  }
  if ((!["127.0.0.1", "::1", "localhost"].includes(host) || publicOrigin || secureCookies)
      && (!publicOrigin || !secureCookies)) {
    throw new Error("For remote access, use an HTTPS reverse proxy and set PILOT_PUBLIC_ORIGIN and PILOT_SECURE_COOKIES=1.");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PILOT_PORT must be between 1 and 65535.");
  }
  const existing = await open(databasePath, "r").catch((error) => {
    if (error.code === "ENOENT") throw new Error("Run pilot:setup with this data directory first.");
    throw error;
  });
  await existing.close();
  const db = openDatabase(databasePath);
  const server = createPilotServer({
    db, publicDir, secureCookies, publicOrigin, workspaceRoot: repositoryRoot,
    tenderOnly: process.env.PILOT_INCLUDE_PROJECTS !== "1",
  });
  server.once("error", (error) => {
    db.close();
    console.error(`Unable to start PursuitDesk Pilot. ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    const address = host.includes(":") ? `[${host}]` : host;
    console.log(`PursuitDesk Pilot is listening at ${publicOrigin || `http://${address}:${port}`}`);
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      server.close(() => db.close());
    });
  }
}

function backupPath() {
  const { file } = getOptions({ file: { type: "string" } });
  if (!file) throw new Error("Provide --file with a path to a SQLite backup.");
  return resolve(file);
}

async function makeBackup() {
  const destination = backupPath();
  requirePrivateLocation(databasePath);
  requirePrivateLocation(destination);
  const db = new DatabaseSync(databasePath, { readOnly: true });
  try {
    const reserved = await open(destination, "wx", 0o600);
    try {
      await reserved.close();
      await backup(db, destination);
    } catch (error) {
      await rm(destination, { force: true });
      throw error;
    }
  } finally {
    db.close();
  }
  console.log(`Backup saved to ${destination}`);
}

function verifyBackup() {
  const db = new DatabaseSync(backupPath(), { readOnly: true });
  try {
    const checks = db.prepare("PRAGMA integrity_check").all();
    if (checks.length !== 1 || checks[0].integrity_check !== "ok") {
      throw new Error("The backup did not pass SQLite integrity checks.");
    }
    const counts = db.prepare(`
      SELECT (SELECT count(*) FROM companies) AS companies,
             (SELECT count(*) FROM users) AS users,
             (SELECT count(*) FROM records) AS records
    `).get();
    console.log(`Backup readable: ${counts.companies} companies, ${counts.users} users, ${counts.records} records.`);
  } finally {
    db.close();
  }
}

function revokeRestoredSessions() {
  const { confirm } = getOptions({ confirm: { type: "boolean" } });
  if (!confirm) throw new Error("Pass --confirm to sign out all accounts in the selected database.");
  requirePrivateLocation(databasePath);
  const db = new DatabaseSync(databasePath, { open: false });
  try {
    db.open();
    const result = db.prepare("DELETE FROM sessions").run();
    console.log(`Revoked ${result.changes} sessions. Account passwords and workspace records were preserved.`);
  } finally {
    if (db.isOpen) db.close();
  }
}

try {
  if (command === "setup") await setup();
  else if (command === "start") await start();
  else if (command === "backup") await makeBackup();
  else if (command === "verify-backup") verifyBackup();
  else if (command === "revoke-sessions") revokeRestoredSessions();
  else throw new Error("Expected setup, start, backup, verify-backup, or revoke-sessions.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
