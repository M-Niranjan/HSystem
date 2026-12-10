import crypto from 'crypto';

// In-memory store for session token versions & short-lived WebAuthn challenges
// (works seamlessly alongside both MongoDB and offline sandboxDB without circular imports)
const tokenVersions = new Map();
const webauthnChallenges = new Map();

export const getTrackedTokenVersion = (userKey) => {
  if (!userKey) return 0;
  return tokenVersions.get(String(userKey).toLowerCase()) ?? 0;
};

export const setTrackedTokenVersion = (userKey, version) => {
  if (!userKey) return 0;
  const v = Number(version) || 0;
  tokenVersions.set(String(userKey).toLowerCase(), v);
  return v;
};

export const bumpTrackedTokenVersion = (userKey, currentVersion = 0) => {
  const prev = Math.max(getTrackedTokenVersion(userKey), Number(currentVersion) || 0);
  const next = prev + 1;
  setTrackedTokenVersion(userKey, next);
  return next;
};

export const parseDeviceLabel = (userAgent = '') => {
  const ua = String(userAgent || '');
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/Chrome\//i.test(ua)) browser = 'Google Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';

  let os = 'Desktop';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iOS/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} on ${os}`;
};

export const issueWebAuthnChallenge = (key) => {
  const challenge = crypto.randomBytes(32).toString('base64url');
  webauthnChallenges.set(String(key), {
    challenge,
    expiresAt: Date.now() + 5 * 60_000
  });
  return challenge;
};

export const consumeWebAuthnChallenge = (key, candidate) => {
  const rec = webauthnChallenges.get(String(key));
  webauthnChallenges.delete(String(key));
  if (!rec || rec.expiresAt < Date.now()) return false;
  return rec.challenge === candidate;
};

// RFC 4648 Base32 secret & RFC 6238 TOTP (30-second window) using Node native crypto
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export const generateBase32Secret = (bytes = 20) => {
  const buf = crypto.randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
};

const decodeBase32 = (base32Str = '') => {
  const clean = String(base32Str).toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
};

export const computeTOTPCode = (secret, stepOffset = 0) => {
  const key = decodeBase32(secret);
  const counter = Math.floor(Date.now() / 1000 / 30) + stepOffset;
  const msg = Buffer.alloc(8);
  msg.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  msg.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
};

export const verifyTOTPCode = (secret, inputCode) => {
  const clean = String(inputCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean) || !secret) return false;
  for (const offset of [-1, 0, 1]) {
    if (computeTOTPCode(secret, offset) === clean) return true;
  }
  return false;
};
