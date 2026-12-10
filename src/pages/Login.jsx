import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { loginUserThunk, loginWithGoogleThunk, loginWithPasskeyThunk, clearError } from '../store/slices/authSlice';
import { setView } from '../store/slices/medicareSlice';
import { Eye, EyeOff, Fingerprint, Smartphone } from 'lucide-react';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { getApiUrl } from '../utils/api';
import { checkPlatformBiometricAvailability, verifyPasskeyInBrowser } from '../utils/webauthn';
import './Login.css';

const API_URL = getApiUrl();

export default function Login({ onSwitchToRegister }) {
  const dispatch = useDispatch();
  const { loading, error, isAuthenticated, role } = useSelector(state => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needs2FA, setNeeds2FA] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [passkeyError, setPasskeyError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  useEffect(() => {
    dispatch(clearError());
    checkPlatformBiometricAvailability().then(setBioAvailable);
  }, [dispatch]);

  // Redirect if logged in successfully
  useEffect(() => {
    if (isAuthenticated) {
      const normRole = (role || '').toLowerCase();
      if (normRole === 'platform_super_admin') {
        dispatch(setView('super-admin-dashboard'));
      } else if (normRole === 'doctor') {
        dispatch(setView('doctor-dashboard'));
      } else if (normRole === 'admin' || normRole === 'hospital_admin') {
        dispatch(setView('admin-panel'));
      } else if (['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'radiologist', 'accountant', 'hr_manager', 'hr', 'inventory_manager', 'inventory', 'staff'].includes(normRole)) {
        dispatch(setView('staff-dashboard'));
      } else {
        dispatch(setView('patient-dashboard'));
      }
    }
  }, [isAuthenticated, role, dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setPasskeyError('');
    dispatch(loginUserThunk({ email, password, targetPortal: 'patient', ...(needs2FA ? { totpCode } : {}) }))
      .unwrap()
      .catch((err) => {
        if (err === '2FA_REQUIRED') setNeeds2FA(true);
      });
  };

  const handlePasskeySignIn = async () => {
    if (!email.trim()) {
      setPasskeyError('Enter your registered email first to sign in with your Passkey.');
      return;
    }
    setPasskeyError('');
    try {
      const { data: options } = await axios.post(`${API_URL}/auth/webauthn/auth-options`, {
        email: email.trim().toLowerCase()
      });
      const assertion = await verifyPasskeyInBrowser(options);
      await dispatch(loginWithPasskeyThunk({ email: email.trim().toLowerCase(), assertion })).unwrap();
    } catch (err) {
      setPasskeyError(err?.response?.data?.message || err?.message || 'Passkey sign-in unavailable.');
    }
  };

  const handleGoogleSignIn = () => {
    dispatch(loginWithGoogleThunk('patient'));
  };

  return (
    <div className="login-page-bg relative h-full min-h-full w-full flex items-center justify-center p-4">
      <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
        <form onSubmit={handleSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-6">

          {/* Brand header matching mockup */}
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-heading font-black text-slate-900 dark:text-white tracking-tight">Patient Login</h2>
            <p className="text-[11px] text-slate-600 dark:text-white/70 leading-relaxed max-w-xs mx-auto">
              Access your health records, view diagnostic results, schedule doctor appointments, and manage your medical care all in one place.
            </p>
          </div>

          <div className="space-y-5">
            {/* Email Address */}
            <div className="glass-input-wrapper">
              <label>Patient Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
                className="glass-input"
                autoComplete="off"
              />
            </div>

            {/* Password */}
            <div className="glass-input-wrapper relative">
              <label>Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="glass-input pr-10"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-white/50 dark:hover:text-white transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needs2FA && (
              <div className="glass-input-wrapper animate-in fade-in duration-200">
                <label className="flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-emerald-500" /> 6-Digit Authenticator Code (2FA)</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="Enter 6-digit TOTP code"
                  className="glass-input font-mono tracking-widest"
                />
              </div>
            )}
          </div>

          {/* Keep Signed In & Forgot Password / Register */}
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-white/80 py-1">
            <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="text-slate-500 hover:text-slate-900 dark:text-white/60 dark:hover:text-white text-[11px] font-semibold cursor-pointer transition"
            >
              Forgot Password?
            </button>
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="animated-highlight-link animate-pulse-link"
            >
              Create Account
            </button>
          </div>

          {/* Render Forgot Password Modal */}
          <ForgotPasswordModal
            isOpen={showForgotModal}
            onClose={() => setShowForgotModal(false)}
            defaultEmail={email}
          />

          {(error || passkeyError) && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
              {error || passkeyError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="haptic-glow-btn flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>{needs2FA ? 'VERIFY 2FA & LOGIN' : 'LOGIN AS PATIENT'}</span>
            )}
          </button>

          {bioAvailable && (
            <button
              type="button"
              onClick={handlePasskeySignIn}
              className="w-full py-2.5 px-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Fingerprint className="w-4 h-4" />
              <span>Sign In With Passkey / Biometrics</span>
            </button>
          )}

          {/* Divider */}
          <div className="flex items-center gap-3 mt-4">
            <div className="flex-grow border-t divider-line border-slate-200 dark:border-white/10"></div>
            <span className="text-[10px] text-slate-500 dark:text-white/50 uppercase tracking-widest font-bold divider-text">Or continue with</span>
            <div className="flex-grow border-t divider-line border-slate-200 dark:border-white/10"></div>
          </div>

          {/* Single OAuth Provider: Google Only */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="oauth-btn w-full py-3 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 backdrop-blur-md text-slate-800 dark:text-white font-bold text-xs flex items-center justify-center gap-3 transition cursor-pointer shadow-sm group"
            title="Sign in with Google"
          >
            <svg className="w-4 h-4 shrink-0 group-hover:scale-105 transition" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.27 0 3.198 2.698 1.24 6.65l4.026 3.115Z" />
              <path fill="#4285F4" d="M23.24 12.273c0-.818-.073-1.609-.207-2.373H12v4.509h6.3a5.39 5.39 0 0 1-2.336 3.536v2.936h3.773c2.209-2.036 3.482-5.027 3.482-8.608Z" />
              <path fill="#FBBC05" d="M5.266 14.235a7.07 7.07 0 0 1 0-4.47L1.24 6.65a11.934 11.934 0 0 0 0 10.7l4.026-3.115Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.97-1.073 7.96-2.91l-3.773-2.936c-1.1-.736-2.5-1.173-4.187-1.173A7.07 7.07 0 0 1 5.266 12.127l-4.026 3.116C3.198 21.302 7.27 24 12 24Z" />
            </svg>
            <span>Continue with Google</span>
          </button>

        </form>
      </div>
    </div>
  );
}
