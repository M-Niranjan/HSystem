import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import {
  User,
  ShieldCheck,
  Palette,
  Bell,
  Globe,
  Eye,
  HelpCircle,
  Sliders,
  Camera,
  Check,
  KeyRound,
  Fingerprint,
  Smartphone,
  Laptop,
  LogOut,
  Trash2,
  RotateCcw,
  Volume2,
  Sun,
  Moon,
  Monitor,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FileText,
  Lock,
  Send
} from 'lucide-react';
import { getApiUrl } from '../utils/api';
import { updateAuthUser, logout } from '../store/slices/authSlice';
import { triggerToast } from '../store/slices/medicareSlice';
import {
  ACCENT_THEMES,
  DEFAULT_USER_PREFERENCES,
  computeContrastRatio,
  loadUserPreferences,
  playGentleNotificationChime,
  saveAndApplyUserPreferences
} from '../utils/themeManager';
import { FONT_SIZE_PRESETS } from '../utils/fontScale';
import {
  DATE_FORMATS,
  SUPPORTED_LANGUAGES,
  TIME_FORMATS,
  TIME_ZONES,
  formatRegionalDateTime,
  translate
} from '../utils/i18n';
import {
  checkPlatformBiometricAvailability,
  createPasskeyInBrowser,
  isWebAuthnSupported
} from '../utils/webauthn';

const API_URL = getApiUrl();
const APP_VERSION = '2.4.0-enterprise';

const SECTIONS = [
  { id: 'profile', labelKey: 'myProfile', icon: User },
  { id: 'security', labelKey: 'accountSecurity', icon: ShieldCheck },
  { id: 'appearance', labelKey: 'appearanceTheme', icon: Palette },
  { id: 'notifications', labelKey: 'notifications', icon: Bell },
  { id: 'regional', labelKey: 'languageRegional', icon: Globe },
  { id: 'privacy', labelKey: 'privacyAccessibility', icon: Eye },
  { id: 'support', labelKey: 'helpSupport', icon: HelpCircle },
  { id: 'role', labelKey: 'roleSettings', icon: Sliders }
];

const evaluatePasswordStrength = (pwd = '') => {
  if (!pwd) return { score: 0, label: 'Enter password', color: 'bg-slate-300', checks: {} };
  const checks = {
    length: pwd.length >= 8,
    upper: /[A-Z]/.test(pwd),
    lower: /[a-z]/.test(pwd),
    digit: /\d/.test(pwd),
    symbol: /[^A-Za-z0-9]/.test(pwd)
  };
  const score = Object.values(checks).filter(Boolean).length;
  const meta =
    score <= 1
      ? { label: 'Very Weak', color: 'bg-rose-500' }
      : score === 2
      ? { label: 'Weak', color: 'bg-orange-500' }
      : score === 3
      ? { label: 'Fair', color: 'bg-amber-500' }
      : score === 4
      ? { label: 'Strong', color: 'bg-emerald-500' }
      : { label: 'Excellent', color: 'bg-teal-500' };
  return { score, ...meta, checks };
};

