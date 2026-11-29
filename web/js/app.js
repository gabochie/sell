(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var APP_HOST = (window.ZOF_CC_CONFIG && window.ZOF_CC_CONFIG.appHost) || location.host;
  var API_BASE = (window.ZOF_CC_CONFIG && window.ZOF_CC_CONFIG.apiBase) || '';
  var apiToken = null;
  var helpArticles = [];
  function demoUrl(path) { return APP_HOST + path; }

  async function apiFetch(path, options) {
    if (!API_BASE) throw new Error('no-api');
    if (!apiToken) {
      var login = await fetch(API_BASE + '/sessions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: 'zof-demo' })
      });
      var session = await login.json();
      apiToken = session.token;
      if (!apiToken) throw new Error('login-failed');
    }
    var headers = Object.assign({ 'content-type': 'application/json' }, (options && options.headers) || {});
    headers.authorization = 'Bearer ' + apiToken;
    var response = await fetch(API_BASE + path, Object.assign({}, options, { headers: headers }));
    if (!response.ok) throw new Error('api-error-' + response.status);
    return response.json();
  }

  var viewMeta = {
    pipeline: ['Pipeline', 'Sample workspace · no external sends · Accra'],
    accounts: ['Accounts', 'Sourced records with dedupe and suppression'],
    demos: ['Demo & POC studio', 'Result-first previews with approval gates'],
    followup: ['Follow-up', 'Draft → approved → sent, never autonomous'],
    metrics: ['Metrics', 'Outcomes with visible denominators'],
    settings: ['Settings', 'Workspace preferences and access control']
  };
  var searchTerm = '';
  function applySearch() {
    var active = $('.view:not([hidden])');
    if (!active) return;
    $$('.deal, .demo, .queue-row, .table tbody tr', active).forEach(function (row) {
      var hit = !searchTerm || row.textContent.toLowerCase().indexOf(searchTerm) !== -1;
      row.style.display = hit ? '' : 'none';
    });
  }
  var prefs = { compact: false, labels: true };
  try {
    var stored = JSON.parse(localStorage.getItem('zofcc-prefs') || '{}');
    if (typeof stored.compact === 'boolean') prefs.compact = stored.compact;
    if (typeof stored.labels === 'boolean') prefs.labels = stored.labels;
  } catch (e) {}
  function savePrefs() {
    try { localStorage.setItem('zofcc-prefs', JSON.stringify(prefs)); } catch (e) {}
  }
  function applyPrefs() {
    document.body.classList.toggle('compact', prefs.compact);
    $$('.demo-chip, .demo-note').forEach(function (el) { el.hidden = !prefs.labels; });
  }
  applyPrefs();
  var defaultSidebarNav = {
    pipeline: 'nav-pipeline',
    accounts: 'nav-accounts',
    demos: 'nav-demos',
    followup: 'nav-followup',
    metrics: 'nav-metrics',
    settings: 'nav-settings'
  };
  var activeSidebarNav = defaultSidebarNav.pipeline;
  function setView(name, updateHash, sidebarNavId) {
    if (!viewMeta[name]) name = 'pipeline';
    $$('.view').forEach(function (view) {
      view.hidden = view.getAttribute('data-view') !== name;
    });
    activeSidebarNav = sidebarNavId || defaultSidebarNav[name] || activeSidebarNav;
    $$('.side [data-nav-id]').forEach(function (link) {
      if (link.getAttribute('data-nav-id') === activeSidebarNav) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    $$('.tabbar [data-tab]').forEach(function (link) {
      if (link.getAttribute('data-tab') === name) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    var title = $('#viewTitle');
    var subtitle = $('#viewSubtitle');
    if (title) title.textContent = viewMeta[name][0];
    if (subtitle) subtitle.textContent = viewMeta[name][1];
    var empty = $('#emptyState');
    var dashboard = $('#dashboard');
    if (empty && name !== 'pipeline') empty.classList.remove('show');
    if (dashboard && empty && empty.classList.contains('show')) dashboard.hidden = true;
    if (updateHash && history.pushState) {
      history.pushState(null, '', name === 'pipeline' ? '#dashboard' : '#view-' + name);
    }
    applySearch();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function focusAgent(name) {
    var match = $$('.agent').filter(function (agent) { return agent.getAttribute('data-agent') === name; })[0];
    if (!match) return;
    match.scrollIntoView({ behavior: 'smooth', block: 'center' });
    match.classList.remove('flash');
    void match.offsetWidth;
    match.classList.add('flash');
    setTimeout(function () { match.classList.remove('flash'); }, 1300);
  }
  $$('[data-tab]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var navId = this.closest('.side') ? this.getAttribute('data-nav-id') : null;
      setView(this.getAttribute('data-tab'), true, navId);
      var jump = this.getAttribute('data-agent-jump');
      if (jump) focusAgent(jump);
    });
  });
  var initialHash = String(location.hash || '').replace('#', '');
  if (initialHash.indexOf('view-') === 0) setView(initialHash.slice(5), false);
  else if (initialHash === 'dashboard') setView('pipeline', false);
  window.addEventListener('popstate', function () {
    var hash = String(location.hash || '').replace('#', '');
    setView(hash.indexOf('view-') === 0 ? hash.slice(5) : 'pipeline', false);
  });

  /* ---------- toasts ---------- */
  var toasts = $('#toasts');
  function toast(msg, kind) {
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.setAttribute('role', 'status');
    el.textContent = msg;
    toasts.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity .2s, transform .2s';
      setTimeout(function () { el.remove(); }, 220);
    }, 3200);
  }

  /* ---------- connectivity ---------- */
  var offlineBanner = $('#offlineBanner');
  var onlineBanner = $('#onlineBanner');
  function netState() {
    if (!navigator.onLine) {
      offlineBanner.classList.add('show');
      onlineBanner.classList.remove('show');
    }
  }
  window.addEventListener('offline', function () {
    offlineBanner.classList.add('show');
    onlineBanner.classList.remove('show');
    toast('Offline — agent runs queued.', 'err');
  });
  window.addEventListener('online', function () {
    offlineBanner.classList.remove('show');
    onlineBanner.classList.add('show');
    setTimeout(function () { onlineBanner.classList.remove('show'); }, 3500);
    toast('Back online — queued runs resumed.', 'ok');
  });
  netState();

  /* ---------- panels (notifications + audit) ---------- */
  var scrim = $('#scrim');
  var openPanel = null;
  function focusableIn(container) {
    return $$('a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])', container)
      .filter(function (el) { return el.getClientRects && el.getClientRects().length; });
  }
  function trapTab(e, container) {
    var items = focusableIn(container);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  function closePanels() {
    $$('.panel').forEach(function (p) {
      p.classList.remove('show');
      p.setAttribute('aria-hidden', 'true');
      p.setAttribute('inert', '');
    });
    scrim.classList.remove('show');
    $('#notifBtn').setAttribute('aria-expanded', 'false');
    openPanel = null;
  }
  function openPanelEl(panel, trigger) {
    closePanels();
    panel.classList.add('show');
    panel.setAttribute('aria-hidden', 'false');
    panel.removeAttribute('inert');
    scrim.classList.add('show');
    openPanel = panel;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    var focusable = focusableIn(panel)[0];
    if (focusable) focusable.focus();
  }
  $('#notifBtn').addEventListener('click', function () {
    if (openPanel === $('#notifPanel')) { closePanels(); return; }
    openPanelEl($('#notifPanel'), this);
    $('#notifBadge').textContent = '0';
    this.setAttribute('aria-label', 'Notifications, 0 unread');
  });
  $('#auditBtn').addEventListener('click', function () { openPanelEl($('#auditPanel')); });
  scrim.addEventListener('click', closePanels);
  $$('[data-close]').forEach(function (b) { b.addEventListener('click', closePanels); });

  function renderHelp(query) {
    var list = $('#helpList');
    if (!list) return;
    list.textContent = '';
    var q = String(query || '').toLowerCase().trim();
    var shown = helpArticles.filter(function (article) {
      return !q || (article.title + ' ' + article.tags + ' ' + article.body).toLowerCase().indexOf(q) !== -1;
    });
    if (!shown.length) {
      var empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No article matches that search.';
      list.appendChild(empty);
      return;
    }
    shown.forEach(function (article) {
      var item = document.createElement('section');
      item.className = 'help-item';
      var tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = article.tags.split(' ')[0];
      var title = document.createElement('h3');
      title.textContent = article.title;
      var body = document.createElement('p');
      body.textContent = article.body;
      item.appendChild(tag);
      item.appendChild(title);
      item.appendChild(body);
      list.appendChild(item);
    });
  }
  function loadHelp() {
    if (window.ZOF_HELP_ARTICLES && window.ZOF_HELP_ARTICLES.length) {
      helpArticles = window.ZOF_HELP_ARTICLES;
      renderHelp('');
      return;
    }
    fetch('./help.json')
      .then(function (r) { return r.json(); })
      .then(function (items) { helpArticles = items; renderHelp(''); })
      .catch(function () { renderHelp(''); });
  }
  loadHelp();
  $('#helpBtn').addEventListener('click', function () {
    if (openPanel === $('#helpPanel')) closePanels();
    else openPanelEl($('#helpPanel'), this);
  });
  $('#helpSearch').addEventListener('input', function () { renderHelp(this.value); });

  /* ---------- demo modal ---------- */
  var demoModal = $('#demoModal');
  var lastFocus = null;
  function openDemo(name) {
    lastFocus = document.activeElement;
    $('#demoProspect').textContent = name || 'Prospect';
    $('#demoHeadline').textContent = 'Built for ' + (name || 'your team') + ' — live in minutes';
    var slug = (name || 'demo').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    $('#demoUrl').textContent = demoUrl('/d/' + slug);
    demoModal.classList.add('show');
    demoModal.removeAttribute('inert');
    var f = focusableIn(demoModal)[0];
    if (f) f.focus();
  }
  function closeDemo() {
    demoModal.classList.remove('show');
    demoModal.setAttribute('inert', '');
    if (lastFocus) lastFocus.focus();
  }
  $$('.deal[data-deal]').forEach(function (b) {
    b.addEventListener('click', function () { openDemo(b.getAttribute('data-deal')); });
  });
  $$('.demo[data-demo]').forEach(function (b) {
    b.addEventListener('click', function () { openDemo(b.getAttribute('data-demo')); });
  });
  $$('#demoModal [data-close]').forEach(function (b) { b.addEventListener('click', closeDemo); });
  demoModal.addEventListener('click', function (e) { if (e.target === demoModal) closeDemo(); });
  $('#copyLink').addEventListener('click', function () {
    var url = 'https://' + $('#demoUrl').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(url).catch(function () {});
    toast('Link copied: ' + url, 'ok');
  });

  /* ---------- keyboard: esc + focus trap ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeUserMenu();
      if (demoModal.classList.contains('show')) closeDemo();
      else if (openPanel) closePanels();
    }
    if (e.key === 'Tab') {
      if (demoModal.classList.contains('show')) trapTab(e, demoModal);
      else if (openPanel) trapTab(e, openPanel);
    }
    if (e.key === '/' && document.activeElement !== $('#search')) {
      e.preventDefault();
      $('#search').focus();
    }
    if (e.key === '?' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      openPanelEl($('#helpPanel'), $('#helpBtn'));
    }
  });

  /* ---------- agent controls ---------- */
  $$('.agent').forEach(function (agent) {
    var dot = agent.querySelector('.dot');
    var st = agent.querySelector('.st');
    var cancel = agent.querySelector('[data-act="cancel"]');
    var retry = agent.querySelector('[data-act="retry"]');
    var name = agent.getAttribute('data-agent');
    var original = st.textContent;
    function running() { return dot.classList.contains('run'); }
    cancel.addEventListener('click', function () {
      if (!running()) return;
      dot.classList.remove('run');
      st.textContent = name + ' · cancelled by you';
      cancel.disabled = true;
      retry.disabled = false;
      toast(name + ' run cancelled.', 'err');
      appendAudit(name, 'Cancelled by user');
    });
    retry.addEventListener('click', function () {
      if (running()) return;
      dot.classList.add('run');
      dot.classList.remove('err');
      st.textContent = name + ' · re-running…';
      retry.disabled = true;
      cancel.disabled = false;
      toast(name + ' re-running.', 'ok');
      appendAudit(name, 'Re-run triggered by user');
      setTimeout(function () {
        dot.classList.remove('run');
        st.textContent = original;
        cancel.disabled = true;
        retry.disabled = false;
        toast(name + ' completed.', 'ok');
        appendAudit(name, 'Completed successfully');
      }, 2200);
    });
  });

  function appendAudit(name, detail) {
    var body = $('#auditBody');
    var log = document.createElement('div');
    log.className = 'log';
    var now = new Date();
    var t = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    log.innerHTML = '<div class="t"></div><div class="a"></div><div class="d"></div>';
    log.querySelector('.t').textContent = t;
    log.querySelector('.a').textContent = name + ' · manual';
    log.querySelector('.d').textContent = detail;
    body.insertBefore(log, body.firstChild);
  }

  function localSourcedBrief() {
    var claims = [
      {
        claim: 'Acme Logistics operates a regional freight network.',
        source_url: 'https://example.com/acme/overview',
        artifact_ref: 'sample-acme-overview'
      },
      {
        claim: 'Acme Logistics is evaluating route optimisation tooling.',
        source_url: 'https://example.com/acme/stack',
        artifact_ref: 'sample-acme-stack'
      },
      {
        claim: 'Acme Logistics named a CFO sponsor for the pilot.',
        source_url: 'https://example.com/acme/sponsor',
        artifact_ref: 'sample-acme-sponsor'
      }
    ];
    return {
      brief: {
        summary: 'Sourced brief for Acme Logistics: ' + claims.length + ' sample claims. Human approval required before use.',
        claims: claims,
        provider: 'local-fixture',
        prompt_version: 'sourced-research-brief-v1',
        cost: 0
      },
      task: { status: 'awaiting_approval' }
    };
  }

  function renderBrief(data, mode) {
    var body = $('#briefBody');
    if (!body) return;
    body.textContent = '';
    var brief = data && data.brief ? data.brief : localSourcedBrief().brief;
    var claims = typeof brief.claims === 'string' ? JSON.parse(brief.claims) : brief.claims;
    var head = document.createElement('div');
    head.className = 'ok';
    head.textContent = mode + ' · status: ' + ((data && data.task && data.task.status) || 'draft') + ' · ' + (brief.provider || 'fixture');
    body.appendChild(head);
    var summary = document.createElement('div');
    summary.textContent = brief.summary;
    summary.style.marginTop = '6px';
    body.appendChild(summary);
    claims.forEach(function (claim) {
      var row = document.createElement('div');
      row.className = 'help-item';
      var text = document.createElement('div');
      text.textContent = claim.claim;
      var link = document.createElement('a');
      link.href = claim.source_url;
      link.target = '_blank';
      link.rel = 'noopener';
          link.textContent = 'sample source ↗';
      link.style.fontSize = '10.5px';
      row.appendChild(text);
      row.appendChild(link);
      body.appendChild(row);
    });
    var note = document.createElement('div');
    note.className = 'muted';
    note.style.marginTop = '8px';
    note.textContent = 'Draft only — no send path. A human must approve this before use.';
    body.appendChild(note);
  }

  async function generateApiBrief() {
    var account = await apiFetch('/accounts', {
      method: 'POST',
      body: JSON.stringify({ name: 'Acme Logistics', domain: 'acme.example', icp_fit: 82 })
    });
    var local = localSourcedBrief().brief.claims;
    for (var i = 0; i < local.length; i++) {
      await apiFetch('/evidence', {
        method: 'POST',
        body: JSON.stringify({
          account_id: account.item.id,
          claim: local[i].claim,
          source_url: local[i].source_url,
          artifact_ref: local[i].artifact_ref
        })
      });
    }
    var task = await apiFetch('/agent-tasks', {
      method: 'POST',
      body: JSON.stringify({
        idempotency_key: 'demo-acme-research-' + Date.now(),
        kind: 'account_research',
        account_id: account.item.id,
        dry_run: true
      })
    });
    var id = task.item.id;
    await apiFetch('/agent-tasks/' + id + '/claim', {
      method: 'POST',
      body: JSON.stringify({ agent_id: 'research-agent' })
    });
    return apiFetch('/agent-tasks/' + id + '/complete', {
      method: 'POST',
      body: JSON.stringify({ agent_id: 'research-agent', requires_approval: true })
    });
  }

  var briefBtn = $('#briefBtn');
  if (briefBtn) {
    briefBtn.addEventListener('click', async function () {
      var button = this;
      button.disabled = true;
      button.textContent = 'Working…';
      try {
        renderBrief(await generateApiBrief(), 'API · sourced fixture');
        toast('Sourced brief drafted. Human approval required.', 'ok');
      } catch {
        renderBrief(localSourcedBrief(), 'Local demo · no model call');
        toast('API unavailable — showing local sourced demo.', 'ok');
      }
      button.disabled = false;
      button.textContent = 'Generate';
    });
  }

  /* ---------- onboarding empty state ---------- */
  var dashboard = $('#dashboard');
  var emptyState = $('#emptyState');
  $('#emptyToggle').addEventListener('click', function () {
    var showingEmpty = emptyState.classList.toggle('show');
    dashboard.hidden = showingEmpty;
    setView('pipeline', false);
  });
  $('#seedBtn').addEventListener('click', function () {
    emptyState.classList.remove('show');
    dashboard.hidden = false;
    toast('Demo pipeline seeded — 6 accounts, 2 agents running.', 'ok');
  });
  $('#addAcctBtn').addEventListener('click', function () {
    toast('Account creation flow would open here.', 'ok');
  });
  $('#newDemoBtn').addEventListener('click', function () { openDemo('New Prospect'); });

  /* ---------- search filter ---------- */
  $('#search').addEventListener('input', function () {
    searchTerm = this.value.toLowerCase().trim();
    applySearch();
  });

  /* ---------- account menu and settings ---------- */
  var avatarBtn = $('#avatarBtn');
  var userMenu = $('#userMenu');
  function closeUserMenu() {
    if (!userMenu || !avatarBtn) return;
    userMenu.hidden = true;
    avatarBtn.setAttribute('aria-expanded', 'false');
  }
  if (avatarBtn && userMenu) {
    avatarBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var opening = userMenu.hidden;
      userMenu.hidden = !opening;
      avatarBtn.setAttribute('aria-expanded', String(opening));
    });
    document.addEventListener('click', function (e) {
      if (!userMenu.hidden && !userMenu.contains(e.target) && e.target !== avatarBtn) closeUserMenu();
    });
  }
  var userSettingsBtn = $('#userSettingsBtn');
  if (userSettingsBtn) {
    userSettingsBtn.addEventListener('click', function () {
      closeUserMenu();
      setView('settings', true);
    });
  }
  function signOut() { window.location.assign('/logout'); }
  ['#logoutBtn', '#settingsLogoutBtn'].forEach(function (selector) {
    var button = $(selector);
    if (button) button.addEventListener('click', signOut);
  });
  var compactToggle = $('#compactToggle');
  if (compactToggle) {
    compactToggle.checked = prefs.compact;
    compactToggle.addEventListener('change', function () {
      prefs.compact = this.checked;
      savePrefs();
      applyPrefs();
      toast('Density preference saved.', 'ok');
    });
  }
  var labelToggle = $('#labelToggle');
  if (labelToggle) {
    labelToggle.checked = prefs.labels;
    labelToggle.addEventListener('change', function () {
      prefs.labels = this.checked;
      savePrefs();
      applyPrefs();
      toast('Demo label preference saved.', 'ok');
    });
  }

  /* ---------- host-aware demo links ---------- */
  $$('[data-demo-url]').forEach(function (el) {
    el.textContent = demoUrl(el.getAttribute('data-demo-url'));
  });
})();
