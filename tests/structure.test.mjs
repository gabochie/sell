import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const required = [
  'index.html',
  'functions/_middleware.js',
  'web/_headers',
  'web/index.html',
  'web/offline.html',
  'web/manifest.json',
  'web/sw.js',
  'web/styles/tokens.css',
  'web/styles/app.css',
  'web/js/app.js',
  'web/help.json',
  'open-me.html',
  'review.html',
  'web/icons/icon.svg',
  'web/icons/icon-maskable.svg',
  'scripts/serve.mjs',
  'scripts/build-standalone.mjs',
  'api/index.mjs',
  'api/server.mjs',
  'api/security.mjs',
  'api/store.mjs',
  'api/ai.mjs',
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
  assert.ok(html.includes('window.ZOF_HELP_ARTICLES'));
  assert.ok(!html.includes('serviceWorker.register'));
  assert.ok(html.includes('id="helpPanel"'));
  assert.ok(html.includes('id="briefBtn"'));
  assert.ok(!html.includes('id="gate"'));
  assert.ok(!html.includes('sessionStorage'));
});

test('bottom bar maps to functional responsive views', async () => {
  const html = await readFile(path.join(root, 'web/index.html'), 'utf8');
  const script = await readFile(path.join(root, 'web/js/app.js'), 'utf8');
  const styles = await readFile(path.join(root, 'web/styles/app.css'), 'utf8');
  const views = ['pipeline', 'accounts', 'demos', 'followup', 'metrics'];
  for (const view of views) {
    assert.ok(html.includes('data-tab="' + view + '"'), view + ' tab is wired');
    if (view === 'pipeline') assert.ok(html.includes('id="dashboard" class="view"'));
    else assert.ok(html.includes('id="view-' + view + '"'), view + ' view exists');
  }
  assert.ok(html.includes('id="viewTitle"'));
  assert.ok(script.includes('function setView'));
  assert.ok(styles.includes('.tabbar{display:grid'));
  assert.ok(styles.includes('@media (max-width:768px)'));
  assert.ok(styles.includes('.table-wrap{overflow-x:auto'));
});

test('service worker shell paths resolve to real assets', async () => {
  const sw = await readFile(path.join(root, 'web/sw.js'), 'utf8');
  const paths = [...sw.matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]).filter((entry) => entry && !entry.endsWith('/'));
  for (const asset of paths) {
    await access(path.join(root, 'web', asset));
  }
});
