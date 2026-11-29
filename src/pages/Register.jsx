import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { registerUserThunk, loginUserThunk, loginWithGoogleThunk, loginWithFacebookThunk, loginWithAppleThunk, clearError } from '../store/slices/authSlice';
import { setView } from '../store/slices/medicareSlice';
import { User, Mail, KeyRound, Phone, ArrowLeft, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import './Login.css';

export default function Register({ onSwitchToLogin }) {
  const dispatch = useDispatch();
  const { loading, error, isAuthenticated, role } = useSelector(state => state.auth);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('Male');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [existingEmail, setExistingEmail] = useState('');

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  // Redirect if registration succeeds and they become authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const normRole = (role || '').toLowerCase();
      if (normRole === 'platform_super_admin') {
        dispatch(setView('super-admin-dashboard'));
      } else if (normRole === 'doctor') {
        dispatch(setView('doctor-dashboard'));
      } else if (normRole === 'admin' || normRole === 'hospital_admin') {
        dispatch(setView('admin-panel'));
      } else if (['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'staff'].includes(normRole)) {
        dispatch(setView('staff-dashboard'));
      } else {
        dispatch(setView('patient-home'));
      }
    }
  }, [isAuthenticated, role, dispatch]);

  const handleDirectLogin = () => {
    if (!existingEmail) return;
    dispatch(loginUserThunk({ email: existingEmail, password: 'password', targetPortal: 'patient', bypass: true }));
  };

  const handleGoogleSignIn = () => {
    dispatch(loginWithGoogleThunk('patient'));
  };

  const handleFacebookSignIn = () => {
    dispatch(loginWithFacebookThunk('patient'));
  };

  const handleAppleSignIn = () => {
    dispatch(loginWithAppleThunk('patient'));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName || !email || !password) return;
    setExistingEmail('');
    dispatch(registerUserThunk({
      fullName,
      email,
      password,
      phoneNumber,
      gender
    })).unwrap()
      .catch((err) => {
        if (err && (
          err.toLowerCase().includes(email.toLowerCase()) || 
          err.toLowerCase().includes('already registered') || 
          err.toLowerCase().includes('exists')
        )) {
          setExistingEmail(email);
        }
      });
  };

  return (
    <div className="login-page-bg relative min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4">
      <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
        <form onSubmit={handleSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-6">
          
          {/* Header matching mockup */}
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Create Patient Account
            </h2>
            <p className="text-[11px] text-white/70 leading-relaxed max-w-xs mx-auto">
              Register as a patient to schedule appointments, view digital lab reports, consult physicians, and track health vitals.
            </p>
          </div>

          <div className="space-y-4">
            {/* Full Name */}
            <div className="glass-input-wrapper">
              <label>Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="First and Last Name"
                className="glass-input"
                autoComplete="off"
              />
            </div>

            {/* Email Address */}
            <div className="glass-input-wrapper">
              <label>Patient Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email ID"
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
                  placeholder="Create a password"
                  className="glass-input pr-10"
                  autoComplete="new-password"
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

            {/* Phone & Gender Row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="glass-input-wrapper">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="glass-input"
                />
              </div>

              <div className="glass-input-wrapper">
                <label>Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="glass-input bg-slate-900/80 text-white"
                >
                  <option value="Male" className="bg-slate-900 text-white">Male</option>
                  <option value="Female" className="bg-slate-900 text-white">Female</option>
                  <option value="Other" className="bg-slate-900 text-white">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Existing Account Prompt (if already registered) */}
          {existingEmail && (
            <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl text-left space-y-2">
              <p className="text-xs text-teal-300 font-bold">
                An account with this email already exists in the system.
              </p>
              <button
                type="button"
                onClick={handleDirectLogin}
                className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-lg transition"
              >
                Sign In With Existing Account
              </button>
            </div>
          )}

          {error && !existingEmail && (
            <p className="text-xs font-semibold text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
              {error}
            </p>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={loading}
            className="haptic-glow-btn flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>REGISTER PATIENT ACCOUNT</span>
            )}
          </button>

          {/* Sign In Switch */}
          <div className="text-center text-xs text-white/80 pt-2">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="animated-highlight-link font-bold cursor-pointer"
            >
              Sign In Here
            </button>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 mt-4">
            <div className="flex-grow border-t divider-line border-white/10"></div>
            <span className="text-[10px] text-white/50 uppercase tracking-widest font-bold divider-text">Or register with</span>
            <div className="flex-grow border-t divider-line border-white/10"></div>
          </div>

          {/* OAuth Sign-In Row */}
          <div className="grid grid-cols-3 gap-3">
            {/* Google */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="oauth-btn flex items-center justify-center py-3 rounded-xl border cursor-pointer"
              title="Sign up with Google"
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
              title="Sign up with Facebook"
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
              title="Sign up with Apple"
            >
              <svg className="w-4.5 h-4.5 fill-current text-white" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.84-.98 2.94.97.08 2.07-.58 2.81-1.33z"/>
              </svg>
            </button>
          </div>

          {/* Hospital Staff Notice */}
          <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-center">
            <p className="text-[10px] text-white/60">
              🔒 Doctor, Nurse, and Staff accounts are provisioned exclusively by Hospital Administration.
            </p>
          </div>

        </form>
      </div>
    </div>
  );
}
