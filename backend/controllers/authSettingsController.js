import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { sandboxDB } from './apiController.js';
import { saveSandboxStore } from '../utils/sandboxStore.js';
import {
  bumpTrackedTokenVersion,
  generateBase32Secret,
  issueWebAuthnChallenge,
  consumeWebAuthnChallenge,
  parseDeviceLabel,
  setTrackedTokenVersion,
  verifyTOTPCode
} from '../utils/sessionRegistry.js';

const isDBConnected = () => mongoose.connection.readyState === 1;

const MANDATORY_PRIVACY_POLICY = {
  mandatoryRecordRetention: true,
  mandatoryAuditLogging: true
};

const sanitizeUserSettings = (userObj, req) => {
  const prefs = userObj?.preferences && typeof userObj.preferences === 'object' ? userObj.preferences : {};
  return {
    profile: {
      id: userObj._id || userObj.id,
      fullName: userObj.fullName || '',
      email: userObj.email || '',
      phoneNumber: userObj.phoneNumber || '',
      gender: userObj.gender || 'Other',
      avatarUrl: userObj.avatarUrl || '',
      dateOfBirth: userObj.dateOfBirth || '',
      bloodGroup: userObj.bloodGroup || '',
      address: userObj.address || '',
      emergencyContact: userObj.emergencyContact || { name: '', phone: '' },
      department: userObj.department || '',
      specialization: userObj.specialization || '',
      employeeId: userObj.employeeId || '',
      licenseNumber: userObj.licenseNumber || '',
      experienceYears: userObj.experienceYears || 0,
      role: userObj.role || '',
      hospitalId: userObj.hospitalId ? String(userObj.hospitalId) : null
    },
    preferences: {
      appearance: prefs.appearance || {},
      notifications: prefs.notifications || {},
      regional: prefs.regional || {},
      privacy: {
        ...(prefs.privacy || {}),
        ...MANDATORY_PRIVACY_POLICY
      },
      roleSettings: prefs.roleSettings || {}
    },
    security: {
      twoFactorEnabled: Boolean(userObj.twoFactorEnabled),
      passkeys: (userObj.passkeys || []).map((pk) => ({
        credentialId: pk.credentialId,
        deviceName: pk.deviceName || 'Trusted Device Passkey',
        algorithm: pk.algorithm || 'ES256',
        transports: pk.transports || ['internal'],
        createdAt: pk.createdAt,
        lastUsedAt: pk.lastUsedAt || null
      })),
      trustedDevices: userObj.trustedDevices || [],
      activeSessions:
        (userObj.activeSessions || []).length > 0
          ? userObj.activeSessions
          : [
              {
                sessionId: 'current-session',
                deviceName: parseDeviceLabel(req?.headers?.['user-agent']),
                ipAddress: req?.ip || '127.0.0.1',
                createdAt: new Date().toISOString(),
                lastActiveAt: new Date().toISOString(),
                current: true
              }
            ],
      loginHistory: userObj.loginHistory || []
    }
  };
};

const resolveUserRecord = async (reqUser) => {
  const email = (reqUser?.email || '').toLowerCase().trim();
  const uid = reqUser?._id || reqUser?.id;

  if (isDBConnected()) {
    let doc = null;
    if (uid && mongoose.Types.ObjectId.isValid(uid)) {
      doc = await User.findById(uid);
    }
    if (!doc && email) {
      doc = await User.findOne({ email });
    }
    if (doc) {
      return { mode: 'mongo', record: doc };
    }
  }

  let sUser = sandboxDB.users.find(
    (u) => (uid && (u.id === uid || u._id === uid)) || (email && u.email?.toLowerCase() === email)
  );
  if (!sUser && email) {
    sUser = {
      id: uid || `usr_${Date.now()}`,
      email,
      password: '',
      role: reqUser?.rawRole || reqUser?.role || 'PATIENT',
      fullName: reqUser?.fullName || email.split('@')[0],
      hospitalId: reqUser?.hospitalId || null,
      status: reqUser?.status || 'active',
      preferences: {},
      passkeys: [],
      trustedDevices: [],
      activeSessions: [],
      loginHistory: [],
      tokenVersion: 0
    };
    sandboxDB.users.push(sUser);
    saveSandboxStore(sandboxDB);
  }
  return { mode: 'sandbox', record: sUser };
};

