import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../scripts/serve.mjs';

test('server serves the app shell and assets', async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}`;
  const checks = [
    ['/index.html', 'Zof Command Center'],
    ['/styles/tokens.css', '#2563EB'],
    ['/styles/app.css', '.brand'],
    ['/js/app.js', 'APP_HOST'],
    ['/js/app.js', 'function setView'],
    ['/help.json', '"id": "welcome"'],
    ['/index.html', 'data-tab="metrics"'],
    ['/manifest.json', 'Zof Command Center'],
    ['/icons/icon.svg', '#0B1220'],
  ];

  for (const [route, needle] of checks) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, `${route} should return 200`);
    assert.ok((await response.text()).includes(needle), `${route} should include ${needle}`);
  }

  const missing = await fetch(base + '/does-not-exist');
  assert.equal(missing.status, 404);
});

test('server rejects path traversal', async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(base + '/%2e%2e/package.json');
  assert.ok([403, 404].includes(response.status));
});
