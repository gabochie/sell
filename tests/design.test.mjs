import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.join(root, 'web');

const palette = {
  '--bg': '#0B1220',
  '--panel': '#111B2E',
  '--accent': '#2563EB',
  '--accent2': '#0F766E',
  '--good': '#22C55E',
  '--warn': '#F59E0B',
  '--danger': '#F87171',
};

const legacy = [
  '#0a0d14', '#12161f', '#181d28', '#232838', '#07131a',
  '#6ee7ff', '#9b7bff', '#4ade80', '#fbbf24', '#f87171',
];

async function filesIn(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await filesIn(full));
    else out.push(full);
  }
  return out;
}

test('design tokens define the trust palette', async () => {
  const css = await readFile(path.join(web, 'styles/tokens.css'), 'utf8');
  for (const [token, value] of Object.entries(palette)) {
    assert.ok(css.includes(`${token}: ${value}`), `${token} must be ${value}`);
  }
});

test('no legacy neon palette remains in web assets', async () => {
  const extensions = new Set(['.html', '.css', '.js', '.json', '.svg']);
  for (const file of await filesIn(web)) {
    if (!extensions.has(path.extname(file))) continue;
    const content = await readFile(file, 'utf8');
    for (const color of legacy) {
      assert.ok(!content.includes(color), `${path.relative(root, file)} still contains ${color}`);
    }
  }
});

test('app shell links tokens before app styles and loads the script', async () => {
  const html = await readFile(path.join(web, 'index.html'), 'utf8');
  const tokens = html.indexOf('styles/tokens.css');
  const app = html.indexOf('styles/app.css');
  assert.ok(tokens > -1 && app > tokens, 'tokens.css must load before app.css');
  assert.ok(html.includes('src="./js/app.js"'), 'app.js must load from js/');
});

test('manifest and icons use the navy brand color', async () => {
  const manifest = await readFile(path.join(web, 'manifest.json'), 'utf8');
  assert.ok(manifest.includes('"theme_color": "#0B1220"'));
  const icon = await readFile(path.join(web, 'icons/icon.svg'), 'utf8');
  assert.ok(icon.includes('#2563EB'));
  assert.ok(icon.includes('#0F766E'));
});