const signAuthToken = (user) => {
  const version = Number(user.tokenVersion || 0);
  setTrackedTokenVersion(user.email || user._id || user.id, version);
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      hospitalId: user.hospitalId ? String(user.hospitalId) : null,
      status: user.status || 'active',
      tokenVersion: version
    },
    process.env.JWT_SECRET || 'jwt_super_secret_123',
    { expiresIn: '30d' }
  );
};

// GET /api/settings/me
export const getMySettings = async (req, res) => {
  const { record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User profile not found' });
  return res.json(sanitizeUserSettings(record, req));
};

// PUT /api/settings/profile
export const updateMyProfile = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User profile not found' });

  const {
    fullName,
    phoneNumber,
    gender,
    avatarUrl,
    dateOfBirth,
    bloodGroup,
    address,
    emergencyContact,
    department,
    specialization,
    licenseNumber,
    experienceYears
  } = req.body || {};

  if (typeof fullName === 'string' && fullName.trim()) record.fullName = fullName.trim();
  if (typeof phoneNumber === 'string') record.phoneNumber = phoneNumber.trim();
  if (gender && ['Male', 'Female', 'Other'].includes(gender)) record.gender = gender;
  if (typeof avatarUrl === 'string') record.avatarUrl = avatarUrl;
  if (typeof dateOfBirth === 'string') record.dateOfBirth = dateOfBirth.trim();
  if (typeof bloodGroup === 'string') record.bloodGroup = bloodGroup.trim();
  if (typeof address === 'string') record.address = address.trim();
  if (emergencyContact && typeof emergencyContact === 'object') {
    record.emergencyContact = {
      name: String(emergencyContact.name || '').trim(),
      phone: String(emergencyContact.phone || '').trim()
    };
  }
  if (typeof department === 'string') record.department = department.trim();
  if (typeof specialization === 'string') record.specialization = specialization.trim();
  if (typeof licenseNumber === 'string') record.licenseNumber = licenseNumber.trim();
  if (experienceYears !== undefined) {
    const yrs = Number(experienceYears);
    if (Number.isFinite(yrs) && yrs >= 0 && yrs <= 80) record.experienceYears = yrs;
  }

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({
    message: 'Profile updated successfully',
    ...sanitizeUserSettings(record, req)
  });
};

// PUT /api/settings/preferences
export const updateMyPreferences = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User profile not found' });

  const prev = record.preferences && typeof record.preferences === 'object' ? record.preferences : {};
  const incoming = req.body || {};

  const nextPrefs = {
    appearance: { ...(prev.appearance || {}), ...(incoming.appearance || {}) },
    notifications: { ...(prev.notifications || {}), ...(incoming.notifications || {}) },
    regional: { ...(prev.regional || {}), ...(incoming.regional || {}) },
    privacy: {
      ...(prev.privacy || {}),
      ...(incoming.privacy || {}),
      ...MANDATORY_PRIVACY_POLICY
    },
    roleSettings: { ...(prev.roleSettings || {}), ...(incoming.roleSettings || {}) }
  };

  record.preferences = nextPrefs;
  if (mode === 'mongo') {
    record.markModified('preferences');
    await record.save();
  } else {
    saveSandboxStore(sandboxDB);
  }

  return res.json({
    message: 'Preferences saved successfully',
    preferences: nextPrefs
  });
};

