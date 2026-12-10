// Browser WebAuthn / Passkey Helpers (Zero raw biometric data handled or stored)

const base64UrlToUint8 = (b64u = '') => {
  const pad = '='.repeat((4 - (b64u.length % 4)) % 4);
  const b64 = (b64u + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = window.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
};

const bufferToBase64Url = (buf) => {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return window.btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

export const isWebAuthnSupported = () =>
  typeof window !== 'undefined' &&
  typeof window.PublicKeyCredential !== 'undefined' &&
  Boolean(navigator?.credentials?.create);

export const checkPlatformBiometricAvailability = async () => {
  if (!isWebAuthnSupported()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return false;
  } catch {
    return false;
  }
};

export const createPasskeyInBrowser = async (options) => {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn passkeys are not supported in this browser or non-HTTPS origin.');
  }

  const publicKey = {
    ...options,
    challenge: base64UrlToUint8(options.challenge),
    user: {
      ...options.user,
      id: base64UrlToUint8(options.user.id)
    },
    excludeCredentials: (options.excludeCredentials || []).map((c) => ({
      ...c,
      id: base64UrlToUint8(c.id)
    }))
  };

  const credential = await navigator.credentials.create({ publicKey });
  if (!credential) throw new Error('Passkey creation was cancelled.');

  return {
    credentialId: bufferToBase64Url(credential.rawId),
    clientDataJSON: bufferToBase64Url(credential.response.clientDataJSON),
    publicKey: credential.response.getPublicKey
      ? bufferToBase64Url(credential.response.getPublicKey())
      : bufferToBase64Url(credential.rawId),
    transports: credential.response.getTransports ? credential.response.getTransports() : ['internal']
  };
};

export const verifyPasskeyInBrowser = async (options) => {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn passkeys are not supported in this browser.');
  }

  const publicKey = {
    ...options,
    challenge: base64UrlToUint8(options.challenge),
    allowCredentials: (options.allowCredentials || []).map((c) => ({
      ...c,
      id: base64UrlToUint8(c.id)
    }))
  };

  const assertion = await navigator.credentials.get({ publicKey });
  if (!assertion) throw new Error('Passkey verification was cancelled.');

  return {
    credentialId: bufferToBase64Url(assertion.rawId),
    clientDataJSON: bufferToBase64Url(assertion.response.clientDataJSON),
    authenticatorData: bufferToBase64Url(assertion.response.authenticatorData),
    signature: bufferToBase64Url(assertion.response.signature)
  };
};
