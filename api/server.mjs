import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { RateLimiter, SessionStore, safeEqual } from './security.mjs';

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store'
  });
  res.end(payload);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 65536) reject(new Error('payload_too_large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('invalid_json'));
      }
    });
    req.on('error', reject);
  });
}

function error(res, status, code) {
  return send(res, status, { error: code });
}

function validateString(value, max = 200) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;
}

export function createApiServer({ store, config, emit = () => {} }) {
  const sessions = new SessionStore();
  const limiter = new RateLimiter(config.rateLimit.max, config.rateLimit.windowMs);

  return createServer(async (req, res) => {
    const started = Date.now();
    const requestId = randomUUID();
    const url = new URL(req.url, 'http://local');
    let status = 500;
    let tenantId = null;

    try {
      if (req.method === 'GET' && url.pathname === '/api/health') {
        status = 200;
        return send(res, status, { ok: true, env: config.env, requestId });
      }

      if (req.method === 'POST' && url.pathname === '/api/sessions') {
        if (!limiter.check(req.socket.remoteAddress || 'unknown')) {
          status = 429;
          return error(res, status, 'rate_limited');
        }
        const body = await readJson(req);
        if (!safeEqual(body.password, config.demoPassword)) {
          status = 401;
          return error(res, status, 'invalid_credentials');
        }
        const token = sessions.create(config.tenantId);
        tenantId = config.tenantId;
        await store.audit({
          tenant_id: tenantId,
          actor_type: 'human',
          actor_id: 'reviewer',
          action: 'session.created',
          detail: 'Demo session started'
        });
        status = 201;
        return send(res, status, { token, tenantId });
      }

      const authorization = String(req.headers.authorization || '');
      const token = authorization.replace(/^Bearer\s+/i, '');
      const session = sessions.get(token);
      if (!session) {
        status = 401;
        return error(res, status, 'unauthorized');
      }
      tenantId = session.tenantId;

      if (req.method === 'GET' && url.pathname === '/api/accounts') {
        status = 200;
        return send(res, status, { items: store.list('accounts', tenantId) });
      }

      if (req.method === 'POST' && url.pathname === '/api/accounts') {
        const body = await readJson(req);
        if (!validateString(body.name) || !validateString(body.domain)) {
          status = 400;
          return error(res, status, 'name_and_domain_required');
        }
        const domain = body.domain.trim().toLowerCase();
        const duplicate = store
          .list('accounts', tenantId)
          .find((row) => row.domain === domain);
        if (duplicate) {
          status = 200;
          return send(res, status, { item: duplicate, deduped: true });
        }
        const item = store.insert('accounts', {
          id: randomUUID(),
          tenant_id: tenantId,
          name: body.name.trim(),
          domain,
          icp_fit: Number(body.icp_fit) >= 0 && Number(body.icp_fit) <= 100 ? Number(body.icp_fit) : 0,
          created_at: new Date().toISOString()
        });
        await store.audit({
          tenant_id: tenantId,
          actor_type: 'human',
          actor_id: 'reviewer',
          action: 'account.created',
          detail: item.name
        });
        await store.save();
        status = 201;
        return send(res, status, { item });
      }

      const accountMatch = url.pathname.match(/^\/api\/accounts\/([^/]+)$/);
      if (req.method === 'GET' && accountMatch) {
        const item = store.find('accounts', tenantId, accountMatch[1]);
        if (!item) {
          status = 404;
          return error(res, status, 'not_found');
        }
        status = 200;
        return send(res, status, { item });
      }

      const contactMatch = url.pathname.match(/^\/api\/accounts\/([^/]+)\/contacts$/);
      if (req.method === 'POST' && contactMatch) {
        const account = store.find('accounts', tenantId, contactMatch[1]);
        if (!account) {
          status = 404;
          return error(res, status, 'not_found');
        }
        const body = await readJson(req);
        if (!validateString(body.email) || !validateString(body.name)) {
          status = 400;
          return error(res, status, 'name_and_email_required');
        }
        if (store.isSuppressed(tenantId, body.email)) {
          status = 409;
          return error(res, status, 'contact_suppressed');
        }
        const item = store.insert('contacts', {
          id: randomUUID(),
          tenant_id: tenantId,
          account_id: account.id,
          name: body.name.trim(),
          email: body.email.trim().toLowerCase(),
          created_at: new Date().toISOString()
        });
        await store.audit({
          tenant_id: tenantId,
          actor_type: 'human',
          actor_id: 'reviewer',
          action: 'contact.created',
          detail: item.email
        });
        await store.save();
        status = 201;
        return send(res, status, { item });
      }

      if (req.method === 'GET' && url.pathname === '/api/agent-tasks') {
        status = 200;
        return send(res, status, { items: store.list('tasks', tenantId) });
      }

      if (req.method === 'POST' && url.pathname === '/api/agent-tasks') {
        const body = await readJson(req);
        if (!validateString(body.idempotency_key) || !validateString(body.kind)) {
          status = 400;
          return error(res, status, 'idempotency_key_and_kind_required');
        }
        const existing = store
          .list('tasks', tenantId)
          .find((row) => row.idempotency_key === body.idempotency_key);
        if (existing) {
          status = 200;
          return send(res, status, { item: existing, idempotent: true });
        }
        const item = store.insert('tasks', {
          id: randomUUID(),
          tenant_id: tenantId,
          idempotency_key: body.idempotency_key,
          kind: body.kind,
          status: 'queued',
          dry_run: body.dry_run !== false,
          created_at: new Date().toISOString()
        });
        await store.audit({
          tenant_id: tenantId,
          actor_type: 'human',
          actor_id: 'reviewer',
          action: 'agent_task.queued',
          detail: item.kind
        });
        await store.save();
        status = 201;
        return send(res, status, { item });
      }

      const taskMatch = url.pathname.match(/^\/api\/agent-tasks\/([^/]+)\/(claim|complete|approve)$/);
      if (req.method === 'POST' && taskMatch) {
        const task = store.find('tasks', tenantId, taskMatch[1]);
        if (!task) {
          status = 404;
          return error(res, status, 'not_found');
        }
        const body = await readJson(req);
        const action = taskMatch[2];
        if (action === 'claim' && task.status !== 'queued') {
          status = 409;
          return error(res, status, 'task_not_claimable');
        }
        if (action === 'complete' && task.status !== 'running') {
          status = 409;
          return error(res, status, 'task_not_running');
        }
        if (action === 'approve' && task.status !== 'awaiting_approval') {
          status = 409;
          return error(res, status, 'approval_not_required');
        }
        const next = {
          claim: 'running',
          complete: body.requires_approval ? 'awaiting_approval' : 'completed',
          approve: 'completed'
        }[action];
        const actorType = action === 'approve' ? 'human' : 'agent';
        const actorId = action === 'approve' ? 'reviewer' : validateString(body.agent_id) ? body.agent_id : 'agent';
        store.update('tasks', tenantId, task.id, { status: next, updated_at: new Date().toISOString() });
        await store.audit({
          tenant_id: tenantId,
          actor_type: actorType,
          actor_id: actorId,
          action: 'agent_task.' + action,
          detail: task.kind
        });
        await store.save();
        status = 200;
        return send(res, status, { item: { ...task, status: next } });
      }

      if (req.method === 'POST' && url.pathname === '/api/suppressions') {
        const body = await readJson(req);
        if (!validateString(body.email)) {
          status = 400;
          return error(res, status, 'email_required');
        }
        const email = body.email.trim().toLowerCase();
        const existing = store
          .list('suppressions', tenantId)
          .find((row) => row.email === email);
        if (existing) {
          status = 200;
          return send(res, status, { item: existing, existing: true });
        }
        const item = store.insert('suppressions', {
          id: randomUUID(),
          tenant_id: tenantId,
          email,
          reason: validateString(body.reason) ? body.reason.trim() : 'objection',
          created_at: new Date().toISOString()
        });
        await store.audit({
          tenant_id: tenantId,
          actor_type: 'human',
          actor_id: 'reviewer',
          action: 'suppression.created',
          detail: item.email
        });
        await store.save();
        status = 201;
        return send(res, status, { item });
      }

      if (req.method === 'GET' && url.pathname === '/api/audit') {
        status = 200;
        return send(res, status, { items: store.list('audit_log', tenantId) });
      }

      if (req.method === 'GET' && url.pathname === '/api/metrics') {
        const accounts = store.list('accounts', tenantId);
        const tasks = store.list('tasks', tenantId);
        const completed = tasks.filter((row) => row.status === 'completed').length;
        status = 200;
        return send(res, status, {
          items: [
            { key: 'accounts', value: accounts.length, denominator: null },
            { key: 'agent_tasks_completed', value: completed, denominator: tasks.length },
            {
              key: 'agent_approval_rate',
              value: tasks.filter((row) => row.status === 'awaiting_approval').length,
              denominator: tasks.length
            }
          ]
        });
      }

      status = 404;
      return error(res, status, 'not_found');
    } catch (err) {
      status = err.message === 'invalid_json' || err.message === 'payload_too_large' ? 400 : 500;
      return error(res, status, status === 400 ? err.message : 'internal_error');
    } finally {
      await emit({
        ts: new Date().toISOString(),
        request_id: requestId,
        method: req.method,
        path: url.pathname,
        status,
        duration_ms: Date.now() - started,
        tenant_id: tenantId
      });
    }
  });
}