const compressImageFile = (file, maxSize = 256) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read photo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          resolve(reader.result);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export default function UnifiedSettingsPanel({
  role: propRole,
  user: propUser,
  theme,
  setTheme,
  initialSection = 'profile',
  hospitalName = 'MediCare+ Central Hospital',
  hospitalCode = 'MED-001',
  extraRoleContent = null
}) {
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth || {});
  const user = propUser || authState.user || {};
  const token = authState.token;
  const rawRole = propRole || authState.role || user?.role || 'patient';
  const normRole = String(rawRole).toUpperCase();

  const [activeSection, setActiveSection] = useState(() => {
    try {
      const queued = sessionStorage.getItem('medicare_next_settings_section');
      if (queued) {
        sessionStorage.removeItem('medicare_next_settings_section');
        return queued;
      }
    } catch {
      // Ignore storage error
    }
    return initialSection || 'profile';
  });
  const [prefs, setPrefs] = useState(() => loadUserPreferences(user));
  const lang = prefs?.regional?.language || 'en';
  const t = useCallback((k) => translate(k, lang), [lang]);

  useEffect(() => {
    if (initialSection) setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    const onSectionSwitch = (e) => {
      if (e?.detail) {
        setActiveSection(e.detail);
        try {
          sessionStorage.removeItem('medicare_next_settings_section');
        } catch {
          // Ignore
        }
      }
    };
    window.addEventListener('medicare-settings-section', onSectionSwitch);
    return () => window.removeEventListener('medicare-settings-section', onSectionSwitch);
  }, []);

  // Profile fields (A)
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    avatarUrl: user?.avatarUrl || user?.profilePhoto || '',
    fullName: user?.fullName || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    gender: user?.gender || 'Other',
    dateOfBirth: user?.dateOfBirth || '',
    bloodGroup: user?.bloodGroup || '',
    address: user?.address || '',
    emergencyName: user?.emergencyContact?.name || '',
    emergencyPhone: user?.emergencyContact?.phone || '',
    department: user?.department || '',
    specialization: user?.specialization || '',
    licenseNumber: user?.licenseNumber || '',
    experienceYears: user?.experienceYears || 0
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const fileRef = useRef(null);

  // Security states (B)
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.twoFactorEnabled));
  const [tfaSetupData, setTfaSetupData] = useState(null);
  const [tfaCode, setTfaCode] = useState('');
  const [tfaDisablePassword, setTfaDisablePassword] = useState('');
  const [passkeys, setPasskeys] = useState([]);
  const [webAuthnReady, setWebAuthnReady] = useState(false);
  const [platformBiometricOk, setPlatformBiometricOk] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [activeSessions, setActiveSessions] = useState([]);
  const [trustedDevices, setTrustedDevices] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);

  // Help & Support states (G)
  const [openFaq, setOpenFaq] = useState(0);
  const [problemSubject, setProblemSubject] = useState('');
  const [problemBody, setProblemBody] = useState('');
  const [submittingIssue, setSubmittingIssue] = useState(false);
  const [legalDoc, setLegalDoc] = useState(null); // 'terms' | 'privacy' | null

  const [savingPrefs, setSavingPrefs] = useState(false);

  const authHeaders = useCallback(
    () => (token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    [token]
  );

  // Sync user settings & security logs from backend
  const hydrateFromBackend = useCallback(async () => {
    setWebAuthnReady(isWebAuthnSupported());
    const bio = await checkPlatformBiometricAvailability();
    setPlatformBiometricOk(bio);

    if (!token) return;
    try {
      const { data } = await axios.get(`${API_URL}/settings/me`, authHeaders());
      if (data?.profile) {
        setProfileForm((prev) => ({
          ...prev,
          avatarUrl: data.profile.avatarUrl || prev.avatarUrl,
          fullName: data.profile.fullName || prev.fullName,
          email: data.profile.email || prev.email,
          phoneNumber: data.profile.phoneNumber || '',
          gender: data.profile.gender || 'Other',
          dateOfBirth: data.profile.dateOfBirth || '',
          bloodGroup: data.profile.bloodGroup || '',
          address: data.profile.address || '',
          emergencyName: data.profile.emergencyContact?.name || '',
          emergencyPhone: data.profile.emergencyContact?.phone || '',
          department: data.profile.department || '',
          specialization: data.profile.specialization || '',
          licenseNumber: data.profile.licenseNumber || '',
          experienceYears: data.profile.experienceYears || 0
        }));
      }
      if (data?.preferences) {
        const merged = saveAndApplyUserPreferences(user, { ...prefs, ...data.preferences }, setTheme);
        setPrefs(merged);
      }
      if (data?.security) {
        setTwoFactorEnabled(Boolean(data.security.twoFactorEnabled));
        setPasskeys(data.security.passkeys || []);
        setActiveSessions(data.security.activeSessions || []);
        setTrustedDevices(data.security.trustedDevices || []);
        setLoginHistory(data.security.loginHistory || []);
      }
    } catch {
      // Fallback to local state when backend is offline
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    hydrateFromBackend();
  }, [hydrateFromBackend]);

  const persistPreferences = async (nextPrefs, notifyMsg = t('savedSuccessfully')) => {
    const applied = saveAndApplyUserPreferences(user, nextPrefs, setTheme);
    setPrefs(applied);
    dispatch(updateAuthUser({ preferences: applied }));

    if (token) {
      setSavingPrefs(true);
      try {
        await axios.put(`${API_URL}/settings/preferences`, applied, authHeaders());
      } catch {
        // Local per-user persistence already applied cleanly
      } finally {
        setSavingPrefs(false);
      }
    }
    if (notifyMsg) dispatch(triggerToast(notifyMsg, 'success'));
  };

  const updateAppearance = (patch, msg = '') => {
    const next = {
      ...prefs,
      appearance: { ...prefs.appearance, ...patch }
    };
    persistPreferences(next, msg);
  };

  const updateNotifications = (patch) => {
    const next = {
      ...prefs,
      notifications: { ...prefs.notifications, ...patch }
    };
    persistPreferences(next, t('savedSuccessfully'));
  };

  const updateRegional = (patch) => {
    const next = {
      ...prefs,
      regional: { ...prefs.regional, ...patch }
    };
    persistPreferences(next, t('savedSuccessfully'));
  };

  const updatePrivacy = (patch) => {
    const next = {
      ...prefs,
      privacy: {
        ...prefs.privacy,
        ...patch,
        mandatoryRecordRetention: true,
        mandatoryAuditLogging: true
      }
    };
    persistPreferences(next, t('savedSuccessfully'));
  };

  const updateRoleSettings = (patch) => {
    const next = {
      ...prefs,
      roleSettings: { ...prefs.roleSettings, ...patch }
    };
    persistPreferences(next, t('savedSuccessfully'));
  };

  // A. Save Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.fullName.trim()) {
      dispatch(triggerToast('Full name is required.', 'error'));
      return;
    }
    setSavingProfile(true);
    try {
      const payload = {
        fullName: profileForm.fullName.trim(),
        phoneNumber: profileForm.phoneNumber.trim(),
        gender: profileForm.gender,
        avatarUrl: profileForm.avatarUrl,
        dateOfBirth: profileForm.dateOfBirth,
        bloodGroup: profileForm.bloodGroup,
        address: profileForm.address,
        emergencyContact: {
          name: profileForm.emergencyName,
          phone: profileForm.emergencyPhone
        },
        department: profileForm.department,
        specialization: profileForm.specialization,
        licenseNumber: profileForm.licenseNumber,
        experienceYears: Number(profileForm.experienceYears) || 0
      };
      if (token) {
        await axios.put(`${API_URL}/settings/profile`, payload, authHeaders());
      }
      dispatch(
        updateAuthUser({
          fullName: payload.fullName,
          phoneNumber: payload.phoneNumber,
          gender: payload.gender,
          avatarUrl: payload.avatarUrl,
          profilePhoto: payload.avatarUrl,
          department: payload.department,
          specialization: payload.specialization,
          licenseNumber: payload.licenseNumber,
          experienceYears: payload.experienceYears,
          dateOfBirth: payload.dateOfBirth,
          bloodGroup: payload.bloodGroup,
          address: payload.address,
          emergencyContact: payload.emergencyContact
        })
      );
      setIsEditingProfile(false);
      dispatch(triggerToast('Profile details saved securely.', 'success'));
    } catch (err) {
      dispatch(triggerToast(err?.response?.data?.message || 'Failed to save profile.', 'error'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setProfileForm((p) => ({ ...p, avatarUrl: compressed }));
      setIsEditingProfile(true);
    } catch {
      dispatch(triggerToast('Unable to process selected image.', 'error'));
    }
  };

  // B. Password Change
  const strength = evaluatePasswordStrength(pwdForm.newPassword);
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!pwdForm.currentPassword || !pwdForm.newPassword) return;
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      dispatch(triggerToast('New password and confirmation do not match.', 'error'));
      return;
    }
    if (strength.score < 3) {
      dispatch(triggerToast('Please choose a stronger password (at least 8 chars with letters & digits).', 'error'));
      return;
    }
    setPwdSaving(true);
    try {
      const { data } = await axios.post(
        `${API_URL}/auth/change-password`,
        {
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword
        },
        authHeaders()
      );
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      dispatch(triggerToast(data?.message || 'Password updated cleanly.', 'success'));
      hydrateFromBackend();
    } catch (err) {
      dispatch(triggerToast(err?.response?.data?.message || 'Password update failed.', 'error'));
    } finally {
      setPwdSaving(false);
    }
  };

  // B. 2FA
  const handleStart2FA = async () => {
    try {
      const { data } = await axios.post(`${API_URL}/auth/2fa/setup`, {}, authHeaders());
      setTfaSetupData(data);
    } catch (err) {
      dispatch(triggerToast(err?.response?.data?.message || 'Unable to start 2FA setup.', 'error'));
    }
  };

  const handleConfirm2FA = async (enable) => {
    try {
      const { data } = await axios.post(
        `${API_URL}/auth/2fa/verify`,
        { enable, code: tfaCode, password: tfaDisablePassword },
        authHeaders()
      );
      setTwoFactorEnabled(Boolean(data.twoFactorEnabled));
      setTfaSetupData(null);
      setTfaCode('');
      setTfaDisablePassword('');
      dispatch(updateAuthUser({ twoFactorEnabled: Boolean(data.twoFactorEnabled) }));
      dispatch(triggerToast(data.message, 'success'));
    } catch (err) {
      dispatch(triggerToast(err?.response?.data?.message || '2FA verification failed.', 'error'));
    }
  };

  // B. WebAuthn Passkey Registration
  const handleRegisterPasskey = async () => {
    if (!webAuthnReady) {
      dispatch(triggerToast('Passkey / WebAuthn is unavailable in this browser context.', 'error'));
      return;
    }
    setPasskeyBusy(true);
    try {
      const { data: options } = await axios.post(`${API_URL}/auth/webauthn/register-options`, {}, authHeaders());
      const cred = await createPasskeyInBrowser(options);
      const { data: verified } = await axios.post(
        `${API_URL}/auth/webauthn/register-verify`,
        {
          ...cred,
          deviceName: platformBiometricOk ? 'Platform Biometric Passkey (Fingerprint / Face)' : 'Security Passkey'
        },
        authHeaders()
      );
      setPasskeys(verified.passkeys || []);
      dispatch(triggerToast('Passkey registered securely via WebAuthn.', 'success'));
    } catch (err) {
      dispatch(
        triggerToast(
          err?.response?.data?.message || err?.message || 'Passkey registration cancelled or unavailable.',
          'error'
        )
      );
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleDeletePasskey = async (credId) => {
    try {
      const { data } = await axios.delete(
        `${API_URL}/auth/webauthn/passkeys/${encodeURIComponent(credId)}`,
        authHeaders()
      );
      setPasskeys(data.passkeys || []);
      dispatch(triggerToast('Passkey removed.', 'info'));
    } catch (err) {
      dispatch(triggerToast(err?.response?.data?.message || 'Failed to delete passkey.', 'error'));
    }
  };

  // B. Sessions & Trusted Devices
  const handleLogoutAllDevices = async () => {
    try {
      await axios.post(`${API_URL}/auth/logout-all`, {}, authHeaders());
      dispatch(triggerToast('Signed out from all devices. Please sign in again.', 'info'));
      dispatch(logout());
    } catch (err) {
      dispatch(triggerToast(err?.response?.data?.message || 'Failed to revoke sessions.', 'error'));
    }
  };

  const handleTrustCurrentDevice = async () => {
    try {
      const { data } = await axios.post(`${API_URL}/settings/trusted-devices`, {}, authHeaders());
      setTrustedDevices(data.trustedDevices || []);
      dispatch(triggerToast('Current device added to trusted devices.', 'success'));
    } catch {
      dispatch(triggerToast('Could not update trusted devices.', 'error'));
    }
  };

  // D. Push Notification Permission
  const handleTogglePush = async (checked) => {
    if (!checked) {
      updateNotifications({ push: false });
      return;
    }
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      dispatch(triggerToast('Browser Push Notifications are unsupported on this device.', 'error'));
      return;
    }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm === 'granted') {
      updateNotifications({ push: true });
    } else {
      dispatch(triggerToast('Push notification permission was denied in browser settings.', 'error'));
    }
  };

  // G. Report a Problem
  const handleSubmitProblem = async (e) => {
    e.preventDefault();
    if (!problemSubject.trim() || !problemBody.trim()) return;
    setSubmittingIssue(true);
    try {
      if (token && ['HOSPITAL_ADMIN', 'ADMIN'].includes(normRole)) {
        await axios.post(
          `${API_URL}/saas/tickets`,
          { subject: problemSubject.trim(), description: problemBody.trim(), priority: 'Normal' },
          authHeaders()
        );
      } else if (token) {
        await axios.post(
          `${API_URL}/hospital-messages`,
          {
            hospitalId: user?.hospitalId || 'hosp_default_1',
            subject: `[Settings Issue] ${problemSubject.trim()}`,
            message: problemBody.trim(),
            senderName: user?.fullName || 'Workspace User',
            senderEmail: user?.email || ''
          },
          authHeaders()
        );
      }
      setProblemSubject('');
      setProblemBody('');
      dispatch(triggerToast('Support issue submitted successfully.', 'success'));
    } catch {
      dispatch(triggerToast('Support issue logged locally. Reach support@medicareplus.health if urgent.', 'info'));
    } finally {
      setSubmittingIssue(false);
    }
  };

  const isClinicalOrStaff = !['PATIENT', 'PLATFORM_SUPER_ADMIN'].includes(normRole);
  const customContrastWhite = computeContrastRatio(prefs.appearance.customHex || '#0d9488', '#ffffff');
  const customContrastDark = computeContrastRatio(prefs.appearance.customHex || '#0d9488', '#0f172a');

  // Role-specific notification label
  const deptNotifLabel =
    normRole === 'DOCTOR'
      ? 'Lab Critical Results & Patient Consult Alerts'
      : normRole === 'NURSE'
      ? 'ICU Vitals Threshold & Ward Handover Alerts'
      : normRole === 'PHARMACIST'
      ? 'Low Stock, Near-Expiry & Dispensary Alerts'
      : normRole === 'LAB_TECHNICIAN'
      ? 'Urgent STAT Lab Orders & Analyzer Alerts'
      : normRole === 'RADIOLOGIST'
      ? 'Emergency Scan Orders & PACS Reports'
      : normRole === 'ACCOUNTANT'
      ? 'High-Value Claims, Refunds & Settlement Alerts'
      : normRole === 'HR_MANAGER'
      ? 'Leave Approvals, Payroll & Shift Exceptions'
      : normRole === 'INVENTORY_MANAGER'
      ? 'Reorder Threshold & Purchase Order Alerts'
      : normRole === 'PATIENT'
      ? 'Prescription Refill & Test Report Ready Alerts'
      : 'Hospital-Wide Operational & System Alerts';

  return (
    <div className="space-y-6 text-left">
      {/* Header Banner */}
      <div className="rounded-3xl bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
            <Sliders className="w-3 h-3" /> {normRole.replace(/_/g, ' ')} • {hospitalCode}
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
            {t('preferencesHeading')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personal profile, security credentials, theme customization, language, privacy, and role preferences for {hospitalName}.
          </p>
        </div>
        <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
          <p className="font-bold text-slate-700 dark:text-slate-200">
            {formatRegionalDateTime(new Date(), prefs.regional)}
          </p>
          <p>{savingPrefs ? 'Syncing preferences...' : 'All changes persisted per account'}</p>
        </div>
      </div>

      {/* Category Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Settings Sidebar Tabs */}
        <aside className="lg:col-span-3 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-2.5 flex lg:flex-col gap-1 overflow-x-auto hide-scrollbar">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(sec.labelKey)}</span>
              </button>
            );
          })}
        </aside>

        {/* Settings Main Content Area */}
        <div className="lg:col-span-9 space-y-5">
          {/* A. MY PROFILE */}
          {activeSection === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/10 pb-4">
                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-2xl font-black text-emerald-600 dark:text-emerald-300 shrink-0">
                    {profileForm.avatarUrl ? (
                      <img src={profileForm.avatarUrl} alt={profileForm.fullName} className="w-full h-full object-cover" />
                    ) : (
                      (profileForm.fullName || 'U')[0].toUpperCase()
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">{t('myProfile')}</h3>
                    <p className="text-xs text-slate-500">{profileForm.email}</p>
                    <div className="flex gap-2 mt-2">
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" /> Change Photo
                      </button>
                      {profileForm.avatarUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileForm((p) => ({ ...p, avatarUrl: '' }));
                            setIsEditingProfile(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 text-[11px] font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {!isEditingProfile && (
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Full Name</label>
                  <input
                    disabled={!isEditingProfile}
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Email Address</label>
                  <input
                    disabled
                    value={profileForm.email}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 opacity-75 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Mobile Number</label>
                  <input
                    disabled={!isEditingProfile}
                    value={profileForm.phoneNumber}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                    placeholder="+91 98000 00000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Gender</label>
                  <select
                    disabled={!isEditingProfile}
                    value={profileForm.gender}
                    onChange={(e) => setProfileForm((p) => ({ ...p, gender: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    disabled={!isEditingProfile}
                    value={profileForm.dateOfBirth}
                    onChange={(e) => setProfileForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Blood Group</label>
                  <select
                    disabled={!isEditingProfile}
                    value={profileForm.bloodGroup}
                    onChange={(e) => setProfileForm((p) => ({ ...p, bloodGroup: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                  >
                    <option value="">Not specified</option>
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Address</label>
                  <input
                    disabled={!isEditingProfile}
                    value={profileForm.address}
                    onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Street, City, State"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                  />
                </div>
              </div>

              {isClinicalOrStaff && (
                <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Professional Credentials</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">Department</label>
                      <input
                        disabled={!isEditingProfile}
                        value={profileForm.department}
                        onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">Specialization</label>
                      <input
                        disabled={!isEditingProfile}
                        value={profileForm.specialization}
                        onChange={(e) => setProfileForm((p) => ({ ...p, specialization: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">Medical / Staff License #</label>
                      <input
                        disabled={!isEditingProfile}
                        value={profileForm.licenseNumber}
                        onChange={(e) => setProfileForm((p) => ({ ...p, licenseNumber: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">Experience (Years)</label>
                      <input
                        type="number"
                        min={0}
                        max={75}
                        disabled={!isEditingProfile}
                        value={profileForm.experienceYears}
                        onChange={(e) => setProfileForm((p) => ({ ...p, experienceYears: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 disabled:opacity-70"
                      />
                    </div>
                  </div>
                </div>
              )}

              {isEditingProfile && (
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{savingProfile ? 'Saving...' : t('saveChanges')}</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* B. ACCOUNT & SECURITY */}
          {activeSection === 'security' && (
            <div className="space-y-5">
              {/* Change Password */}
              <form
                onSubmit={handlePasswordSubmit}
                className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-white/10 pb-3">
                  <KeyRound className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-sm font-extrabold">{t('changePassword')}</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Current Password *</label>
                    <input
                      type="password"
                      required
                      value={pwdForm.currentPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">New Password *</label>
                    <input
                      type="password"
                      required
                      value={pwdForm.newPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      value={pwdForm.confirmPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                </div>

                {/* Live Password Strength Indicator */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-500">Password Strength</span>
                    <span>{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 h-1.5">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <div
                        key={lvl}
                        className={`rounded-full transition-colors ${
                          strength.score >= lvl ? strength.color : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={pwdSaving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  {pwdSaving ? 'Verifying & Updating...' : 'Update Password'}
                </button>
              </form>

              {/* Two-Factor Authentication */}
              <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-500" /> Two-Factor Authentication (TOTP)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Require a live 6-digit authenticator app code alongside your password during sign-in.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                      twoFactorEnabled
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {twoFactorEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>

                {!twoFactorEnabled && !tfaSetupData && (
                  <button
                    type="button"
                    onClick={handleStart2FA}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Configure Authenticator App
                  </button>
                )}

                {tfaSetupData && (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
                    <p className="font-bold">Step 1: Add this secret key in Google Authenticator / Authy / 1Password:</p>
                    <code className="block p-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs select-all break-all">
                      {tfaSetupData.secret}
                    </code>
                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        value={tfaCode}
                        onChange={(e) => setTfaCode(e.target.value)}
                        placeholder="Enter 6-digit code"
                        maxLength={6}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs w-44"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirm2FA(true)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        Verify & Enable 2FA
                      </button>
                      <button
                        type="button"
                        onClick={() => setTfaSetupData(null)}
                        className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {twoFactorEnabled && (
                  <div className="flex flex-wrap gap-2 items-center pt-1 text-xs">
                    <input
                      type="password"
                      value={tfaDisablePassword}
                      onChange={(e) => setTfaDisablePassword(e.target.value)}
                      placeholder="Confirm password to disable 2FA"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleConfirm2FA(false)}
                      className="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 font-bold cursor-pointer"
                    >
                      Disable 2FA
                    </button>
                  </div>
                )}
              </div>

              {/* WebAuthn Fingerprint / Face Recognition Passkeys */}
              <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold flex items-center gap-2">
                      <Fingerprint className="w-4 h-4 text-emerald-500" /> Fingerprint, Face ID &amp; Passkeys (WebAuthn)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Cryptographic device passkeys for passwordless sign-in and screen unlock. Raw biometric data never leaves your device.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={passkeyBusy || !webAuthnReady}
                    onClick={handleRegisterPasskey}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    {passkeyBusy ? 'Waiting for Device...' : 'Add Passkey / Biometric'}
                  </button>
                </div>

                {(!webAuthnReady || !platformBiometricOk) && (
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {!webAuthnReady
                        ? 'WebAuthn requires HTTPS or localhost on a modern browser. Use Password + 2FA authentication fallback.'
                        : 'No built-in platform fingerprint/Face ID sensor reported on this browser — you can still use hardware security keys or Password + 2FA fallback.'}
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  {passkeys.length === 0 ? (
                    <p className="text-xs text-slate-400">No passkeys registered on this account yet.</p>
                  ) : (
                    passkeys.map((pk) => (
                      <div
                        key={pk.credentialId}
                        className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs"
                      >
                        <div>
                          <p className="font-bold">{pk.deviceName}</p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            ID: {pk.credentialId.slice(0, 18)}... • Added {formatRegionalDateTime(pk.createdAt, prefs.regional)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePasskey(pk.credentialId)}
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Revoke Passkey"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Active Sessions, Trusted Devices & Login History */}
              <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-emerald-500" /> Active Sessions &amp; Trusted Devices
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleTrustCurrentDevice}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                    >
                      Trust Current Device
                    </button>
                    <button
                      type="button"
                      onClick={handleLogoutAllDevices}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Logout From All Devices
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                    <p className="text-[10px] font-black uppercase text-slate-400">Active Sessions ({activeSessions.length})</p>
                    {activeSessions.map((s) => (
                      <div key={s.sessionId} className="flex items-center justify-between py-1 border-b border-slate-200/60 dark:border-white/5 last:border-0">
                        <div>
                          <p className="font-bold">{s.deviceName}</p>
                          <p className="text-[10px] text-slate-400">IP {s.ipAddress} • {formatRegionalDateTime(s.lastActiveAt, prefs.regional)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                    <p className="text-[10px] font-black uppercase text-slate-400">Trusted Devices ({trustedDevices.length})</p>
                    {trustedDevices.length === 0 ? (
                      <p className="text-slate-400">No devices explicitly pinned yet.</p>
                    ) : (
                      trustedDevices.map((d) => (
                        <div key={d.deviceId} className="flex items-center justify-between py-1 border-b border-slate-200/60 dark:border-white/5 last:border-0">
                          <div>
                            <p className="font-bold">{d.deviceName}</p>
                            <p className="text-[10px] text-slate-400">{formatRegionalDateTime(d.addedAt, prefs.regional)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {loginHistory.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-[10px] font-black uppercase text-slate-400">Recent Login &amp; Security History</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
                          <tr><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Device</th><th className="py-2 pr-3">Status</th><th className="py-2">Time</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                          {loginHistory.slice(0, 8).map((ev, idx) => (
                            <tr key={idx}>
                              <td className="py-2 pr-3 font-bold">{ev.method}</td>
                              <td className="py-2 pr-3 text-slate-500">{ev.deviceName}</td>
                              <td className="py-2 pr-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">{ev.status}</span></td>
                              <td className="py-2 text-slate-400">{formatRegionalDateTime(ev.timestamp, prefs.regional)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* C. APPEARANCE & THEME CUSTOMIZATION */}
          {activeSection === 'appearance' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold">{t('appearanceTheme')}</h3>
                  <p className="text-xs text-slate-500">Applies immediately across buttons, sidebars, cards, tables, charts, and inputs.</p>
                </div>
                <button
                  type="button"
                  onClick={() => persistPreferences({ ...prefs, appearance: DEFAULT_USER_PREFERENCES.appearance }, 'Theme reset to MediCare+ default.')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {t('resetDefault')}
                </button>
              </div>

              {/* Color Mode */}
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase text-slate-400">Display Mode</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'light', label: 'Light Mode', icon: Sun },
                    { id: 'dark', label: 'Dark Mode', icon: Moon },
                    { id: 'system', label: 'System Default', icon: Monitor }
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = prefs.appearance.mode === m.id || (!prefs.appearance.mode && m.id === theme);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateAppearance({ mode: m.id }, `${m.label} applied`)}
                        className={`flex items-center justify-center gap-2 py-3 px-3 rounded-2xl border text-xs font-bold cursor-pointer transition ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Named Accent Themes & Custom Color Picker */}
              <div className="space-y-3">
                <p className="text-[10px] font-black uppercase text-slate-400">Dashboard Accent Color</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {ACCENT_THEMES.map((ac) => {
                    const active = prefs.appearance.accentColor === ac.id;
                    return (
                      <button
                        key={ac.id}
                        type="button"
                        onClick={() => updateAppearance({ accentColor: ac.id }, `${ac.label} theme applied`)}
                        className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/12 ring-2 ring-emerald-500/30'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full shrink-0 border border-white/40 shadow" style={{ backgroundColor: ac.hex }} />
                        <span>{ac.label}</span>
                      </button>
                    );
                  })}
                  <label className="p-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold flex items-center gap-2 cursor-pointer">
                    <input
                      type="color"
                      value={prefs.appearance.customHex || '#0d9488'}
                      onChange={(e) => updateAppearance({ accentColor: 'custom', customHex: e.target.value })}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span>Custom</span>
                  </label>
                </div>
                {prefs.appearance.accentColor === 'custom' && (
                  <p className="text-[11px] text-slate-500">
                    WCAG Contrast Check — vs White: <strong>{customContrastWhite}:1</strong> • vs Dark Slate: <strong>{customContrastDark}:1</strong>
                  </p>
                )}
              </div>

              {/* Font Size, Density & Sidebar Behavior */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase text-slate-400">Typography Scale</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FONT_SIZE_PRESETS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateAppearance({ fontSize: opt.id }, `Font size: ${opt.label}`)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          prefs.appearance.fontSize === opt.id
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase text-slate-400">Layout Density</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {['comfortable', 'compact'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateAppearance({ density: d }, `Layout: ${d}`)}
                        className={`py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                          prefs.appearance.density === d
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase text-slate-400">Sidebar Default</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {['expanded', 'collapsed'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => updateAppearance({ sidebarDefault: s }, `Sidebar default: ${s}`)}
                        className={`py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                          prefs.appearance.sidebarDefault === s
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* D. NOTIFICATION PREFERENCES */}
          {activeSection === 'notifications' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold">{t('notifications')}</h3>
                  <p className="text-xs text-slate-500">Tailored delivery channels for your {normRole.replace(/_/g, ' ')} workspace.</p>
                </div>
                <button
                  type="button"
                  onClick={() => playGentleNotificationChime()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-500" /> Test Chime
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {[
                  { key: 'email', label: 'Email Notifications', desc: 'Daily summaries and critical escalations via email' },
                  { key: 'sms', label: 'SMS Alerts', desc: 'Delivered when SMS gateway provider is configured for your hospital' },
                  { key: 'inApp', label: 'In-App Notifications', desc: 'Real-time workspace bell badges & toast alerts' },
                  { key: 'appointments', label: 'Appointment Notifications', desc: 'Bookings, schedule updates, and slot reminders' },
                  { key: 'securityAlerts', label: 'Security & Sign-In Alerts', desc: 'Password edits, passkey changes, and new device logins' },
                  { key: 'departmentAlerts', label: deptNotifLabel, desc: 'Role-specific clinical & operational events' },
                  { key: 'sound', label: 'Notification Sound Chime', desc: 'Subtle chime when urgent alerts arrive' }
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    <div>
                      <p className="font-bold">{opt.label}</p>
                      <p className="text-[11px] text-slate-500">{opt.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs.notifications[opt.key])}
                      onChange={(e) => updateNotifications({ [opt.key]: e.target.checked })}
                      className="mt-1 w-4 h-4 accent-emerald-600 cursor-pointer"
                    />
                  </label>
                ))}

                <label className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <div>
                    <p className="font-bold">Browser Push Notifications</p>
                    <p className="text-[11px] text-slate-500">
                      Status: {typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs.notifications.push)}
                    onChange={(e) => handleTogglePush(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-emerald-600 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* E. LANGUAGE & REGIONAL PREFERENCES */}
          {activeSection === 'regional' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-sm">
              <div className="border-b border-slate-200/80 dark:border-white/10 pb-3">
                <h3 className="text-sm font-extrabold">{t('languageRegional')}</h3>
                <p className="text-xs text-slate-500">Only languages with verified, implemented UI translations are listed.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">{t('languageLabel')}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => updateRegional({ language: l.code })}
                        className={`p-2.5 rounded-xl border text-center cursor-pointer transition ${
                          prefs.regional.language === l.code
                            ? 'bg-emerald-600 text-white border-emerald-600 font-extrabold'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 font-bold'
                        }`}
                      >
                        <div>{l.nativeName}</div>
                        <div className="text-[10px] opacity-80">{l.name}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">{t('dateFormatLabel')}</label>
                  <select
                    value={prefs.regional.dateFormat}
                    onChange={(e) => updateRegional({ dateFormat: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    {DATE_FORMATS.map((df) => (
                      <option key={df} value={df}>{df}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">{t('timeFormatLabel')}</label>
                  <select
                    value={prefs.regional.timeFormat}
                    onChange={(e) => updateRegional({ timeFormat: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    {TIME_FORMATS.map((tf) => (
                      <option key={tf.id} value={tf.id}>{tf.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">{t('timeZoneLabel')}</label>
                  <select
                    value={prefs.regional.timeZone}
                    onChange={(e) => updateRegional({ timeZone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    {TIME_ZONES.map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                <strong>Live Formatted Output:</strong> {formatRegionalDateTime(new Date(), prefs.regional)}
              </div>
            </div>
          )}

          {/* F. PRIVACY & ACCESSIBILITY */}
          {activeSection === 'privacy' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-sm">
              <div className="border-b border-slate-200/80 dark:border-white/10 pb-3">
                <h3 className="text-sm font-extrabold">{t('privacyAccessibility')}</h3>
                <p className="text-xs text-slate-500">Accessibility enhancements apply immediately; clinical retention policies remain locked for safety.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <label className="font-bold block">Directory Profile Visibility</label>
                  <select
                    value={prefs.privacy.profileVisibility}
                    onChange={(e) => updatePrivacy({ profileVisibility: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="hospital">Hospital Staff &amp; Authorized Care Team</option>
                    <option value="department">Same Department Only</option>
                    <option value="private">Private (Minimal Identity Only)</option>
                  </select>
                </div>

                {[
                  { key: 'highContrast', label: 'High Contrast Mode', desc: 'Stronger borders and WCAG-enhanced focus outlines' },
                  { key: 'reducedMotion', label: 'Reduced Motion', desc: 'Minimizes UI spring transitions and animations' },
                  { key: 'keyboardNav', label: 'Enhanced Keyboard Accessibility', desc: 'Prominent Tab/focus rings across every interactive element' },
                  { key: 'shareUsageTelemetry', label: 'Anonymous Performance Diagnostics', desc: 'Allow non-PHI UI latency metrics for troubleshooting' }
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    <div>
                      <p className="font-bold">{opt.label}</p>
                      <p className="text-[11px] text-slate-500">{opt.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs.privacy[opt.key])}
                      onChange={(e) => updatePrivacy({ [opt.key]: e.target.checked })}
                      className="mt-1 w-4 h-4 accent-emerald-600 cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-start gap-3 text-xs">
                <Lock className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">Mandatory Hospital Compliance Policy (Locked)</p>
                  <p className="text-slate-500">
                    Medical record retention and cross-hospital emergency/audit trails remain permanently enabled regardless of personal privacy preferences.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* G. HELP & SUPPORT */}
          {activeSection === 'support' && (
            <div className="space-y-5">
              <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/10 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold">{t('helpSupport')}</h3>
                    <p className="text-xs text-slate-500">24×7 Clinical IT Support Desk: support@medicareplus.health • 1800-452-9000</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 font-mono text-[11px] font-bold">
                    App v{APP_VERSION}
                  </span>
                </div>

                {/* FAQ Accordion */}
                <div className="space-y-2 text-xs">
                  {[
                    {
                      q: 'How do WebAuthn fingerprint and face login passkeys stay private?',
                      a: 'Biometric matching occurs exclusively inside your device TPM / Secure Enclave. MediCare+ stores only an asymmetric cryptographic public key credential ID.'
                    },
                    {
                      q: 'Why does changing my theme apply across multiple panels?',
                      a: 'Your selected accent theme, mode (Light/Dark/System), layout density, and font size are bound to CSS design tokens and saved per user account.'
                    },
                    {
                      q: 'How does Logout From All Devices protect my account?',
                      a: 'It increments your server-side token version so every previously issued session JWT on phones, browsers, and tablets is immediately rejected.'
                    }
                  ].map((item, idx) => (
                    <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                        className="w-full px-4 py-3 flex items-center justify-between font-bold text-left bg-slate-50 dark:bg-slate-800/50 cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown className={`w-4 h-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                      </button>
                      {openFaq === idx && (
                        <p className="px-4 py-3 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900">{item.a}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Report a Problem Form */}
                <form onSubmit={handleSubmitProblem} className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs">
                  <h4 className="font-extrabold">Report a Problem / Contact Support</h4>
                  <input
                    required
                    value={problemSubject}
                    onChange={(e) => setProblemSubject(e.target.value)}
                    placeholder="Issue summary (e.g., Printer queue delay or access permission question)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <textarea
                    rows={3}
                    required
                    value={problemBody}
                    onChange={(e) => setProblemBody(e.target.value)}
                    placeholder="Describe steps or module details..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setLegalDoc('terms')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> Terms &amp; Conditions
                      </button>
                      <button
                        type="button"
                        onClick={() => setLegalDoc('privacy')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Privacy Policy
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={submittingIssue}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> {submittingIssue ? 'Submitting...' : 'Submit Ticket'}
                    </button>
                  </div>
                </form>

                {legalDoc && (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <strong className="uppercase">{legalDoc === 'terms' ? 'Terms & Conditions' : 'MediCare+ Privacy Policy'}</strong>
                      <button type="button" onClick={() => setLegalDoc(null)} className="text-slate-400 hover:text-white font-bold cursor-pointer">Close</button>
                    </div>
                    <p className="text-slate-500 dark:text-slate-300 leading-relaxed">
                      {legalDoc === 'terms'
                        ? 'Authorized healthcare staff, doctors, and administrators must uphold hospital confidentiality rules, role boundaries, and accurate clinical charting under applicable health regulations.'
                        : 'Patient clinical histories, prescriptions, and lab diagnostics remain strictly tenant-scoped. Cross-hospital access requires explicit consent or audited emergency clinical justification.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* H. ROLE-SPECIFIC SETTINGS */}
          {activeSection === 'role' && (
            <div className="space-y-5">
              <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-sm text-xs">
                <div className="border-b border-slate-200/80 dark:border-white/10 pb-3">
                  <h3 className="text-sm font-extrabold">{t('roleSettings')} — {normRole.replace(/_/g, ' ')}</h3>
                  <p className="text-xs text-slate-500">Operational preferences scoped specifically to your workspace responsibilities.</p>
                </div>

                {normRole === 'PLATFORM_SUPER_ADMIN' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Default Hospital Trial (Days)</label>
                      <input
                        type="number"
                        value={prefs.roleSettings.trialDays ?? 14}
                        onChange={(e) => updateRoleSettings({ trialDays: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Global Session Timeout (Minutes)</label>
                      <input
                        type="number"
                        value={prefs.roleSettings.sessionTimeoutMins ?? 60}
                        onChange={(e) => updateRoleSettings({ sessionTimeoutMins: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <label className="sm:col-span-2 flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                      <span className="font-bold">Enforce 2FA Policy for All Hospital Admins</span>
                      <input
                        type="checkbox"
                        checked={Boolean(prefs.roleSettings.enforceAdmin2FA)}
                        onChange={(e) => updateRoleSettings({ enforceAdmin2FA: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                  </div>
                )}

                {['HOSPITAL_ADMIN', 'ADMIN'].includes(normRole) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Hospital Operating Hours</label>
                      <input
                        value={prefs.roleSettings.workingHours ?? '08:00 AM – 09:00 PM (24×7 Emergency)'}
                        onChange={(e) => updateRoleSettings({ workingHours: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Hospital Branding Tagline</label>
                      <input
                        value={prefs.roleSettings.brandingTagline ?? 'Precision Care & Clinical Excellence'}
                        onChange={(e) => updateRoleSettings({ brandingTagline: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>
                )}

                {normRole === 'DOCTOR' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Default Consultation Duration (Minutes)</label>
                      <select
                        value={prefs.roleSettings.consultDuration ?? 15}
                        onChange={(e) => updateRoleSettings({ consultDuration: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <option value={10}>10 Minutes</option>
                        <option value={15}>15 Minutes</option>
                        <option value={20}>20 Minutes</option>
                        <option value={30}>30 Minutes</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Default Prescription Signature Footer</label>
                      <input
                        value={prefs.roleSettings.rxFooter ?? 'Follow prescribed dosage; contact clinic on adverse reaction.'}
                        onChange={(e) => updateRoleSettings({ rxFooter: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>
                )}

                {normRole === 'PATIENT' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Appointment Reminder Lead Time</label>
                      <select
                        value={prefs.roleSettings.reminderLead ?? '24h'}
                        onChange={(e) => updateRoleSettings({ reminderLead: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="2h">2 Hours Before</option>
                        <option value="12h">12 Hours Before</option>
                        <option value="24h">24 Hours Before</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Preferred Communication Channel</label>
                      <select
                        value={prefs.roleSettings.commsChannel ?? 'email_inapp'}
                        onChange={(e) => updateRoleSettings({ commsChannel: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="email_inapp">Email + In-App Portal</option>
                        <option value="inapp_only">In-App Portal Only</option>
                        <option value="email_sms">Email + SMS (when enabled)</option>
                      </select>
                    </div>
                  </div>
                )}

                {!['PLATFORM_SUPER_ADMIN', 'HOSPITAL_ADMIN', 'ADMIN', 'DOCTOR', 'PATIENT'].includes(normRole) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Default Queue / Alert Refresh Interval</label>
                      <select
                        value={prefs.roleSettings.refreshInterval ?? 30}
                        onChange={(e) => updateRoleSettings({ refreshInterval: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <option value={15}>Every 15 Seconds</option>
                        <option value={30}>Every 30 Seconds</option>
                        <option value={60}>Every 60 Seconds</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Department Shift Handover Note</label>
                      <input
                        value={prefs.roleSettings.handoverTemplate ?? 'Standard SBAR shift summary'}
                        onChange={(e) => updateRoleSettings({ handoverTemplate: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>
                )}
              </div>

              {extraRoleContent}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
