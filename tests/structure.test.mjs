import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const required = [
  'web/index.html',
  'web/offline.html',
  'web/manifest.json',
  'web/sw.js',
  'web/styles/tokens.css',
  'web/styles/app.css',
  'web/js/app.js',
  'open-me.html',
  'web/icons/icon.svg',
  'web/icons/icon-maskable.svg',
  'scripts/serve.mjs',
  'api/index.mjs',
  'api/server.mjs',
  'api/security.mjs',
  'api/store.mjs',
  'db/schema.sql',
  'db/migrations/001_init.sql',
  'config/dev.json',
  'config/staging.json',
  'config/prod.json',
  '.env.example',
  '.github/workflows/ci.yml',
  '.github/workflows/deploy.yml',
];

test('project structure contains required files', async () => {
  for (const file of required) {
    await access(path.join(root, file));
  }
});

test('standalone file is self-contained', async () => {
  const html = await readFile(path.join(root, 'open-me.html'), 'utf8');
  assert.ok(!html.includes('<link rel="stylesheet"'), 'no external stylesheets');
  assert.ok(!html.includes('script src='), 'no external scripts');
  assert.ok(html.includes('window.ZOF_CC_CONFIG'));
  assert.ok(html.includes('gate.classList.add'));
});

test('service worker shell paths resolve to real assets', async () => {
  const sw = await readFile(path.join(root, 'web/sw.js'), 'utf8');
  const paths = [...sw.matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]).filter((entry) => entry && !entry.endsWith('/'));
  for (const asset of paths) {
    await access(path.join(root, 'web', asset));
  }
});
