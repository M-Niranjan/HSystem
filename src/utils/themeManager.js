import { applyFontSizePreset } from './fontScale.js';

export const ACCENT_THEMES = [
  { id: 'blue', label: 'Blue', hex: '#3b82f6', darkHex: '#1d4ed8' },
  { id: 'green', label: 'Green', hex: '#22c55e', darkHex: '#15803d' },
  { id: 'purple', label: 'Purple', hex: '#a855f7', darkHex: '#7e22ce' },
  { id: 'teal', label: 'Teal', hex: '#14b8a6', darkHex: '#0f766e' },
  { id: 'orange', label: 'Orange', hex: '#f97316', darkHex: '#c2410c' },
  { id: 'rose', label: 'Rose', hex: '#f43f5e', darkHex: '#be123c' }
];

export const DEFAULT_USER_PREFERENCES = {
  appearance: {
    mode: 'dark', // 'light' | 'dark' | 'system'
    accentColor: 'teal', // 'blue' | 'green' | 'purple' | 'teal' | 'orange' | 'rose' | 'custom'
    customHex: '#0d9488',
    fontSize: 'default', // 'small' | 'default' | 'large'
    density: 'comfortable', // 'comfortable' | 'compact'
    sidebarDefault: 'expanded' // 'expanded' | 'collapsed'
  },
  notifications: {
    email: true,
    sms: false,
    inApp: true,
    push: false,
    appointments: true,
    securityAlerts: true,
    departmentAlerts: true,
    sound: true
  },
  regional: {
    language: 'en',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    timeZone: 'Asia/Kolkata'
  },
  privacy: {
    profileVisibility: 'hospital',
    shareUsageTelemetry: false,
    highContrast: false,
    reducedMotion: false,
    keyboardNav: false,
    mandatoryRecordRetention: true,
    mandatoryAuditLogging: true
  },
  roleSettings: {}
};

const hexToRgb = (hex = '#0d9488') => {
  const clean = String(hex).replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 13, g: 148, b: 136 };
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
};

const mixChannel = (c, target, ratio) => Math.max(0, Math.min(255, Math.round(c + (target - c) * ratio)));

const rgbToHex = (r, g, b) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

export const computeContrastRatio = (hex = '#0d9488', bgHex = '#ffffff') => {
  const relLum = ({ r, g, b }) => {
    const chan = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  };
  const l1 = relLum(hexToRgb(hex));
  const l2 = relLum(hexToRgb(bgHex));
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
};

export const resolveThemeMode = (mode = 'dark') => {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  }
  return mode === 'light' ? 'light' : 'dark';
};

export const getUserStorageKey = (user) => {
  const identity = user?.email || user?.id || user?._id || 'guest';
  return `medicare_user_prefs_${String(identity).toLowerCase()}`;
};

export const loadUserPreferences = (user) => {
  try {
    const key = getUserStorageKey(user);
    const raw = localStorage.getItem(key);
    const serverPrefs = user?.preferences && typeof user.preferences === 'object' ? user.preferences : {};
    const parsedLocal = raw ? JSON.parse(raw) : {};
    return mergePreferences(DEFAULT_USER_PREFERENCES, serverPrefs, parsedLocal);
  } catch {
    return structuredClone(DEFAULT_USER_PREFERENCES);
  }
};

export const mergePreferences = (base, overrideA = {}, overrideB = {}) => ({
  appearance: { ...(base.appearance || {}), ...(overrideA.appearance || {}), ...(overrideB.appearance || {}) },
  notifications: { ...(base.notifications || {}), ...(overrideA.notifications || {}), ...(overrideB.notifications || {}) },
  regional: { ...(base.regional || {}), ...(overrideA.regional || {}), ...(overrideB.regional || {}) },
  privacy: {
    ...(base.privacy || {}),
    ...(overrideA.privacy || {}),
    ...(overrideB.privacy || {}),
    mandatoryRecordRetention: true,
    mandatoryAuditLogging: true
  },
  roleSettings: { ...(base.roleSettings || {}), ...(overrideA.roleSettings || {}), ...(overrideB.roleSettings || {}) }
});

