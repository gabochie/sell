import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

export class RateLimiter {
  constructor(max, windowMs) {
    this.max = max;
    this.windowMs = windowMs;
    this.hits = new Map();
  }

  check(key) {
    const now = Date.now();
    const previous = this.hits.get(key) || [];
    const recent = previous.filter((time) => now - time < this.windowMs);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}

export class SessionStore {
  constructor() {
    this.sessions = new Map();
  }

  create(tenantId) {
    const token = randomUUID();
    this.sessions.set(token, { token, tenantId, createdAt: Date.now() });
    return token;
  }

  get(token) {
    return this.sessions.get(token) || null;
  }
}

export function safeEqual(left, right) {
  const a = createHash('sha256').update(String(left == null ? '' : left)).digest();
  const b = createHash('sha256').update(String(right == null ? '' : right)).digest();
  return timingSafeEqual(a, b);
}
