import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUserThunk, loginWithGoogleThunk, loginWithFacebookThunk, loginWithAppleThunk, logout } from '../store/slices/authSlice';
import { triggerToast, setView } from '../store/slices/medicareSlice';
import { KeyRound, Mail, Lock, Cpu, Eye, EyeOff, ShieldCheck, AlertTriangle } from 'lucide-react';
import ForgotPasswordModal from './ForgotPasswordModal';
import '../pages/Login.css';

export default function AdminLoginTerminal({ onLoginSuccess }) {
  const dispatch = useDispatch();
  const { loading, error } = useSelector(state => state.auth);

  const [email, setEmail] = useState('admin@medicare.com');
  const [password, setPassword] = useState('admin123');
  const [adminSecurityKey, setAdminSecurityKey] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTimer, setLockoutTimer] = useState(0);
  const [localError, setLocalError] = useState(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Handle lockout countdown timer
  useEffect(() => {
    let timer;
    if (lockoutTimer > 0) {
      timer = setInterval(() => {
        setLockoutTimer(prev => prev - 1);
      }, 1000);
    } else if (lockoutTimer === 0 && failedAttempts >= 3) {
      setFailedAttempts(0); // Reset after cooldown
    }
    return () => clearInterval(timer);
  }, [lockoutTimer, failedAttempts]);

  const handleAdminSubmit = (e) => {
    e.preventDefault();

    if (lockoutTimer > 0) {
      setLocalError(`Security Terminal locked. Please wait ${lockoutTimer}s.`);
      return;
    }

    if (!adminSecurityKey.trim()) {
      setLocalError('Master Security Passcode is required for Admin clearance.');
      return;
    }

    setLocalError(null);

    dispatch(loginUserThunk({ 
      email, 
      password, 
      targetPortal: 'admin',
      adminSecurityKey: adminSecurityKey.trim() 
    }))
      .unwrap()
      .then((res) => {
        const resRole = (res.role || '').toLowerCase();
        if (resRole !== 'admin' && resRole !== 'hospital_admin' && resRole !== 'platform_super_admin') {
          setFailedAttempts(prev => prev + 1);
          dispatch(triggerToast('Security clearance level restricted. Admin access only.', 'error'));
          dispatch(logout());
        } else {
          dispatch(triggerToast('Administrator Clearance Granted. Welcome.', 'success'));
          if (onLoginSuccess) onLoginSuccess();
        }
      })
      .catch((err) => {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 3) {
          setLockoutTimer(30); // 30 second cooldown lockout
          dispatch(triggerToast('Multiple failed admin authentication attempts! Terminal locked for 30s.', 'error'));
        }
        setLocalError(err || 'Authentication failed. Check credentials and Master Passcode.');
      });
  };

  const handleAutofillPasscode = () => {
    setEmail('admin@medicare.com');
    setPassword('admin123');
    setAdminSecurityKey('ADMIN-9988-SECURE');
    setLocalError(null);
    dispatch(triggerToast('Master Admin Security Passcode Autofilled', 'info'));
  };

  const handleGoogleSignIn = () => {
    dispatch(loginWithGoogleThunk('admin'));
  };

  const handleFacebookSignIn = () => {
    dispatch(loginWithFacebookThunk('admin'));
  };

  const handleAppleSignIn = () => {
    dispatch(loginWithAppleThunk('admin'));
  };

  return (
    <div className="login-page-bg relative min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4">
      <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
        <form onSubmit={handleAdminSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-6">
          
          {/* Brand header matching doctor login mockup */}
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-bold text-white tracking-tight">Admin Account Login</h2>
            <p className="text-[11px] text-white/70 leading-relaxed max-w-xs mx-auto">
              Access the administrator dashboard to onboard clinical staff, oversee hospital resource metrics, and manage hospital entities.
            </p>
          </div>

          {/* Quick Passcode Helper Badge */}
          <div className="bg-white/10 dark:bg-slate-800/80 border border-white/20 dark:border-slate-700 p-3 rounded-xl flex items-center justify-between gap-2 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs text-white/90 font-bold">
              <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Passcode: <strong className="text-amber-300 font-mono">ADMIN-9988-SECURE</strong></span>
            </div>
            <button
              type="button"
              onClick={handleAutofillPasscode}
              className="text-[10px] font-black uppercase text-teal-300 hover:text-white bg-teal-600/60 hover:bg-teal-500 px-2.5 py-1 rounded-lg transition cursor-pointer shrink-0"
            >
              Autofill
            </button>
          </div>

          <div className="space-y-4">
            {/* Admin Email */}
            <div className="glass-input-wrapper">
              <label>Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email ID"
                className="glass-input"
                autoComplete="off"
                disabled={lockoutTimer > 0}
              />
            </div>

            {/* Password */}
            <div className="glass-input-wrapper relative">
              <label>Security Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="glass-input pr-10"
                  autoComplete="new-password"
                  disabled={lockoutTimer > 0}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Master Security Passcode */}
            <div className="glass-input-wrapper">
              <label className="text-amber-300 flex items-center justify-between">
                <span>Master Admin Passcode *</span>
                <span className="text-[9px] text-amber-400 font-mono">REQUIRED</span>
              </label>
              <input
                type="text"
                required
                value={adminSecurityKey}
                onChange={(e) => setAdminSecurityKey(e.target.value)}
                placeholder="Enter ADMIN-9988-SECURE or 998877"
                className="glass-input border-amber-400/50 text-amber-200 font-mono"
                autoComplete="off"
                disabled={lockoutTimer > 0}
              />
            </div>
          </div>

          {/* Keep Signed In & Forgot Password */}
          <div className="flex items-center justify-between text-xs text-white/80 py-1">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input 
                type="checkbox" 
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="custom-checkbox" 
              />
              <span>Keep me signed in</span>
            </label>
            <button 
              type="button"
              onClick={() => setShowForgotModal(true)} 
              className="animated-highlight-link text-[11px] cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          {/* Render Forgot Password Modal */}
          <ForgotPasswordModal 
            isOpen={showForgotModal} 
            onClose={() => setShowForgotModal(false)} 
            defaultEmail={email}
          />

          {/* Error & Lockout Display */}
          {(localError || error) && (
            <p className="text-xs font-semibold text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
              {localError || error}
            </p>
          )}

          {lockoutTimer > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-black flex items-center justify-between">
              <span>TERMINAL LOCKED</span>
              <span className="font-mono text-sm">{lockoutTimer}s</span>
            </div>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={loading || lockoutTimer > 0}
            className="haptic-glow-btn flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>LOGIN AS ADMIN</span>
            )}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 mt-4">
            <div className="flex-grow border-t divider-line border-white/10"></div>
            <span className="text-[10px] text-white/50 uppercase tracking-widest font-bold divider-text">Or continue with</span>
            <div className="flex-grow border-t divider-line border-white/10"></div>
          </div>

          {/* OAuth Sign-In Row */}
          <div className="grid grid-cols-3 gap-3">
            {/* Google */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="oauth-btn flex items-center justify-center py-3 rounded-xl border cursor-pointer"
              title="Sign in with Google"
            >
              <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.27 0 3.198 2.698 1.24 6.65l4.026 3.115Z" />
                <path fill="#4285F4" d="M23.24 12.273c0-.818-.073-1.609-.207-2.373H12v4.509h6.3a5.39 5.39 0 0 1-2.336 3.536v2.936h3.773c2.209-2.036 3.482-5.027 3.482-8.608Z" />
                <path fill="#FBBC05" d="M5.266 14.235a7.07 7.07 0 0 1 0-4.47L1.24 6.65a11.934 11.934 0 0 0 0 10.7l4.026-3.115Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.97-1.073 7.96-2.91l-3.773-2.936c-1.1-.736-2.5-1.173-4.187-1.173A7.07 7.07 0 0 1 5.266 12.127l-4.026 3.116C3.198 21.302 7.27 24 12 24Z" />
              </svg>
            </button>

            {/* Facebook */}
            <button
              type="button"
              onClick={handleFacebookSignIn}
              className="oauth-btn flex items-center justify-center py-3 rounded-xl border cursor-pointer"
              title="Sign in with Facebook"
            >
              <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="#1877F2">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </button>

            {/* Apple */}
            <button
              type="button"
              onClick={handleAppleSignIn}
              className="oauth-btn flex items-center justify-center py-3 rounded-xl border cursor-pointer"
              title="Sign in with Apple"
            >
              <svg className="w-4.5 h-4.5 fill-current text-white" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.84-.98 2.94.97.08 2.07-.58 2.81-1.33z"/>
              </svg>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

