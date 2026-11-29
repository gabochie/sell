import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const script = await readFile(new URL('../web/js/app.js', import.meta.url), 'utf8');

const views = Array.from(html.matchAll(/data-view="([^"]+)"/g), (match) => match[1]);
const tabs = Array.from(html.matchAll(/data-tab="([^"]+)"/g), (match) => match[1]);
const setViewStart = script.indexOf('function setView');
const setViewMarker = "window.scrollTo({ top: 0, behavior: 'auto' });\n  }";
const setViewSource = script.slice(setViewStart, script.indexOf(setViewMarker, setViewStart) + setViewMarker.length);

test('primary navigation maps to distinct views', () => {
  assert.deepEqual(views, ['pipeline', 'accounts', 'demos', 'followup', 'metrics', 'settings']);
  for (const tab of tabs) assert.ok(views.includes(tab), 'unknown tab target: ' + tab);
  for (const name of ['accounts', 'demos', 'followup', 'metrics']) {
    assert.match(html, new RegExp('id="view-' + name + '"[^>]*hidden'));
  }
});

test('each sidebar item has its own active identity', () => {
  const navIds = Array.from(html.matchAll(/data-nav-id="([^"]+)"/g), (match) => match[1]);
  assert.equal(navIds.length, 9);
  assert.equal(new Set(navIds).size, navIds.length);
  assert.match(script, /this\.closest\('\.side'\) \? this\.getAttribute\('data-nav-id'\) : null/);
  assert.match(setViewSource, /activeSidebarNav = sidebarNavId \|\| defaultSidebarNav\[name\]/);
});

test('view switching never force-shows the pipeline', () => {
  assert.match(setViewSource, /view\.hidden = view\.getAttribute\('data-view'\) !== name/);
  assert.doesNotMatch(setViewSource, /dashboard\.hidden = false/);
  assert.doesNotMatch(script, /dashboard\.style\.display/);
  assert.match(setViewSource, /if \(empty && name !== 'pipeline'\) empty\.classList\.remove\('show'\)/);
});

test('setView shows only the selected view', () => {
  function element(attributes = {}) {
    const classes = new Set();
    return {
      attributes,
      hidden: false,
      textContent: '',
      classList: {
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name),
        contains: (name) => classes.has(name)
      },
      getAttribute(name) { return this.attributes[name]; },
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; }
    };
  }

  const names = ['pipeline', 'accounts', 'demos', 'followup', 'metrics', 'settings'];
  const views = names.map((name) => element({ 'data-view': name }));
  const sidebarIds = ['nav-pipeline', 'nav-accounts', 'nav-demos', 'nav-research', 'nav-enrichment', 'nav-demo-builder', 'nav-followup', 'nav-metrics', 'nav-settings'];
  const sidebar = sidebarIds.map((id) => element({ 'data-nav-id': id }));
  const tabbar = names.map((name) => element({ 'data-tab': name }));
  const current = (list) => list.filter((link) => link.getAttribute('aria-current') === 'page');
  const title = element();
  const subtitle = element();
  const empty = element();
  const dashboard = views[0];
  const nodes = {
    '#viewTitle': title,
    '#viewSubtitle': subtitle,
    '#emptyState': empty,
    '#dashboard': dashboard
  };
  const setView = new Function(
    '$',
    '$$',
    'viewMeta',
    'applySearch',
    'history',
    'window',
    'defaultSidebarNav',
    'activeSidebarNav',
    setViewSource + '\nreturn setView;'
  )(
    (selector) => nodes[selector],
    (selector) => (selector === '.view' ? views : selector === '.side [data-nav-id]' ? sidebar : tabbar),
    {
      pipeline: ['Pipeline', ''],
      accounts: ['Accounts', ''],
      demos: ['Demo & POC studio', ''],
      followup: ['Follow-up', ''],
      metrics: ['Metrics', ''],
      settings: ['Settings', '']
    },
    function () {},
    { pushState() {}, replaceState() {} },
    { scrollTo() {} },
    {
      pipeline: 'nav-pipeline',
      accounts: 'nav-accounts',
      demos: 'nav-demos',
      followup: 'nav-followup',
      metrics: 'nav-metrics',
      settings: 'nav-settings'
    },
    'nav-pipeline'
  );

  setView('accounts', false);
  assert.deepEqual(views.map((view) => view.hidden), [true, false, true, true, true, true]);
  assert.equal(title.textContent, 'Accounts');

  empty.classList.add('show');
  setView('metrics', false);
  assert.deepEqual(views.map((view) => view.hidden), [true, true, true, true, false, true]);
  assert.equal(empty.classList.contains('show'), false);
  assert.equal(dashboard.hidden, true);

  setView('settings', false);
  assert.deepEqual(views.map((view) => view.hidden), [true, true, true, true, true, false]);
  assert.equal(title.textContent, 'Settings');

  setView('pipeline', false, 'nav-research');
  assert.deepEqual(views.map((view) => view.hidden), [false, true, true, true, true, true]);
  assert.deepEqual(current(sidebar).map((link) => link.getAttribute('data-nav-id')), ['nav-research']);
  assert.deepEqual(current(tabbar).map((link) => link.getAttribute('data-tab')), ['pipeline']);

  setView('demos', false, 'nav-demo-builder');
  assert.deepEqual(current(sidebar).map((link) => link.getAttribute('data-nav-id')), ['nav-demo-builder']);
  assert.deepEqual(current(tabbar).map((link) => link.getAttribute('data-tab')), ['demos']);

  setView('pipeline', false);
  assert.deepEqual(current(sidebar).map((link) => link.getAttribute('data-nav-id')), ['nav-pipeline']);
});

test('hash links address each view', () => {
  for (const hash of ['#dashboard', '#view-accounts', '#view-demos', '#view-followup', '#view-metrics', '#view-settings']) {
    assert.ok(html.includes('href="' + hash + '"'), 'missing hash link: ' + hash);
  }
});
