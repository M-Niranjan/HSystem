import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getMySettings,
  updateMyProfile,
  updateMyPreferences,
  changeMyPassword,
  verifyMyPassword,
  setupTwoFactor,
  toggleTwoFactor,
  logoutAllDevices,
  revokeSession,
  registerTrustedDevice,
  removeTrustedDevice,
  webauthnRegisterOptions,
  webauthnRegisterVerify,
  deleteWebAuthnPasskey,
  webauthnAuthOptions,
  webauthnAuthVerify
} from '../controllers/authSettingsController.js';

const router = express.Router();

// Public passkey challenge/verification endpoints (email-scoped)
router.post('/auth/webauthn/auth-options', webauthnAuthOptions);
router.post('/auth/webauthn/auth-verify', webauthnAuthVerify);

// Authenticated User Settings, Security & Session Management
router.get('/settings/me', protect, getMySettings);
router.put('/settings/profile', protect, updateMyProfile);
router.put('/settings/preferences', protect, updateMyPreferences);
router.delete('/settings/sessions/:sessionId', protect, revokeSession);
router.post('/settings/trusted-devices', protect, registerTrustedDevice);
router.delete('/settings/trusted-devices/:deviceId', protect, removeTrustedDevice);

router.post('/auth/change-password', protect, changeMyPassword);
router.post('/auth/verify-password', protect, verifyMyPassword);
router.post('/auth/2fa/setup', protect, setupTwoFactor);
router.post('/auth/2fa/verify', protect, toggleTwoFactor);
router.post('/auth/logout-all', protect, logoutAllDevices);

router.post('/auth/webauthn/register-options', protect, webauthnRegisterOptions);
router.post('/auth/webauthn/register-verify', protect, webauthnRegisterVerify);
router.delete('/auth/webauthn/passkeys/:credentialId', protect, deleteWebAuthnPasskey);

export default router;
