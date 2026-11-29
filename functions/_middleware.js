const COOKIE = 'zof_session';
const encoder = new TextEncoder();
const SESSION_MS = 8 * 60 * 60 * 1000;
const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
};

function base64url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function constantEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

async function digest(value) {
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return base64url(new Uint8Array(hash));
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return base64url(new Uint8Array(signature));
}

function readCookie(header, name) {
  const entry = String(header || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(name + '='));
  return entry ? entry.slice(name.length + 1) : '';
}

async function hasValidSession(request, secret) {
  const value = readCookie(request.headers.get('cookie'), COOKIE);
  if (!value) return false;
  const parts = value.split('.');
  if (parts.length !== 2 || !/^\d+$/.test(parts[0])) return false;
  const expiry = Number(parts[0]);
  if (!Number.isFinite(expiry) || expiry < Date.now()) return false;
  const expected = await sign(parts[0], secret);
  return constantEqual(parts[1], expected);
}

function loginPage(showError, configured, signedOut) {
  const error = showError
    ? '<p class="error" role="alert">Incorrect access code. Try again.</p>'
    : '';
  const out = signedOut
    ? '<p class="ok" role="status">You have been signed out. Session cleared.</p>'
    : '';
  const notice = configured
    ? ''
    : '<p class="error" role="alert">Access is not configured yet. Set ACCESS_PASSWORD and SESSION_SECRET in Cloudflare Pages.</p>';
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Zof Command Center — Access</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0B1220;color:#EAF0F8;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;padding:20px}.box{width:min(400px,100%);background:#111B2E;border:1px solid #24344f;border-radius:18px;padding:32px;box-shadow:0 24px 70px rgba(0,0,0,.35)}.mark{width:38px;height:38px;border-radius:11px;background:linear-gradient(135deg,#2563EB,#0F766E);display:grid;place-items:center;font-weight:800;margin-bottom:18px}.eyebrow{font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#A8B5C8;font-weight:700}h1{font-size:21px;letter-spacing:-.4px;margin-bottom:8px}p{font-size:12.5px;color:#A8B5C8;line-height:1.55;margin-bottom:20px}label{display:block;font-size:11px;font-weight:700;margin-bottom:6px;color:#A8B5C8}input{width:100%;background:#0B1220;border:1px solid #24344f;border-radius:10px;color:#EAF0F8;padding:11px 13px;font-size:14px;margin-bottom:14px}button{width:100%;border:0;border-radius:10px;background:#2563EB;color:#fff;font-weight:700;padding:11px;font-size:14px}button:hover{filter:brightness(1.08)}.error{background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.35);color:#F87171;padding:9px 11px;border-radius:9px;font-size:12px;margin-bottom:14px}.ok{background:rgba(34,197,94,.12);border:1px solid rgba(34,197,94,.35);color:#4ADE80;padding:9px 11px;border-radius:9px;font-size:12px;margin-bottom:14px}.foot{margin-top:18px;font-size:10.5px;color:#70809a;text-align:center}</style></head><body><main class="box"><div class="mark">Z</div><div class="eyebrow">Zof · Sales Engineering</div><h1>Command Center access</h1><p>This workspace is private. Enter the access code provided by the owner to continue.</p>' + notice + error + out + '<form method="post" action="/login"><label for="password">Access code</label><input id="password" name="password" type="password" autocomplete="current-password" required autofocus><button type="submit">Enter workspace</button></form><div class="foot">Protected at the Cloudflare edge · sessions expire after 8 hours</div></main></body></html>';
}

function htmlResponse(body, status) {
  return new Response(body, {
    status,
    headers: Object.assign(
      {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex, nofollow'
      },
      SECURITY_HEADERS
    )
  });
}

function redirect(location, headers = {}) {
  return new Response(null, {
    status: 303,
    headers: Object.assign({ location, 'cache-control': 'no-store' }, SECURITY_HEADERS, headers)
  });
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const configured = Boolean(env.ACCESS_PASSWORD && env.SESSION_SECRET);

  if (url.pathname === '/logout') {
    return redirect('/login?logged_out=1', {
      'set-cookie': COOKIE + '=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0'
    });
  }

  if (url.pathname === '/login') {
    if (!configured) return htmlResponse(loginPage(false, false), 503);
    if (request.method === 'GET') {
      return htmlResponse(
        loginPage(url.searchParams.has('error'), true, url.searchParams.has('logged_out')),
        200
      );
    }
    if (request.method === 'POST') {
      const body = await request.text();
      const password = new URLSearchParams(body).get('password') || '';
      const expectedHash = await digest(env.ACCESS_PASSWORD);
      const suppliedHash = await digest(password);
      if (!constantEqual(expectedHash, suppliedHash)) return redirect('/login?error=1');
      const expiry = String(Date.now() + SESSION_MS);
      const signature = await sign(expiry, env.SESSION_SECRET);
      return redirect('/', {
        'set-cookie': COOKIE + '=' + expiry + '.' + signature + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=' + Math.floor(SESSION_MS / 1000)
      });
    }
    return htmlResponse(loginPage(false, true), 405);
  }

  if (!configured) return htmlResponse(loginPage(false, false), 503);
  if (await hasValidSession(request, env.SESSION_SECRET)) return next();
  return htmlResponse(loginPage(false, true), 401);
}