// POST /api/auth/change-password
export const changeMyPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current password and new password are required.' });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters long.' });
  }

  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const storedHash = record.password || '';
  const isCurrentValid = storedHash ? await bcrypt.compare(currentPassword, storedHash) : false;
  if (!isCurrentValid) {
    return res.status(401).json({ message: 'Current password verification failed.' });
  }

  const sameAsOld = await bcrypt.compare(newPassword, storedHash);
  if (sameAsOld) {
    return res.status(400).json({ message: 'New password must be different from your current password.' });
  }

  if (mode === 'mongo') {
    record.password = newPassword; // User.pre('save') hashes automatically
    record.loginHistory = [
      {
        method: 'Password Changed',
        deviceName: parseDeviceLabel(req.headers['user-agent']),
        ipAddress: req.ip || '127.0.0.1',
        status: 'Success',
        timestamp: new Date()
      },
      ...(record.loginHistory || [])
    ].slice(0, 20);
    await record.save();
  } else {
    const salt = await bcrypt.genSalt(10);
    record.password = await bcrypt.hash(newPassword, salt);
    record.loginHistory = [
      {
        method: 'Password Changed',
        deviceName: parseDeviceLabel(req.headers['user-agent']),
        ipAddress: req.ip || '127.0.0.1',
        status: 'Success',
        timestamp: new Date().toISOString()
      },
      ...(record.loginHistory || [])
    ].slice(0, 20);
    saveSandboxStore(sandboxDB);
  }

  return res.json({ message: 'Password updated securely.' });
};

// POST /api/auth/verify-password (used for Lock Screen unlock)
export const verifyMyPassword = async (req, res) => {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ message: 'Password is required.' });

  const { record } = await resolveUserRecord(req.user);
  if (!record || !record.password) {
    return res.status(401).json({ message: 'Password verification failed.' });
  }
  const ok = await bcrypt.compare(password, record.password);
  if (!ok) return res.status(401).json({ message: 'Incorrect password.' });

  return res.json({ verified: true });
};

