// WebAuthn / Android Biometric Fingerprint & Screen-Lock Utilities

const CRED_ID_KEY = 'medicare_biometric_cred_id';
const ENABLED_KEY = 'medicare_biometrics_enabled';

const bufferToBase64Url = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const base64UrlToBuffer = (base64Url) => {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

const randomChallenge = () => {
  const arr = new Uint8Array(32);
  window.crypto.getRandomValues(arr);
  return arr;
};

const notifyBiometricChange = () => {
  try {
    window.dispatchEvent(new CustomEvent('medicare-biometrics-updated'));
  } catch {
    // Ignored
  }
};

export const isBiometricsEnabled = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
};

export const isWebAuthnSupported = () =>
  typeof window !== 'undefined' &&
  typeof window.PublicKeyCredential !== 'undefined' &&
  typeof navigator !== 'undefined' &&
  Boolean(navigator.credentials);

export const checkPlatformBiometricsAvailable = async () => {
  if (!isWebAuthnSupported() || !window.isSecureContext) {
    return false;
  }
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
};

export const registerBiometricCredential = async (user = null) => {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return {
      ok: false,
      message: 'Android Fingerprint requires HTTPS or localhost.'
    };
  }
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      message: 'WebAuthn biometrics is unsupported in this browser.'
    };
  }

  const platformAvailable = await checkPlatformBiometricsAvailable();
  if (!platformAvailable) {
    return {
      ok: false,
      message: 'No device fingerprint/screen lock sensor detected on this device.'
    };
  }

  try {
    const email = (user?.email || 'patient@medicareplus.health').trim();
    const displayName = (user?.fullName || email.split('@')[0] || 'MediCare+ User').trim();
    const userIdBytes = new TextEncoder().encode(user?.uid || user?.id || email).slice(0, 32);

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: randomChallenge(),
        rp: {
          name: 'MediCare+ Hospital System'
        },
        user: {
          id: userIdBytes,
          name: email,
          displayName
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          userVerification: 'required'
        },
        timeout: 60000
      }
    });

    if (!credential || !credential.rawId) {
      return { ok: false, message: 'Biometric enrollment could not be completed.' };
    }

    localStorage.setItem(CRED_ID_KEY, bufferToBase64Url(credential.rawId));
    localStorage.setItem(ENABLED_KEY, 'true');
    notifyBiometricChange();
    return {
      ok: true,
      message: 'Device fingerprint / screen lock registered and enabled.'
    };
  } catch (err) {
    if (err?.name === 'NotAllowedError') {
      return {
        ok: false,
        message: 'Fingerprint verification was cancelled or timed out.'
      };
    }
    return {
      ok: false,
      message: err?.message || 'Unable to enable fingerprint authentication.'
    };
  }
};

export const verifyBiometricCredential = async (user = null) => {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return {
      ok: false,
      message: 'Android Fingerprint requires HTTPS or localhost.'
    };
  }
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      message: 'Biometrics unsupported on this browser.'
    };
  }

  let storedId;
  try {
    storedId = localStorage.getItem(CRED_ID_KEY);
  } catch {
    storedId = null;
  }

  // If biometrics wasn't enrolled yet on this device, enroll first so Android shows the prompt
  if (!storedId) {
    return registerBiometricCredential(user);
  }

  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomChallenge(),
        allowCredentials: [
          {
            id: base64UrlToBuffer(storedId),
            type: 'public-key',
            transports: ['internal']
          }
        ],
        userVerification: 'required',
        timeout: 60000
      }
    });

    if (!assertion) {
      return { ok: false, message: 'Fingerprint verification did not succeed.' };
    }

    return { ok: true, message: 'Fingerprint verified ✓' };
  } catch (err) {
    // Re-enroll if stored credential became invalid after browser/data reset
    if (err?.name === 'InvalidStateError' || err?.name === 'NotFoundError') {
      localStorage.removeItem(CRED_ID_KEY);
      return registerBiometricCredential(user);
    }
    if (err?.name === 'NotAllowedError') {
      return { ok: false, message: 'Fingerprint scan cancelled or failed.' };
    }
    return { ok: false, message: err?.message || 'Fingerprint verification failed.' };
  }
};

export const disableBiometrics = () => {
  try {
    localStorage.removeItem(ENABLED_KEY);
    localStorage.removeItem(CRED_ID_KEY);
  } catch {
    // Ignored
  }
  notifyBiometricChange();
};
