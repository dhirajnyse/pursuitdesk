import assert from 'node:assert/strict';
import test from 'node:test';
import { bootstrapCompany, createPilotServer, openDatabase } from './server.mjs';
import { readWorkspace, saveWorkspace } from './workspace.mjs';

test('full workspace keeps original data and access rules while sharing records with the pilot API', async (t) => {
  const db = openDatabase(':memory:');
  const password = 'A unique synthetic test password';
  const first = bootstrapCompany(db, { companyName: 'Cedar Works', email: 'admin@cedar.example', name: 'Cedar Admin', password });
  const second = bootstrapCompany(db, { companyName: 'Maple Works', email: 'admin@maple.example', name: 'Maple Admin', password });
  const server = createPilotServer({ db });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  async function call(path, { cookie, method = 'GET', data, status = 200 } = {}) {
    const headers = {};
    if (cookie) headers.cookie = cookie;
    if (data !== undefined) headers['content-type'] = 'application/json';
    const reply = await fetch(`${base}/api${path}`, { method, headers, body: JSON.stringify(data) });
    const body = await reply.json();
    assert.equal(reply.status, status, `${method} ${path}: ${JSON.stringify(body)}`);
    return { body, cookie: reply.headers.get('set-cookie')?.split(';')[0] };
  }

  async function login(email) {
    return (await call('/session', { method: 'POST', data: { email, password } })).cookie;
  }

  async function snapshot(cookie) {
    return (await call('/workspace', { cookie })).body;
  }

  async function patch(cookie, revision, changes, status = 200) {
    return (await call('/workspace', { cookie, method: 'PATCH', data: { revision, changes }, status })).body;
  }

  async function addUser(cookie, email, role, access) {
    const { body: { user } } = await call('/users', {
      cookie, method: 'POST', data: { email, name: email.split('@')[0], role, password, access }, status: 201,
    });
    return { ...user, cookie: await login(email) };
  }

  const admin = await login(first.user.email);
  const otherAdmin = await login(second.user.email);
  const operations = await addUser(admin, 'editor@cedar.example', 'editor', ['tenders']);
  const commercial = await addUser(admin, 'manager@cedar.example', 'editor', ['tenders', 'tenderInsights']);
  const viewer = await addUser(admin, 'viewer@cedar.example', 'viewer', []);
  const id = 'TDR-0001';
  const tender = {
    id, companyId: first.company.id, type: 'Tender', reference: 'CED-01', title: 'Cedar cable works',
    category: 'Civil', department: 'Infrastructure', clientGroup: 'Cedar Partner Group', latestActivity: 'Commercial review',
    valueText: 'AED 500,000', valueAmount: 500_000, agreementNo: 'TX-111', loaReceived: 'Pending',
    agreementReceived: 'Requested', sourceWorkbook: 'Synthetic worksheet', sourceSheet: 'Tenders',
    rounds: [{ round: 1, targetPrice: 'AED 460,000', response: 'Review pending' }],
  };
  const auditId = 'AUD-0001';
  await patch(admin, (await snapshot(admin)).revision, {
    records: { upsert: [tender, { id: 'PRJ-draft-1', type: 'Project', category: 'Civil' }, { id: 'PRJ-draft-2', type: 'Project', category: 'Civil' },
      { id: 'PRJ-0001', type: 'Project', category: 'Civil', reference: 'CED-01', title: 'Cedar delivery' }] },
    intakeRequests: { upsert: [{ id: 'REQ-0001', type: 'Tender', status: 'Pending', title: 'New request', valueText: 'AED 10,000', createdBy: 'Spoofed' }] },
    bidDecisions: { set: { [id]: { decision: 'Bid', by: 'Spoofed', at: '2000-01-01T00:00:00.000Z' } } },
    submissionReady: { set: { [id]: {} } },
    governanceReviews: { set: { [id]: {} } },
    commandMemory: { set: { 'quarterly-review': { decisions: ['Move to tender'] } } },
    audit: [{ id: auditId, actor: 'Spoofed', actorId: 'spoofed', role: 'Viewer', ts: '2000-01-01T00:00:00.000Z', action: 'Record created', recordId: id }],
  });
  let full = await snapshot(admin);
  const stored = full.data.records.find((record) => record.id === id);
  assert.equal(stored.rounds[0].targetPrice, 'AED 460,000');
  assert.equal(stored.agreementNo, 'TX-111');
  assert.equal(stored.latestActivity, 'Commercial review');
  assert.equal(stored.department, 'Infrastructure');
  assert.equal(full.data.records.filter((record) => record.reference === '').length, 2);
  assert.equal(full.data.records.filter((record) => record.reference === 'CED-01').length, 2);
  assert.equal(full.data.intakeRequests[0].createdBy, 'Cedar Admin');
  assert.equal(full.data.bidDecisions[id].by, 'Cedar Admin');
  assert.equal(full.data.submissionReady[id].by, 'Cedar Admin');
  assert.equal(full.data.governanceReviews[id].by, 'Cedar Admin');
  assert.deepEqual(full.data.commandMemory['quarterly-review'], { decisions: ['Move to tender'] });
  assert.ok(full.data.audit.some((entry) => entry.action === 'Workspace saved'));
  const audit = full.data.audit.find((entry) => entry.id === auditId);
  assert.equal(audit.actorId, first.user.id);
  assert.equal(audit.actor, 'Cedar Admin');
  assert.equal(audit.role, 'Admin');
  assert.notEqual(audit.ts, '2000-01-01T00:00:00.000Z');
  assert.equal(full.data.users.some((user) => 'password' in user || 'password_hash' in user), false);

  const frontLine = await snapshot(operations.cookie);
  assert.equal(frontLine.data.records.length, 1);
  assert.equal(frontLine.data.users.length, 1);
  const projected = frontLine.data.records[0];
  const operationalList = (await call('/records', { cookie: operations.cookie })).body.records;
  assert.equal(operationalList.length, 1);
  assert.equal(operationalList[0].type, 'Tender');
  const allLegacy = (await call('/records', { cookie: admin })).body.records;
  const projectStorage = allLegacy.find((record) => record.type === 'Project');
  await call(`/records/${projectStorage.id}`, {
    cookie: operations.cookie, method: 'PATCH',
    data: { version: projectStorage.version, title: 'Blocked by project section grant' }, status: 403,
  });
  for (const key of ['valueText', 'agreementNo', 'loaReceived', 'agreementReceived', 'latestActivity']) {
    assert.equal(projected[key], '');
  }
  assert.equal(projected.valueAmount, null);
  assert.deepEqual(projected.rounds, []);
  assert.deepEqual(frontLine.data.bidDecisions, {});
  assert.deepEqual(frontLine.data.commandMemory, {});
  assert.deepEqual(frontLine.data.intakeRequests, []);
  assert.deepEqual(frontLine.data.audit, []);
  await patch(viewer.cookie, full.revision, { records: { upsert: [{ id, title: 'Viewer cannot write' }] } }, 403);
  await patch(operations.cookie, frontLine.revision, { records: { upsert: [{ id, valueText: 'AED 1' }] } }, 403);
  await patch(operations.cookie, frontLine.revision, { records: { upsert: [{ id, title: 'Rolled back' }] }, commandMemory: { set: { denied: true } } }, 403);
  assert.equal((await snapshot(admin)).data.records.find((record) => record.id === id).title, tender.title);
  assert.equal((await snapshot(admin)).revision, frontLine.revision);
  await patch(operations.cookie, frontLine.revision, { records: { upsert: [{ ...projected, title: 'Shared cable record' }] } });
  await patch(admin, frontLine.revision, { records: { upsert: [{ id, title: 'Old draft' }] } }, 409);
  full = await snapshot(admin);
  assert.equal(full.data.records.find((record) => record.id === id).title, 'Shared cable record');
  assert.equal(full.data.records.find((record) => record.id === id).valueAmount, 500_000);
  await patch(commercial.cookie, full.revision, { records: { upsert: [{ id, valueText: 'AED 550,000', valueAmount: 550_000 }] } });
  assert.equal((await snapshot(commercial.cookie)).data.records[0].valueAmount, 550_000);

  const outside = await snapshot(otherAdmin);
  assert.deepEqual(outside.data.records, []);
  await patch(otherAdmin, outside.revision, { records: { upsert: [{ ...tender }] } }, 403);
  await patch(otherAdmin, outside.revision, { records: { upsert: [{ id, type: 'Tender', category: 'Civil', reference: 'CED-01', title: 'Maple works' }] } });
  assert.equal((await snapshot(otherAdmin)).data.records[0].title, 'Maple works');
  full = await snapshot(admin);
  assert.equal(full.data.records.find((record) => record.id === id).title, 'Shared cable record');

  const { body: legacy } = await call('/records', { cookie: admin });
  const coreRecord = legacy.records.find((record) => record.reference === 'CED-01' && record.type === 'Tender');
  assert.ok(coreRecord.id && coreRecord.id !== id);
  await call(`/records/${coreRecord.id}`, { cookie: admin, method: 'PATCH', data: { version: coreRecord.version, status: 'Submitted' } });
  await patch(admin, full.revision, { records: { upsert: [{ id, title: 'Outdated edit' }] } }, 409);
  full = await snapshot(admin);
  assert.equal(full.data.records.find((record) => record.id === id).status, 'Submitted');
  assert.equal(full.data.records.find((record) => record.id === id).valueAmount, 550_000);
  await patch(admin, full.revision, { records: { remove: [id] } });
  full = await snapshot(admin);
  assert.equal(full.data.records.some((record) => record.id === id), false);
  assert.deepEqual(full.data.bidDecisions, {});
  assert.deepEqual(full.data.submissionReady, {});
  assert.deepEqual(full.data.governanceReviews, {});
  assert.equal((await snapshot(otherAdmin)).data.records[0].id, id);
  await patch(operations.cookie, full.revision, { categories: ['Operations'] }, 403);
  await patch(admin, full.revision, { categories: ['Operations', ' operations '] }, 400);
  full = await snapshot(admin);
  await patch(admin, full.revision, { categories: ['Operations'] });
  full = await snapshot(admin);
  assert.deepEqual(full.data.categories, ['Operations']);
  assert.equal(full.data.records.find((record) => record.id === 'PRJ-0001').category, 'Civil');
  assert.ok((await snapshot(otherAdmin)).data.categories.includes('Civil'));
  await patch(operations.cookie, full.revision, { records: { upsert: [{ id: 'T-new', type: 'Tender', category: 'Civil' }] } }, 400);
  await patch(operations.cookie, full.revision, { records: { upsert: [{ id: 'T-new', type: 'Tender' }] } }, 400);
  await patch(operations.cookie, full.revision, { records: { upsert: [{ id: 'T-new', type: 'Tender', category: 'Operations' }] } });
  assert.equal((await snapshot(admin)).data.records.find((record) => record.id === 'T-new').category, 'Operations');
  const actor = { id: first.user.id, company_id: first.company.id };
  const scope = { tenderOnly: true };
  const scoped = readWorkspace(db, actor, scope);
  assert.equal(scoped.data.tenderOnly, true);
  assert.ok(scoped.data.records.every((record) => record.type !== 'Project'));
  for (const changes of [
    { records: { upsert: [{ id: 'PRJ-new', type: 'Project', category: 'Operations' }] } },
    { records: { remove: ['PRJ-0001'] } },
    { records: { upsert: [{ id: 'PRJ-0001', type: 'Tender', category: 'Operations' }] } },
    { intakeRequests: { upsert: [{ id: 'REQ-project', type: 'Project', status: 'Pending' }] } },
  ]) {
    assert.throws(() => saveWorkspace(db, actor, { revision: scoped.revision, changes }, scope), { status: 403 });
  }
  assert.ok(readWorkspace(db, actor).data.records.some((record) => record.id === 'PRJ-0001'));
  await patch(admin, scoped.revision, {
    records: { upsert: [{ id: 'T-from-eoi', type: 'Tender', category: 'Operations' }] },
    intakeRequests: { upsert: [{ id: 'REQ-EOI', type: 'EOI', status: 'Approved', convertedRecordId: 'T-from-eoi' }] },
  });
  assert.equal((await snapshot(admin)).data.intakeRequests.find((item) => item.id === 'REQ-EOI').convertedRecordId, 'T-from-eoi');
  full = await snapshot(admin);
  await patch(operations.cookie, full.revision, { statuses: ['Negotiation'] }, 403);
  await patch(admin, full.revision, { statuses: ['Negotiation', ' negotiation '] }, 400);
  const previous = full.data.records.find((record) => record.id === 'T-new');
  await patch(admin, full.revision, { statuses: ['Negotiation'] });
  full = await snapshot(admin);
  assert.deepEqual(full.data.statuses, ['Negotiation']);
  assert.equal((await snapshot(otherAdmin)).data.statuses, null);
  await patch(operations.cookie, full.revision, { records: { upsert: [{ id: 'T-new', status: 'Pending' }] } }, 400);
  await patch(operations.cookie, full.revision, { records: { upsert: [{ id: 'T-new', title: 'Legacy status retained' }] } });
  full = await snapshot(admin);
  assert.equal(full.data.records.find((record) => record.id === 'T-new').status, previous.status);
  await patch(operations.cookie, full.revision, { records: { upsert: [{ id: 'T-new', status: 'Negotiation' }] } });
  assert.equal((await snapshot(admin)).data.records.find((record) => record.id === 'T-new').status, 'Negotiation');
});
