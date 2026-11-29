(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var APP_HOST = (window.ZOF_CC_CONFIG && window.ZOF_CC_CONFIG.appHost) || location.host;
  function demoUrl(path) { return APP_HOST + path; }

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

  /* ---------- reviewer demo login gate ---------- */
  var gate = $('#gate');
  var params = new URLSearchParams(location.search);
  if (params.has('demo')) sessionStorage.setItem('zofcc-auth', '1');
  if (sessionStorage.getItem('zofcc-auth') === '1') gate.classList.add('hide');
  $('#gateForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('#email').value.trim();
    var pass = $('#pass').value;
    if (email && pass === 'zof-demo') {
      sessionStorage.setItem('zofcc-auth', '1');
      gate.classList.add('hide');
      toast('Welcome, reviewer. Demo workspace loaded.', 'ok');
    } else {
      $('#gateErr').classList.add('show');
      $('#pass').focus();
    }
  });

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

  /* ---------- service worker + install ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
  var installBtn = $('#installBtn');
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () {
      deferredPrompt = null;
      installBtn.hidden = true;
    });
  });
  window.addEventListener('appinstalled', function () {
    installBtn.hidden = true;
    toast('App installed.', 'ok');
  });

  /* ---------- panels (notifications + audit) ---------- */
  var scrim = $('#scrim');
  var openPanel = null;
  function closePanels() {
    $$('.panel').forEach(function (p) {
      p.classList.remove('show');
      p.setAttribute('aria-hidden', 'true');
    });
    scrim.classList.remove('show');
    $('#notifBtn').setAttribute('aria-expanded', 'false');
    openPanel = null;
  }
  function openPanelEl(panel, trigger) {
    closePanels();
    panel.classList.add('show');
    panel.setAttribute('aria-hidden', 'false');
    scrim.classList.add('show');
    openPanel = panel;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    var focusable = panel.querySelector('button, [href], input');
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
    var f = demoModal.querySelector('button');
    if (f) f.focus();
  }
  function closeDemo() {
    demoModal.classList.remove('show');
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

  /* ---------- keyboard: esc + focus trap-ish ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (demoModal.classList.contains('show')) closeDemo();
      else if (openPanel) closePanels();
    }
    if (e.key === '/' && document.activeElement !== $('#search')) {
      e.preventDefault();
      $('#search').focus();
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

  /* ---------- onboarding empty state ---------- */
  var dashboard = $('#dashboard');
  var emptyState = $('#emptyState');
  $('#emptyToggle').addEventListener('click', function () {
    var showingEmpty = emptyState.classList.toggle('show');
    dashboard.style.display = showingEmpty ? 'none' : '';
  });
  $('#seedBtn').addEventListener('click', function () {
    emptyState.classList.remove('show');
    dashboard.style.display = '';
    toast('Demo pipeline seeded — 6 accounts, 2 agents running.', 'ok');
  });
  $('#addAcctBtn').addEventListener('click', function () {
    toast('Account creation flow would open here.', 'ok');
  });
  $('#newDemoBtn').addEventListener('click', function () { openDemo('New Prospect'); });

  /* ---------- search filter ---------- */
  $('#search').addEventListener('input', function () {
    var q = this.value.toLowerCase().trim();
    $$('.deal').forEach(function (d) {
      var hit = !q || d.textContent.toLowerCase().indexOf(q) !== -1;
      d.style.display = hit ? '' : 'none';
    });
  });

  /* ---------- avatar ---------- */
  $('#avatarBtn').addEventListener('click', function () {
    toast('Signed in as reviewer@zof.com · SE, Accra', 'ok');
  });

  /* ---------- host-aware demo links ---------- */
  $$('[data-demo-url]').forEach(function (el) {
    el.textContent = demoUrl(el.getAttribute('data-demo-url'));
  });
})();
