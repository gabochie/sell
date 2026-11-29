import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApiServer } from '../api/server.mjs';
import { JsonStore } from '../api/store.mjs';

async function setup(t, overrides = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'zof-api-'));
  const store = await new JsonStore(join(dir, 'store.json')).init();
  const config = {
    env: 'test',
    port: 0,
    demoPassword: 'zof-demo',
    tenantId: 'tenant-a',
    rateLimit: { max: 5, windowMs: 900000 },
    llmProvider: 'fixture',
    llmApiKey: '',
    helpArticles: [{ id: 'test', title: 'Test guide', tags: 'test', body: 'Help body' }],
    ...overrides
  };
  const server = createApiServer({ store, config });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });
  const request = async (path, options = {}) => {
    const response = await fetch(url + path, options);
    const body = await response.json();
    return { status: response.status, body };
  };
  const login = async () => {
    const result = await request('/api/sessions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'zof-demo' })
    });
    return { token: result.body.token, tenantId: result.body.tenantId };
  };
  const auth = (token) => ({
    'content-type': 'application/json',
    authorization: 'Bearer ' + token
  });
  return { url, store, config, server, request, login, auth };
}

test('health is public and protected routes require a session', async (t) => {
  const api = await setup(t);
  const health = await api.request('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.ok, true);

  const blocked = await api.request('/api/accounts');
  assert.equal(blocked.status, 401);
  assert.equal(blocked.body.error, 'unauthorized');

  const session = await api.login();
  assert.equal(session.tenantId, 'tenant-a');
  const allowed = await api.request('/api/accounts', {
    headers: { authorization: 'Bearer ' + session.token }
  });
  assert.equal(allowed.status, 200);
  assert.deepEqual(allowed.body.items, []);
});

test('accounts dedupe by domain and stay tenant scoped', async (t) => {
  const api = await setup(t);
  const session = await api.login();
  const create = (name, domain) =>
    api.request('/api/accounts', {
      method: 'POST',
      headers: api.auth(session.token),
      body: JSON.stringify({ name, domain, icp_fit: 80 })
    });

  const first = await create('Acme', 'Acme.example');
  assert.equal(first.status, 201);
  assert.equal(first.body.item.domain, 'acme.example');

  const second = await create('Acme Duplicate', 'acme.example');
  assert.equal(second.status, 200);
  assert.equal(second.body.deduped, true);
  assert.equal(second.body.item.id, first.body.item.id);

  api.store.insert('accounts', {
    id: 'other-tenant-account',
    tenant_id: 'tenant-b',
    name: 'Other',
    domain: 'other.example',
    icp_fit: 0,
    created_at: new Date().toISOString()
  });
  await api.store.save();

  const list = await api.request('/api/accounts', { headers: api.auth(session.token) });
  assert.equal(list.body.items.length, 1);
  assert.equal(list.body.items[0].tenant_id, 'tenant-a');
});

test('suppression blocks contact creation on every path', async (t) => {
  const api = await setup(t);
  const session = await api.login();
  const account = await api.request('/api/accounts', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ name: 'Suppressed Co', domain: 'suppressed.example' })
  });

  const suppress = await api.request('/api/suppressions', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ email: 'Opt.Out@Example.com', reason: 'objection' })
  });
  assert.equal(suppress.status, 201);

  const contact = await api.request('/api/accounts/' + account.body.item.id + '/contacts', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ name: 'Opt Out', email: 'opt.out@example.com' })
  });
  assert.equal(contact.status, 409);
  assert.equal(contact.body.error, 'contact_suppressed');
});

