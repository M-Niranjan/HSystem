import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Settings,
  X,
  Sun,
  Moon,
  Fingerprint,
  Building2,
  Bell,
  ShieldCheck,
  Trash2,
  PhoneCall,
  Palette,
  Check,
  Type
} from 'lucide-react';
import {
  FONT_SIZE_PRESETS,
  getSavedFontSizePreset,
  applyFontSizePreset
} from '../utils/fontScale';
import { setView, setPatientDashboardTab, triggerToast } from '../store/slices/medicareSlice';
import {
  isBiometricsEnabled,
  isWebAuthnSupported,
  registerBiometricCredential,
  disableBiometrics
} from '../utils/biometrics';
import { addNotification, requestNotificationPermission } from '../utils/notifications';

const ACCENT_PALETTES = [
  {
    id: 'emerald',
    label: 'Emerald',
    hex: '#10b981',
    gradient: 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',
    glow: '0 8px 20px -4px rgba(16, 185, 129, 0.45)'
  },
  {
    id: 'cyan',
    label: 'Cyan',
    hex: '#06b6d4',
    gradient: 'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)',
    glow: '0 8px 20px -4px rgba(6, 182, 212, 0.45)'
  },
  {
    id: 'blue',
    label: 'Blue',
    hex: '#3b82f6',
    gradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
    glow: '0 8px 20px -4px rgba(59, 130, 246, 0.45)'
  },
  {
    id: 'indigo',
    label: 'Indigo',
    hex: '#6366f1',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)',
    glow: '0 8px 20px -4px rgba(99, 102, 241, 0.45)'
  },
  {
    id: 'violet',
    label: 'Royal Amethyst',
    hex: '#a855f7',
    gradient: 'linear-gradient(135deg, #c084fc 0%, #7e22ce 100%)',
    glow: '0 8px 20px -4px rgba(168, 85, 247, 0.45)'
  },
  {
    id: 'rose',
    label: 'Crimson Rose',
    hex: '#f43f5e',
    gradient: 'linear-gradient(135deg, #f43f5e 0%, #dc2626 100%)',
    glow: '0 8px 20px -4px rgba(244, 63, 94, 0.45)'
  },
  {
    id: 'coral',
    label: 'Sunset Coral',
    hex: '#f97316',
    gradient: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
    glow: '0 8px 20px -4px rgba(249, 115, 22, 0.45)'
  },
  {
    id: 'amber',
    label: 'Champagne Gold',
    hex: '#f59e0b',
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #b45309 100%)',
    glow: '0 8px 20px -4px rgba(245, 158, 11, 0.45)'
  },
  {
    id: 'titanium',
    label: 'Apple Titanium',
    hex: '#64748b',
    gradient: 'linear-gradient(135deg, #cbd5e1 0%, #334155 100%)',
    glow: '0 8px 20px -4px rgba(100, 116, 139, 0.45)'
  }
];

