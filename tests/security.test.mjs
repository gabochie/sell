import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { onRequest } from '../functions/_middleware.js';

const env = { ACCESS_PASSWORD: 'correct horse battery staple', SESSION_SECRET: 'a-long-random-session-secret' };

function context(path, options = {}, overrides = {}) {
  return Object.assign(
    {
      request: new Request('https://sell.gabochie.com' + path, options),
      env,
      next: () => Promise.resolve(new Response('protected-content'))
    },
    overrides
  );
}

test('edge auth denies anonymous requests and serves a private login page', async () => {
  const denied = await onRequest(context('/'));
  assert.equal(denied.status, 401);
  const body = await denied.text();
  assert.match(body, /Command Center access/);
  assert.match(body, /noindex/);
  assert.equal(denied.headers.get('cache-control'), 'no-store');
});

test('edge auth issues a signed session cookie and accepts it', async () => {
  const login = await onRequest(
    context('/login', {
      method: 'POST',
      body: new URLSearchParams({ password: env.ACCESS_PASSWORD }).toString()
    })
  );
  assert.equal(login.status, 303);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  assert.match(cookie, /^zof_session=\d+\./);
  const allowed = await onRequest(context('/', { headers: { cookie } }));
  assert.equal(await allowed.text(), 'protected-content');
});

test('edge auth rejects wrong passwords and tampered sessions', async () => {
  const wrong = await onRequest(
    context('/login', {
      method: 'POST',
      body: new URLSearchParams({ password: 'wrong' }).toString()
    })
  );
  assert.equal(wrong.headers.get('location'), '/login?error=1');

  const tampered = await onRequest(context('/', { headers: { cookie: 'zof_session=9999999999999.abc' } }));
  assert.equal(tampered.status, 401);
});

test('edge logout clears the session cookie and confirms sign out', async () => {
  const out = await onRequest(context('/logout'));
  assert.equal(out.status, 303);
  assert.equal(out.headers.get('location'), '/login?logged_out=1');
  assert.match(out.headers.get('set-cookie'), /zof_session=;/);
  assert.match(out.headers.get('set-cookie'), /Max-Age=0/);

  const page = await onRequest(context('/login?logged_out=1'));
  assert.match(await page.text(), /You have been signed out/);
});

test('edge auth fails closed when configuration is missing', async () => {
  const missing = await onRequest(context('/', {}, { env: {} }));
  assert.equal(missing.status, 503);
  assert.match(await missing.text(), /Access is not configured/);
});

test('hosted app has no client-side bypass or cached shell', async () => {
  const [index, script, root, headers] = await Promise.all([
    readFile(new URL('../web/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../web/js/app.js', import.meta.url), 'utf8'),
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../_headers', import.meta.url), 'utf8')
  ]);
  assert.doesNotMatch(index, /id="gate"|zof-demo|\?demo=1/);
  assert.doesNotMatch(script, /sessionStorage|serviceWorker\.register/);
  assert.doesNotMatch(root, /\?demo=1/);
  assert.match(headers, /Cache-Control: no-store/);
  assert.match(headers, /Content-Security-Policy/);
});