// POST /api/auth/2fa/setup
export const setupTwoFactor = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const secret = generateBase32Secret(20);
  record.twoFactorSecret = secret;
  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  const label = encodeURIComponent(`MediCare+:${record.email}`);
  const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=MediCare%2B`;

  return res.json({
    secret,
    otpauthUrl,
    twoFactorEnabled: Boolean(record.twoFactorEnabled)
  });
};

// POST /api/auth/2fa/verify
export const toggleTwoFactor = async (req, res) => {
  const { enable, code, password } = req.body || {};
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  if (enable) {
    if (!record.twoFactorSecret) {
      return res.status(400).json({ message: 'Generate a 2FA setup key first.' });
    }
    if (!verifyTOTPCode(record.twoFactorSecret, code)) {
      return res.status(400).json({ message: 'Invalid 6-digit verification code.' });
    }
    record.twoFactorEnabled = true;
  } else {
    const validPass = password && record.password ? await bcrypt.compare(password, record.password) : false;
    const validTotp = code && record.twoFactorSecret ? verifyTOTPCode(record.twoFactorSecret, code) : false;
    if (!validPass && !validTotp) {
      return res.status(401).json({ message: 'Provide a valid 6-digit code or account password to disable 2FA.' });
    }
    record.twoFactorEnabled = false;
  }

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({
    message: record.twoFactorEnabled ? 'Two-factor authentication enabled.' : 'Two-factor authentication disabled.',
    twoFactorEnabled: Boolean(record.twoFactorEnabled)
  });
};

// POST /api/auth/logout-all
export const logoutAllDevices = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const nextVersion = bumpTrackedTokenVersion(record.email || record._id || record.id, record.tokenVersion || 0);
  record.tokenVersion = nextVersion;
  record.activeSessions = [];
  record.loginHistory = [
    {
      method: 'Signed out from all devices',
      deviceName: parseDeviceLabel(req.headers['user-agent']),
      ipAddress: req.ip || '127.0.0.1',
      status: 'Revoked All Tokens',
      timestamp: new Date().toISOString()
    },
    ...(record.loginHistory || [])
  ].slice(0, 20);

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({
    message: 'All active sessions across all devices have been revoked.',
    tokenVersion: nextVersion
  });
};

// DELETE /api/settings/sessions/:sessionId
export const revokeSession = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const targetId = req.params.sessionId;
  record.activeSessions = (record.activeSessions || []).filter((s) => String(s.sessionId) !== String(targetId));

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({ message: 'Session removed.', activeSessions: record.activeSessions });
};

// POST /api/settings/trusted-devices
export const registerTrustedDevice = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const { deviceId, deviceName } = req.body || {};
  const label = deviceName || parseDeviceLabel(req.headers['user-agent']);
  const id = deviceId || `dev_${crypto.randomBytes(6).toString('hex')}`;

  const existing = (record.trustedDevices || []).filter((d) => d.deviceId !== id);
  record.trustedDevices = [
    {
      deviceId: id,
      deviceName: label,
      browser: parseDeviceLabel(req.headers['user-agent']),
      addedAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString()
    },
    ...existing
  ].slice(0, 10);

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({ message: 'Device marked as trusted.', trustedDevices: record.trustedDevices });
};

// DELETE /api/settings/trusted-devices/:deviceId
export const removeTrustedDevice = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  record.trustedDevices = (record.trustedDevices || []).filter((d) => d.deviceId !== req.params.deviceId);
  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({ message: 'Trusted device removed.', trustedDevices: record.trustedDevices });
};

// POST /api/auth/webauthn/register-options
export const webauthnRegisterOptions = async (req, res) => {
  const { record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const challenge = issueWebAuthnChallenge(`reg:${record.email}`);
  const userIdB64Url = Buffer.from(String(record._id || record.id || record.email)).toString('base64url');

  return res.json({
    challenge,
    rp: {
      name: 'MediCare+ HMS'
    },
    user: {
      id: userIdB64Url,
      name: record.email,
      displayName: record.fullName || record.email
    },
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 }, // ES256
      { type: 'public-key', alg: -257 } // RS256
    ],
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred'
    },
    timeout: 60000,
    excludeCredentials: (record.passkeys || []).map((pk) => ({
      id: pk.credentialId,
      type: 'public-key'
    }))
  });
};

// POST /api/auth/webauthn/register-verify
export const webauthnRegisterVerify = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const { credentialId, clientDataJSON, publicKey, transports, deviceName } = req.body || {};
  if (!credentialId || !clientDataJSON) {
    return res.status(400).json({ message: 'Invalid WebAuthn credential payload.' });
  }

  let parsedClientData;
  try {
    parsedClientData = JSON.parse(Buffer.from(clientDataJSON, 'base64url').toString('utf8'));
  } catch {
    return res.status(400).json({ message: 'Malformed clientDataJSON.' });
  }

  if (parsedClientData.type !== 'webauthn.create') {
    return res.status(400).json({ message: 'Invalid WebAuthn ceremony type.' });
  }

  if (!consumeWebAuthnChallenge(`reg:${record.email}`, parsedClientData.challenge)) {
    return res.status(400).json({ message: 'WebAuthn registration challenge expired or invalid.' });
  }

  // Never store raw biometrics — store cryptographic public-key credential metadata only
  const already = (record.passkeys || []).some((pk) => pk.credentialId === credentialId);
  if (!already) {
    record.passkeys = [
      ...(record.passkeys || []),
      {
        credentialId,
        publicKey: publicKey || credentialId,
        algorithm: 'ES256',
        deviceName: deviceName || parseDeviceLabel(req.headers['user-agent']),
        transports: Array.isArray(transports) && transports.length ? transports : ['internal'],
        counter: 0,
        createdAt: new Date().toISOString(),
        lastUsedAt: null
      }
    ];
  }

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.status(201).json({
    message: 'Passkey registered via WebAuthn (zero biometric data stored).',
    passkeys: sanitizeUserSettings(record, req).security.passkeys
  });
};

// DELETE /api/auth/webauthn/passkeys/:credentialId
export const deleteWebAuthnPasskey = async (req, res) => {
  const { mode, record } = await resolveUserRecord(req.user);
  if (!record) return res.status(404).json({ message: 'User account not found.' });

  const credId = decodeURIComponent(req.params.credentialId || '');
  record.passkeys = (record.passkeys || []).filter((pk) => pk.credentialId !== credId);

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({
    message: 'Passkey removed.',
    passkeys: sanitizeUserSettings(record, req).security.passkeys
  });
};

// POST /api/auth/webauthn/auth-options (Public email-scoped passkey challenge for Login & Lock Screen)
export const webauthnAuthOptions = async (req, res) => {
  const cleanEmail = String(req.body?.email || '').toLowerCase().trim();
  if (!cleanEmail) {
    return res.status(400).json({ message: 'Email address is required for passkey sign-in.' });
  }

  const { record } = await resolveUserRecord({ email: cleanEmail });
  if (!record || !Array.isArray(record.passkeys) || record.passkeys.length === 0) {
    return res.status(404).json({ message: 'No registered passkey found for this account.' });
  }

  const challenge = issueWebAuthnChallenge(`auth:${cleanEmail}`);
  return res.json({
    challenge,
    timeout: 60000,
    userVerification: 'preferred',
    allowCredentials: record.passkeys.map((pk) => ({
      id: pk.credentialId,
      type: 'public-key',
      transports: pk.transports || ['internal']
    }))
  });
};

// POST /api/auth/webauthn/auth-verify
export const webauthnAuthVerify = async (req, res) => {
  const { email, credentialId, clientDataJSON } = req.body || {};
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail || !credentialId || !clientDataJSON) {
    return res.status(400).json({ message: 'Incomplete passkey assertion.' });
  }

  let parsedClientData;
  try {
    parsedClientData = JSON.parse(Buffer.from(clientDataJSON, 'base64url').toString('utf8'));
  } catch {
    return res.status(400).json({ message: 'Malformed assertion clientDataJSON.' });
  }

  if (parsedClientData.type !== 'webauthn.get') {
    return res.status(400).json({ message: 'Invalid WebAuthn assertion type.' });
  }

  if (!consumeWebAuthnChallenge(`auth:${cleanEmail}`, parsedClientData.challenge)) {
    return res.status(401).json({ message: 'Passkey challenge expired or invalid.' });
  }

  const { mode, record } = await resolveUserRecord({ email: cleanEmail });
  if (!record) return res.status(404).json({ message: 'Account not found.' });

  const matchedPasskey = (record.passkeys || []).find((pk) => pk.credentialId === credentialId);
  if (!matchedPasskey) {
    return res.status(401).json({ message: 'Passkey credential is not registered to this user.' });
  }

  if (record.status === 'suspended' || record.status === 'disabled') {
    return res.status(403).json({ message: `Account is ${record.status}.` });
  }

  matchedPasskey.counter = Number(matchedPasskey.counter || 0) + 1;
  matchedPasskey.lastUsedAt = new Date().toISOString();

  const deviceLabel = parseDeviceLabel(req.headers['user-agent']);
  record.loginHistory = [
    {
      method: 'WebAuthn Passkey',
      deviceName: matchedPasskey.deviceName || deviceLabel,
      ipAddress: req.ip || '127.0.0.1',
      status: 'Success',
      timestamp: new Date().toISOString()
    },
    ...(record.loginHistory || [])
  ].slice(0, 20);

  if (mode === 'mongo') await record.save();
  else saveSandboxStore(sandboxDB);

  return res.json({
    id: record._id || record.id,
    email: record.email,
    role: record.role,
    fullName: record.fullName,
    phoneNumber: record.phoneNumber || '',
    gender: record.gender || 'Other',
    avatarUrl: record.avatarUrl || '',
    department: record.department || '',
    specialization: record.specialization || '',
    employeeId: record.employeeId || '',
    hospitalId: record.hospitalId ? String(record.hospitalId) : null,
    globalPatientId: record.globalPatientId || null,
    status: record.status || 'active',
    preferences: record.preferences || {},
    token: signAuthToken(record)
  });
};