export default function HospitalSettingsModal({
  isOpen,
  onClose,
  theme,
  setTheme,
  onOpenBranchSelector,
  isBiometricSupported: externalBiometricSupported,
  isBiometricEnabled: externalBiometricEnabled,
  onToggleBiometrics: externalToggleBiometrics
}) {
  const dispatch = useDispatch();
  const { user, isAuthenticated, role } = useSelector((state) => state.auth);
  const { selectedHospital } = useSelector((state) => state.medicare || {});

  const isDark = theme === 'dark' || theme === 'black';
  const normRole = (role || '').toLowerCase();

  // Internal fallback states so modal works consistently from Navbar, Dock, or Footer
  const detectedBiometricSupport =
    externalBiometricSupported !== undefined
      ? externalBiometricSupported
      : isWebAuthnSupported();

  const [localBiometric, setLocalBiometric] = useState(() => isBiometricsEnabled());

  useEffect(() => {
    const syncBiometric = () => setLocalBiometric(isBiometricsEnabled());
    window.addEventListener('medicare-biometrics-updated', syncBiometric);
    return () => window.removeEventListener('medicare-biometrics-updated', syncBiometric);
  }, []);

  const biometricActive =
    externalBiometricEnabled !== undefined ? externalBiometricEnabled : localBiometric;

  const [clinicalAlerts, setClinicalAlerts] = useState(() => {
    try {
      const saved = localStorage.getItem('medicare_clinical_alerts');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [strictConsent, setStrictConsent] = useState(() => {
    try {
      const saved = localStorage.getItem('medicare_consent_strict');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [accentId, setAccentId] = useState(() => {
    try {
      return localStorage.getItem('medicare_accent_color') || 'emerald';
    } catch {
      return 'emerald';
    }
  });

  const [fontSizeId, setFontSizeId] = useState(() => getSavedFontSizePreset());

  const activePalette = ACCENT_PALETTES.find((p) => p.id === accentId) || ACCENT_PALETTES[0];

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-accent', accentId);
    } catch {
      // Ignored
    }
  }, [accentId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleBiometricClick = async (e) => {
    if (externalToggleBiometrics) {
      externalToggleBiometrics(e);
      return;
    }
    if (!detectedBiometricSupport) {
      dispatch(triggerToast('Biometric authentication is unsupported on this device.', 'warning'));
      return;
    }
    if (localBiometric) {
      disableBiometrics();
      setLocalBiometric(false);
      dispatch(triggerToast('App Lock / Fingerprint disabled.', 'info'));
      return;
    }
    const res = await registerBiometricCredential(user);
    if (res.ok) {
      setLocalBiometric(true);
      dispatch(triggerToast(res.message, 'success'));
      addNotification({
        title: 'Fingerprint Security Enabled',
        message: res.message,
        type: 'success',
        channel: 'Security'
      });
    } else {
      dispatch(triggerToast(res.message, 'warning'));
    }
  };

  const handleToggleClinicalAlerts = async () => {
    const next = !clinicalAlerts;
    setClinicalAlerts(next);
    try {
      localStorage.setItem('medicare_clinical_alerts', next ? 'true' : 'false');
    } catch {
      // Ignored
    }
    if (next) {
      await requestNotificationPermission();
      addNotification({
        title: 'Clinical Notifications Active',
        message: 'OPD queue turn alerts and diagnostic lab updates are now enabled.',
        type: 'info',
        channel: 'Clinical'
      });
    }
    dispatch(
      triggerToast(
        next ? 'OPD Queue & Lab Report alerts enabled.' : 'Clinical notifications muted.',
        'info'
      )
    );
  };

  const handleToggleStrictConsent = () => {
    const next = !strictConsent;
    setStrictConsent(next);
    try {
      localStorage.setItem('medicare_consent_strict', next ? 'true' : 'false');
    } catch {
      // Ignored
    }
    dispatch(
      triggerToast(
        next
          ? 'Zero-Trust EHR consent lock enabled for external hospitals.'
          : 'Standard record sharing mode active.',
        'info'
      )
    );
  };

  const handleSelectAccent = (id) => {
    setAccentId(id);
    try {
      document.documentElement.setAttribute('data-accent', id);
      localStorage.setItem('medicare_accent_color', id);
    } catch {
      // Ignored
    }
    const label = ACCENT_PALETTES.find((p) => p.id === id)?.label || id;
    dispatch(triggerToast(`Theme color switched to ${label} across MediCare+.`, 'success'));
  };

  const handleSelectFontSize = (presetId) => {
    const applied = applyFontSizePreset(presetId);
    setFontSizeId(applied.id);
    dispatch(triggerToast(`Display font size set to ${applied.label} (${applied.subtitle}).`, 'success'));
  };

  const handleManageConsents = () => {
    onClose();
    if (isAuthenticated && normRole === 'patient') {
      dispatch(setPatientDashboardTab('consents'));
      dispatch(setView('patient-dashboard'));
    } else {
      dispatch(setView('login'));
      dispatch(triggerToast('Sign in as a Patient to manage hospital EHR consents.', 'info'));
    }
  };

  const handleResetCache = () => {
    disableBiometrics();
    try {
      localStorage.removeItem('medicare_clinical_alerts');
      localStorage.removeItem('medicare_consent_strict');
      localStorage.removeItem('medicare_accent_color');
      document.documentElement.setAttribute('data-accent', 'emerald');
    } catch {
      // Ignored
    }
    setLocalBiometric(false);
    setClinicalAlerts(true);
    setStrictConsent(true);
    setAccentId('emerald');
    applyFontSizePreset('default');
    setFontSizeId('default');
    dispatch(triggerToast('Hospital preference cache reset to defaults.', 'success'));
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[11000] flex items-center justify-center bg-black/45 dark:bg-slate-950/75 backdrop-blur-xl p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Hospital Preferences and Security Settings"
    >
      <div
        className="w-full max-w-lg rounded-[28px] bg-white/95 dark:bg-[#0c101d]/95 backdrop-blur-2xl text-[#172033] dark:text-white shadow-2xl border border-[#E2E8F0] dark:border-white/15 overflow-hidden max-h-[90vh] flex flex-col my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-4 sm:px-6 py-4 shrink-0 bg-slate-50/70 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-lg shrink-0"
              style={{ backgroundImage: activePalette.gradient, boxShadow: activePalette.glow }}
            >
              <Settings className="w-5 h-5" />
            </div>
            <div className="min-w-0 text-left">
              <h3 className="font-bold font-heading tracking-tight text-[#172033] dark:text-white text-base leading-tight truncate">
                Hospital Preferences &amp; Security
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0 ml-2"
            aria-label="Close settings"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Scrollable Settings Body */}
        <div
          className="p-4 sm:p-5 overflow-y-auto hide-scrollbar space-y-3 text-sm"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* 1. Active Hospital Campus (Green) */}
          <div className="p-3.5 rounded-2xl border border-green-200/80 dark:border-green-500/20 bg-green-50/50 dark:bg-green-500/[0.06] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-400 to-green-600 text-white flex items-center justify-center shadow-md shadow-green-500/20 shrink-0">
                <Building2 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0 text-left">
                <p className="font-bold text-[#172033] dark:text-white leading-snug">
                  {selectedHospital?.name || 'MediCare+ Central Hospital'}
                </p>
              </div>
            </div>
            {onOpenBranchSelector && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBranchSelector();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-bold transition cursor-pointer shrink-0 shadow-xs"
              >
                Change
              </button>
            )}
          </div>

          {/* 2. Theme Mode & Interface Accent Color (Amber / Multi-Color Swatches) */}
          <div className="p-3.5 rounded-2xl border border-amber-200/80 dark:border-amber-500/20 bg-amber-50/40 dark:bg-amber-500/[0.05] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
                  {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
                </div>
                <p className="font-bold text-[#172033] dark:text-white truncate">Theme Mode</p>
              </div>
              <button
                type="button"
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                className="px-3.5 py-1.5 rounded-xl border border-amber-300/80 dark:border-white/15 bg-white dark:bg-slate-800 text-[#172033] dark:text-slate-100 text-xs font-bold hover:bg-amber-50 dark:hover:bg-slate-700 transition cursor-pointer shrink-0 shadow-xs"
              >
                {isDark ? 'Switch to Light' : 'Switch to Dark'}
              </button>
            </div>

            {/* Accent Color Swatches */}
            <div className="pt-3 border-t border-amber-200/60 dark:border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-[#172033] dark:text-white">
                  <Palette className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Console Accent Color</span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/80 dark:bg-white/[0.08] border border-amber-200/70 dark:border-white/15 text-[#172033] dark:text-slate-100 shadow-2xs shrink-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundImage: activePalette.gradient }}
                  />
                  <span>{activePalette.label}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                {ACCENT_PALETTES.map((palette) => {
                  const selected = palette.id === accentId;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => handleSelectAccent(palette.id)}
                      title={`${palette.label} Theme`}
                      aria-label={`Select ${palette.label} theme color`}
                      style={{
                        backgroundImage: palette.gradient,
                        boxShadow: selected
                          ? `0 0 0 2px ${isDark ? '#0c101d' : '#ffffff'}, 0 0 0 4px ${palette.hex}, ${palette.glow}`
                          : palette.glow
                      }}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer border border-white/30 ${
                        selected ? 'scale-110' : 'opacity-85 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-white drop-shadow stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2b. Display Font Size (Teal / Neutral Adaptive Scaling) */}
          <div className="p-3.5 rounded-2xl border border-teal-200/80 dark:border-teal-500/20 bg-teal-50/40 dark:bg-teal-500/[0.05] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white flex items-center justify-center shadow-md shadow-teal-500/20 shrink-0">
                  <Type className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 text-left">
                  <p className="font-bold text-[#172033] dark:text-white leading-tight truncate">
                    Display Font Size
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Adjust text &amp; layout comfort across screens
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/85 dark:bg-white/[0.08] border border-teal-200/80 dark:border-white/15 text-[#172033] dark:text-slate-100 shrink-0">
                {(FONT_SIZE_PRESETS.find((p) => p.id === fontSizeId) || FONT_SIZE_PRESETS[1]).label}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              {FONT_SIZE_PRESETS.map((preset) => {
                const selected = preset.id === fontSizeId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectFontSize(preset.id)}
                    style={
                      selected
                        ? {
                            backgroundImage: activePalette.gradient,
                            boxShadow: activePalette.glow
                          }
                        : undefined
                    }
                    className={`py-2 px-1.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      selected
                        ? 'text-white border-transparent'
                        : 'bg-white/85 dark:bg-white/[0.05] border-slate-200/80 dark:border-white/10 text-[#172033] dark:text-slate-200 hover:border-teal-400/60'
                    }`}
                  >
                    <span
                      style={{ fontSize: `${preset.previewPx}px` }}
                      className="font-extrabold leading-none"
                    >
                      Aa
                    </span>
                    <span className="text-[10px] font-bold leading-tight mt-0.5">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. App Lock / Fingerprint (Sky) */}
          <div className="p-3.5 rounded-2xl border border-sky-200/80 dark:border-sky-500/20 bg-sky-50/40 dark:bg-sky-500/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-sky-600 text-white flex items-center justify-center shadow-md shadow-sky-500/20 shrink-0">
                <Fingerprint className="w-4.5 h-4.5" />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <p className="font-bold text-[#172033] dark:text-white truncate">App Lock / Fingerprint</p>
                <span
                  className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full border shrink-0 ${
                    biometricActive
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30'
                      : 'bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/10'
                  }`}
                >
                  {biometricActive ? 'ON' : 'OFF'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleBiometricClick}
              style={{ backgroundColor: biometricActive ? activePalette.hex : undefined }}
              className={`relative inline-flex h-5.5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                biometricActive ? '' : 'bg-slate-300 dark:bg-slate-700'
              }`}
              aria-label="Toggle App Lock / Fingerprint"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                  biometricActive ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* 4. OPD Queue & Lab Report Alerts (Blue) */}
          <div className="p-3.5 rounded-2xl border border-blue-200/80 dark:border-blue-500/20 bg-blue-50/40 dark:bg-blue-500/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                <Bell className="w-4.5 h-4.5" />
              </div>
              <p className="font-bold text-[#172033] dark:text-white truncate">OPD Queue &amp; Lab Alerts</p>
            </div>
            <button
              type="button"
              onClick={handleToggleClinicalAlerts}
              className={`relative inline-flex h-5.5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                clinicalAlerts ? 'bg-blue-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
              aria-label="Toggle OPD Queue and Lab Alerts"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                  clinicalAlerts ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* 5. EHR Privacy & ABDM Consent Guard (Violet) */}
          <div className="p-3.5 rounded-2xl border border-violet-200/80 dark:border-violet-500/20 bg-violet-50/40 dark:bg-violet-500/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-400 to-purple-600 text-white flex items-center justify-center shadow-md shadow-violet-500/20 shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <p className="font-bold text-[#172033] dark:text-white truncate">EHR Consent Guard</p>
                <button
                  type="button"
                  onClick={handleManageConsents}
                  className="text-xs font-bold text-violet-600 dark:text-violet-300 hover:underline cursor-pointer shrink-0"
                >
                  Manage &rarr;
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleStrictConsent}
              className={`relative inline-flex h-5.5 w-10 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                strictConsent ? 'bg-violet-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
              aria-label="Toggle EHR Consent Guard"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                  strictConsent ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* 6. Emergency Quick-Dial & Local Storage Cache (Rose) */}
          <div className="p-3.5 rounded-2xl border border-rose-200/80 dark:border-rose-500/20 bg-rose-50/40 dark:bg-rose-500/[0.05] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-400 to-red-600 text-white flex items-center justify-center shadow-md shadow-rose-500/20 shrink-0">
                <Trash2 className="w-4.5 h-4.5" />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <p className="font-bold text-[#172033] dark:text-white truncate">Data Cache &amp; Triage</p>
                <a
                  href="tel:108"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-black uppercase hover:bg-rose-500/25 transition shrink-0"
                >
                  <PhoneCall className="w-3 h-3" />
                  108
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetCache}
              className="px-3.5 py-1.5 rounded-xl border border-rose-300 dark:border-rose-500/30 bg-white dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-500/20 transition cursor-pointer shrink-0 shadow-xs"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:px-5 bg-slate-50/80 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/10 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            style={{ backgroundImage: activePalette.gradient, boxShadow: activePalette.glow }}
            className="px-5 py-2 rounded-xl text-white font-bold text-xs transition hover:opacity-95 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
