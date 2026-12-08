/**
 * Centralized Security, Rate Limiting, Input Sanitization & Audit Logging Middleware
 */

const rateBuckets = new Map();

/** Set standard defensive HTTP security headers on every response. */
export const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=()');
  next();
};

/**
 * In-memory sliding-window rate limiter (zero extra dependencies).
 * Prevents brute-force credential stuffing and API flooding.
 */
export const createRateLimiter = ({ windowMs = 60_000, max = 300, keyPrefix = 'api' } = {}) => {
  return (req, res, next) => {
    const ip =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const record = rateBuckets.get(key);

    if (!record || now > record.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        message: 'Too many requests. Please wait briefly before trying again.',
        retryAfterSeconds: retryAfterSec
      });
    }

    return next();
  };
};

const stripUnsafeStrings = (val) => {
  if (typeof val !== 'string') return val;
  return val
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '');
};

const sanitizeObject = (input) => {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return stripUnsafeStrings(input);
  if (Array.isArray(input)) return input.map(sanitizeObject);
  if (typeof input === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(input)) {
      // Drop MongoDB operator injection keys ($ne, $where, etc.) & prototype pollution keys
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      clean[k] = sanitizeObject(v);
    }
    return clean;
  }
  return input;
};

/** Sanitize incoming request body and query parameters against XSS and NoSQL injection. */
export const sanitizeInputs = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanQuery = sanitizeObject(req.query);
    for (const key of Object.keys(req.query)) {
      delete req.query[key];
    }
    Object.assign(req.query, cleanQuery);
  }
  next();
};
