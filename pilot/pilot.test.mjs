import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, readdir, rmdir, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { backup } from "node:sqlite";
import test from "node:test";
import { bootstrapCompany, createPilotServer, openDatabase } from "./server.mjs";

const password = "Pilot-example-123!";

function createClient(origin) {
  let cookie;
  return async (method, path, { body, status = 200 } = {}) => {
    const headers = { origin };
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers["content-type"] = "application/json";
    const response = await fetch(new URL(path, origin), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = response.headers.getSetCookie()[0];
    if (setCookie) cookie = setCookie.split(";", 1)[0];
    const text = await response.text();
    assert.equal(response.status, status, `${method} ${path}: ${text}`);
    return {
      text,
      headers: response.headers,
      data: response.headers.get("content-type")?.includes("application/json") ? JSON.parse(text) : undefined,
    };
  };
}

test("pilot shares work within a company, enforces company and role boundaries, and restores saved work", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "pursuitdesk-test-"));
  const db = openDatabase(join(directory, "pilot.sqlite"));
  const server = createPilotServer({ db, publicDir: directory, secureCookies: false });
  t.after(async () => {
    try {
      if (server.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    } finally {
      db.close();
      for (const file of await readdir(directory)) await unlink(join(directory, file));
      await rmdir(directory);
    }
  });

  const adminEmail = "admin@harbor.example";
  const editorEmail = "editor@harbor.example";
  const viewerEmail = "viewer@harbor.example";
  const outsiderEmail = "admin@ridge.example";
  await bootstrapCompany(db, { companyName: "Harbor Works", name: "Harbor Admin", email: adminEmail, password });
  await bootstrapCompany(db, { companyName: "Ridge Works", name: "Ridge Admin", email: outsiderEmail, password });

  const listening = once(server, "listening");
  server.listen(0, "127.0.0.1");
  await listening;
  const origin = `http://127.0.0.1:${server.address().port}`;
  const admin = createClient(origin);
  const editor = createClient(origin);
  const viewer = createClient(origin);
  const outsider = createClient(origin);

  await admin("GET", "/api/records", { status: 401 });
  await admin("POST", "/api/session", { body: { email: adminEmail, password: "Wrong-example-123!" }, status: 401 });
  const signedIn = await admin("POST", "/api/session", { body: { email: adminEmail, password } });
  assert.match(signedIn.headers.getSetCookie()[0], /(?:^|;\s*)HttpOnly(?:;|$)/i);
  const session = (await admin("GET", "/api/session")).data;
  assert.equal(session.company.name, "Harbor Works");
  assert.equal(session.user.email, adminEmail);
  assert.equal(session.user.role, "admin");

  const editorUser = (await admin("POST", "/api/users", {
    body: { email: editorEmail, name: "Harbor Editor", password, role: "editor" }, status: 201,
  })).data.user;
  await admin("POST", "/api/users", {
    body: { email: viewerEmail, name: "Harbor Viewer", password, role: "viewer" }, status: 201,
  });
  await editor("POST", "/api/session", { body: { email: editorEmail, password } });
  await viewer("POST", "/api/session", { body: { email: viewerEmail, password } });
  await outsider("POST", "/api/session", { body: { email: outsiderEmail, password } });

  const details = { type: "EOI", reference: "HW-001", client: "Port, Inc.", title: "Pier extension" };
  const initial = (await admin("POST", "/api/records", { body: details, status: 201 })).data.record;
  const recordPath = `/api/records/${initial.id}`;
  assert.equal((await editor("GET", "/api/records")).data.records[0].title, details.title);
  assert.equal((await viewer("GET", "/api/records")).data.records[0].id, initial.id);
  assert.deepEqual((await outsider("GET", "/api/records")).data.records, []);
  await outsider("PATCH", recordPath, { body: { version: initial.version, title: "Outsider update" }, status: 404 });
  await outsider("POST", "/api/records", { body: { ...details, title: "Ridge workspace only" }, status: 201 });
  assert.deepEqual((await outsider("GET", "/api/users")).data.users.map((user) => user.email), [outsiderEmail]);
  await viewer("POST", "/api/records", { body: details, status: 403 });
  await viewer("PATCH", recordPath, { body: { version: initial.version, title: "Viewer update" }, status: 403 });
  await viewer("GET", "/api/users", { status: 403 });

  const tender = (await editor("PATCH", recordPath, {
    body: { version: initial.version, type: "Tender", title: "=3+5", notes: "Internal working note" },
  })).data.record;
  assert.equal(tender.type, "Tender");
  assert.equal(tender.version, initial.version + 1);
  await admin("PATCH", recordPath, { body: { version: initial.version, title: "Stale update" }, status: 409 });
  const recordStillCurrent = (await admin("GET", "/api/records")).data.records[0];
  assert.equal(recordStillCurrent.title, "=3+5");
  assert.equal(recordStillCurrent.notes, "Internal working note");
  const exported = await admin("GET", "/api/records.csv");
  assert.match(exported.headers.get("content-type"), /text\/csv/i);
  assert.match(exported.text, /HW-001/);
  assert.match(exported.text, /"Port, Inc\."/);
  assert.match(exported.text, /'=3\+5/);
  assert.doesNotMatch(exported.text, /Ridge workspace only/);
  const project = (await admin("PATCH", recordPath, { body: { version: tender.version, type: "Project" } })).data.record;
  assert.equal(project.type, "Project");

  const csv = [
    "EOI or RFT,reference,client,title,status,startDate,endDate,amount,agreements",
    "RFT,HW-002,Port Inc,New quay,Open,05/12/2026,2026-12-10,1357939,Private commercial clause",
    "Project,hw-001,Port Inc,Duplicate,Open",
    "EOI,HW-003,Port Inc,,Open",
    "EOI,HW-004,Port Inc,Reversed dates,Open,2026-12-12,2026-12-10",
  ].join("\n");
  await editor("POST", "/api/import/preview", { body: { text: csv }, status: 403 });
  await viewer("POST", "/api/import/commit", { body: { text: csv }, status: 403 });
  const preview = (await admin("POST", "/api/import/preview", { body: { text: csv } })).data;
  assert.equal(preview.validCount, 1);
  assert.equal(preview.invalidCount, 3);
  assert.deepEqual(preview.rows.map((row) => [row.line, row.errors.length > 0]), [[2, false], [3, true], [4, true], [5, true]]);
  assert.equal((await admin("GET", "/api/records")).data.records.length, 1);
  const committed = (await admin("POST", "/api/import/commit", { body: { text: csv } })).data;
  assert.equal(committed.importedCount, 1);
  const replay = (await admin("POST", "/api/import/commit", { body: { text: csv } })).data;
  assert.equal(replay.importedCount, 0);
  const teamRecords = (await editor("GET", "/api/records")).data.records;
  assert.deepEqual(teamRecords.map((record) => record.reference).sort(), ["HW-001", "HW-002"]);
  const imported = teamRecords.find((record) => record.reference === "HW-002");
  assert.equal(imported.type, "Tender");
  assert.equal(imported.startDate, "2026-12-05");
  assert.equal(imported.endDate, "2026-12-10");
  assert.deepEqual((await outsider("GET", "/api/records")).data.records.map((record) => record.reference), ["HW-001"]);
  const postImportExport = (await admin("GET", "/api/records.csv")).text;
  assert.match(postImportExport, /HW-002/);
  assert.doesNotMatch(postImportExport, /1357939|Private commercial clause/);

  const oldViewerSession = createClient(origin);
  const viewerNewPassword = "Updated-example-viewer-123!";
  await oldViewerSession("POST", "/api/session", { body: { email: viewerEmail, password } });
  await viewer("PATCH", "/api/session", { body: { currentPassword: password, newPassword: viewerNewPassword } });
  await oldViewerSession("GET", "/api/session", { status: 401 });
  await oldViewerSession("POST", "/api/session", { body: { email: viewerEmail, password }, status: 401 });
  await viewer("GET", "/api/session");

  await admin("PATCH", `/api/users/${editorUser.id}`, { body: { active: false } });
  await editor("GET", "/api/records", { status: 401 });
  await editor("POST", "/api/session", { body: { email: editorEmail, password }, status: 401 });
  await admin("DELETE", "/api/session", { status: 204 });
  await admin("GET", "/api/session", { status: 401 });

  const restoredPath = join(directory, "restored.sqlite");
  await backup(db, restoredPath);
  const restored = openDatabase(restoredPath);
  try {
    const saved = restored.prepare("SELECT type, title FROM records WHERE id = ?").get(initial.id);
    assert.equal(saved.type, "Project");
    assert.equal(saved.title, "=3+5");
    const audit = restored.prepare("SELECT action FROM audit_events WHERE subject_id = ?").all(initial.id);
    assert.ok(audit.some((entry) => entry.action === "record.created"));
    assert.ok(audit.some((entry) => entry.action === "record.updated"));
    assert.equal(restored.prepare("PRAGMA quick_check").get().quick_check, "ok");
  } finally {
    restored.close();
  }
});
