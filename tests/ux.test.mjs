import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../web/styles/app.css', import.meta.url), 'utf8');
const script = await readFile(new URL('../web/js/app.js', import.meta.url), 'utf8');
const middleware = await readFile(new URL('../functions/_middleware.js', import.meta.url), 'utf8');
const headers = await readFile(new URL('../_headers', import.meta.url), 'utf8');
const help = await readFile(new URL('../web/help.json', import.meta.url), 'utf8');

test('security headers are served from the Pages root and edge responses', () => {
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Cache-Control: no-store/);
  assert.match(middleware, /const SECURITY_HEADERS = \{/);
  assert.match(middleware, /Object\.assign\(\{ location, 'cache-control': 'no-store' \}, SECURITY_HEADERS, headers\)/);
});

test('dialogs are inert until opened and trapped while visible', () => {
  assert.ok((html.match(/inert/g) || []).length >= 4);
  assert.match(css, /visibility:hidden/);
  assert.match(css, /\.panel\.show\{transform:none;visibility:visible\}/);
  assert.match(script, /function trapTab\(e, container\)/);
  assert.match(script, /panel\.removeAttribute\('inert'\)/);
  assert.match(script, /demoModal\.setAttribute\('inert', ''\)/);
});

test('mobile help and toasts remain reachable above the tab bar', () => {
  assert.doesNotMatch(css, /\.top-actions \.btn\.ghost\{display:none\}/);
  assert.match(html, /id="helpBtn"/);
  assert.match(css, /\.toasts\{bottom:calc\(80px \+ env\(safe-area-inset-bottom\)\)\}/);
});

test('history and search work across every view', () => {
  assert.match(script, /history\.pushState/);
  assert.match(script, /window\.addEventListener\('popstate'/);
  assert.match(script, /var searchTerm = ''/);
  assert.match(script, /applySearch\(\)/);
  assert.doesNotMatch(script, /installBtn/);
});

test('sample data is labeled as demo in the shell and briefs', () => {
  assert.match(html, /DEMO DATA/);
  assert.match(html, /Sample workspace · no external sends/);
  assert.match(html, /Sample dataset for review/);
  assert.match(script, /sample source ↗/);
});

test('settings and sign out are reachable from the shell', () => {
  assert.match(html, /id="view-settings" data-view="settings"/);
  assert.match(html, /id="userSettingsBtn"/);
  assert.match(html, /id="logoutBtn"/);
  assert.match(html, /id="settingsLogoutBtn"/);
  assert.match(script, /window\.location\.assign\('\/logout'\)/);
  assert.match(script, /data-agent-jump/);
  assert.doesNotMatch(html, /Quality Metrics/);
});

test('help documentation matches the shipped product', () => {
  assert.match(help, /Settings and sign out/);
  assert.doesNotMatch(help, /\?demo=1|zof-demo/i);
  assert.doesNotMatch(help, /service worker/i);
});