export const saveAndApplyUserPreferences = (user, prefs, setAppTheme) => {
  const merged = mergePreferences(DEFAULT_USER_PREFERENCES, prefs);
  try {
    localStorage.setItem(getUserStorageKey(user), JSON.stringify(merged));
    localStorage.setItem('medicare_pref_mode', merged.appearance.mode);
    localStorage.setItem('medicare_accent_color', merged.appearance.accentColor);
    localStorage.setItem('medicare_active_lang', merged.regional.language || 'en');
  } catch {
    // Ignore storage quota restrictions
  }
  applyUserPreferencesToDocument(merged, setAppTheme);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medicare-preferences-changed', { detail: merged }));
  }
  return merged;
};

export const applyUserPreferencesToDocument = (prefs = DEFAULT_USER_PREFERENCES, setAppTheme) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const appearance = prefs.appearance || DEFAULT_USER_PREFERENCES.appearance;
  const privacy = prefs.privacy || DEFAULT_USER_PREFERENCES.privacy;
  const regional = prefs.regional || DEFAULT_USER_PREFERENCES.regional;

  // 1. Light / Dark / System mode
  const resolvedMode = resolveThemeMode(appearance.mode);
  if (typeof setAppTheme === 'function') {
    setAppTheme(resolvedMode);
  }
  root.setAttribute('data-theme', resolvedMode);
  root.setAttribute('data-theme-pref', appearance.mode || 'dark');

  // 2. Accent color
  const accentId = appearance.accentColor || 'teal';
  root.setAttribute('data-accent', accentId);
  if (accentId === 'custom' && appearance.customHex) {
    const { r, g, b } = hexToRgb(appearance.customHex);
    const light400 = rgbToHex(mixChannel(r, 255, 0.25), mixChannel(g, 255, 0.25), mixChannel(b, 255, 0.25));
    const dark600 = rgbToHex(mixChannel(r, 0, 0.14), mixChannel(g, 0, 0.14), mixChannel(b, 0, 0.14));
    const dark700 = rgbToHex(mixChannel(r, 0, 0.3), mixChannel(g, 0, 0.3), mixChannel(b, 0, 0.3));
    root.style.setProperty('--accent-400', light400);
    root.style.setProperty('--accent-500', appearance.customHex);
    root.style.setProperty('--accent-600', dark600);
    root.style.setProperty('--accent-700', dark700);
    root.style.setProperty('--accent-glow', `rgba(${r}, ${g}, ${b}, 0.36)`);
    root.style.setProperty('--accent-glow-strong', `rgba(${r}, ${g}, ${b}, 0.56)`);
    root.style.setProperty('--accent-tint', `rgba(${r}, ${g}, ${b}, 0.16)`);
    root.style.setProperty('--color-emerald-400', light400);
    root.style.setProperty('--color-emerald-500', appearance.customHex);
    root.style.setProperty('--color-emerald-600', dark600);
    root.style.setProperty('--color-emerald-700', dark700);
    root.style.setProperty('--color-teal-500', appearance.customHex);
    root.style.setProperty('--color-teal-600', dark600);
    root.style.setProperty('--color-teal-700', dark700);
  } else {
    root.style.removeProperty('--accent-400');
    root.style.removeProperty('--accent-500');
    root.style.removeProperty('--accent-600');
    root.style.removeProperty('--accent-700');
    root.style.removeProperty('--accent-glow');
    root.style.removeProperty('--accent-glow-strong');
    root.style.removeProperty('--accent-tint');
    root.style.removeProperty('--color-emerald-400');
    root.style.removeProperty('--color-emerald-500');
    root.style.removeProperty('--color-emerald-600');
    root.style.removeProperty('--color-emerald-700');
    root.style.removeProperty('--color-teal-500');
    root.style.removeProperty('--color-teal-600');
    root.style.removeProperty('--color-teal-700');
  }

  // 3. Typography scale
  if (appearance.fontSize) {
    applyFontSizePreset(appearance.fontSize);
  }

  // 4. Layout density, high contrast, reduced motion, keyboard accessibility, language
  root.setAttribute('data-density', appearance.density || 'comfortable');
  root.setAttribute('data-contrast', privacy.highContrast ? 'high' : 'normal');
  root.setAttribute('data-motion', privacy.reducedMotion ? 'reduced' : 'full');
  root.setAttribute('data-kbd', privacy.keyboardNav ? 'enhanced' : 'normal');
  root.setAttribute('lang', regional.language || 'en');
};

export const playGentleNotificationChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.32);
    return true;
  } catch {
    return false;
  }
};