test('agent tasks are idempotent and require human approval', async (t) => {
  const api = await setup(t);
  const session = await api.login();
  const payload = JSON.stringify({
    idempotency_key: 'research-acme-001',
    kind: 'follow_up_draft',
    dry_run: true
  });
  const create = () =>
    api.request('/api/agent-tasks', {
      method: 'POST',
      headers: api.auth(session.token),
      body: payload
    });

  const first = await create();
  assert.equal(first.status, 201);
  assert.equal(first.body.item.status, 'queued');
  assert.equal(first.body.item.dry_run, true);

  const repeat = await create();
  assert.equal(repeat.status, 200);
  assert.equal(repeat.body.idempotent, true);
  assert.equal(repeat.body.item.id, first.body.item.id);

  const id = first.body.item.id;
  const claim = await api.request('/api/agent-tasks/' + id + '/claim', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ agent_id: 'research-agent' })
  });
  assert.equal(claim.body.item.status, 'running');

  const complete = await api.request('/api/agent-tasks/' + id + '/complete', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ agent_id: 'research-agent', requires_approval: true })
  });
  assert.equal(complete.body.item.status, 'awaiting_approval');

  const approve = await api.request('/api/agent-tasks/' + id + '/approve', {
    method: 'POST',
    headers: api.auth(session.token),
    body: '{}'
  });
  assert.equal(approve.body.item.status, 'completed');

  const audit = await api.request('/api/audit', { headers: api.auth(session.token) });
  const actors = audit.body.items.map((row) => row.actor_type);
  assert.ok(actors.includes('agent'));
  assert.ok(actors.includes('human'));
});

test('metrics expose denominators and login is rate limited', async (t) => {
  const api = await setup(t, { rateLimit: { max: 2, windowMs: 900000 } });
  const attempt = () =>
    api.request('/api/sessions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'wrong' })
    });

  assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);

  const second = await setup(t);
  const session = await second.login();
  await second.request('/api/agent-tasks', {
    method: 'POST',
    headers: second.auth(session.token),
    body: JSON.stringify({ idempotency_key: 'metric-task', kind: 'research' })
  });
  const metrics = await second.request('/api/metrics', { headers: second.auth(session.token) });
  const taskMetric = metrics.body.items.find((row) => row.key === 'agent_tasks_completed');
  assert.equal(taskMetric.value, 0);
  assert.equal(taskMetric.denominator, 1);
});

test('help endpoint exposes documentation articles', async (t) => {
  const api = await setup(t);
  const result = await api.request('/api/help');
  assert.equal(result.status, 200);
  assert.equal(result.body.items[0].title, 'Test guide');
});

test('research brief is sourced, drafted, and human-approved', async (t) => {
  const api = await setup(t);
  const session = await api.login();

  const invalid = await api.request('/api/evidence', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ claim: 'No source', source_url: 'not-a-url' })
  });
  assert.equal(invalid.status, 400);

  const account = await api.request('/api/accounts', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ name: 'Acme Logistics', domain: 'acme.example' })
  });

  const evidence = await api.request('/api/evidence', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({
      account_id: account.body.item.id,
      claim: 'Acme runs a regional fleet.',
      source_url: 'https://example.com/acme/overview',
      artifact_ref: 'sample-overview'
    })
  });
  assert.equal(evidence.status, 201);

  const task = await api.request('/api/agent-tasks', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({
      idempotency_key: 'brief-test-001',
      kind: 'account_research',
      account_id: account.body.item.id,
      dry_run: true
    })
  });
  const id = task.body.item.id;

  await api.request('/api/agent-tasks/' + id + '/claim', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ agent_id: 'research-agent' })
  });

  const complete = await api.request('/api/agent-tasks/' + id + '/complete', {
    method: 'POST',
    headers: api.auth(session.token),
    body: JSON.stringify({ agent_id: 'research-agent', requires_approval: true })
  });
  assert.equal(complete.body.item.status, 'awaiting_approval');
  assert.equal(complete.body.brief.status, 'draft');
  assert.equal(complete.body.brief.provider, 'fixture');
  const claims = JSON.parse(complete.body.brief.claims);
  assert.equal(claims[0].source_url, 'https://example.com/acme/overview');

  const approve = await api.request('/api/agent-tasks/' + id + '/approve', {
    method: 'POST',
    headers: api.auth(session.token),
    body: '{}'
  });
  assert.equal(approve.body.item.status, 'completed');
  assert.equal(approve.body.brief.status, 'approved');

  const briefs = await api.request('/api/briefs', { headers: api.auth(session.token) });
  assert.equal(briefs.body.items[0].status, 'approved');

  const audit = await api.request('/api/audit', { headers: api.auth(session.token) });
  const approvalEntry = audit.body.items.find((row) => row.action === 'agent_task.approve');
  assert.equal(approvalEntry.actor_type, 'human');
});

