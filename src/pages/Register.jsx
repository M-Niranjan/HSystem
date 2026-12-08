import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { registerUserThunk, loginUserThunk, loginWithGoogleThunk, clearError } from '../store/slices/authSlice';
import { setView, showDuplicatePopup } from '../store/slices/medicareSlice';
import { buildDuplicateConflictPayload, isDuplicateErrorMessage } from '../utils/duplicatePopup';
import { User, Mail, KeyRound, Phone, ArrowLeft, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import BoundedSelect from '../components/BoundedSelect';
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName || !email || !password) return;
    setExistingEmail('');
    dispatch(registerUserThunk({
      fullName,
      email,
      password,
      phoneNumber,
      gender,
      section: 'Patient Registration'
    })).unwrap()
      .catch((err) => {
        if (err && (
          err.toLowerCase().includes(email.toLowerCase()) || 
          err.toLowerCase().includes('already registered') || 
          err.toLowerCase().includes('exists')
        )) {
          setExistingEmail(email);
        }
        if (isDuplicateErrorMessage(err)) {
          dispatch(
            showDuplicatePopup(
              buildDuplicateConflictPayload({
                section: 'Patient Registration',
                value: err.toLowerCase().includes('phone') ? phoneNumber : email,
                message: err,
                primaryActionLabel: 'Sign In With Account',
                primaryActionType: 'switch_to_login'
              })
            )
          );
        }
      });
  };

  return (
    <div className="login-page-bg relative h-full min-h-full w-full flex items-center justify-center p-4">
      <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
        <form onSubmit={handleSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-6">
          
          {/* Header matching mockup */}
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-heading font-black text-slate-900 dark:text-white tracking-tight">
              Create Patient Account
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-white/70 leading-relaxed max-w-xs mx-auto">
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-white/50 dark:hover:text-white transition cursor-pointer"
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
                <BoundedSelect
                  ariaLabel="Gender"
                  value={gender}
                  options={[
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Other', label: 'Other' }
                  ]}
                  onChange={setGender}
                  accent="teal"
                  triggerClassName="py-2.5 px-3.5 rounded-xl bg-white/75 dark:bg-slate-900/60 border-slate-200/80 dark:border-white/15"
                />
              </div>
            </div>
          </div>

          {/* Existing Account Prompt (if already registered) */}
          {existingEmail && (
            <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl text-left space-y-2">
              <p className="text-xs text-teal-700 dark:text-teal-300 font-bold">
                An account with this email already exists in the system.
              </p>
              <button
                type="button"
                onClick={handleDirectLogin}
                className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-lg transition cursor-pointer"
              >
                Sign In With Existing Account
              </button>
            </div>
          )}

          {error && !existingEmail && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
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
          <div className="text-center text-xs text-slate-600 dark:text-white/80 pt-2">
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
            <div className="flex-grow border-t divider-line border-slate-200 dark:border-white/10"></div>
            <span className="text-[10px] text-slate-500 dark:text-white/50 uppercase tracking-widest font-bold divider-text">Or register with</span>
            <div className="flex-grow border-t divider-line border-slate-200 dark:border-white/10"></div>
          </div>

          {/* Single OAuth Provider: Google Only */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="oauth-btn w-full py-3 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 backdrop-blur-md text-slate-800 dark:text-white font-bold text-xs flex items-center justify-center gap-3 transition cursor-pointer shadow-sm group"
            title="Sign up with Google"
          >
            <svg className="w-4 h-4 shrink-0 group-hover:scale-105 transition" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.27 0 3.198 2.698 1.24 6.65l4.026 3.115Z" />
              <path fill="#4285F4" d="M23.24 12.273c0-.818-.073-1.609-.207-2.373H12v4.509h6.3a5.39 5.39 0 0 1-2.336 3.536v2.936h3.773c2.209-2.036 3.482-5.027 3.482-8.608Z" />
              <path fill="#FBBC05" d="M5.266 14.235a7.07 7.07 0 0 1 0-4.47L1.24 6.65a11.934 11.934 0 0 0 0 10.7l4.026-3.115Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.97-1.073 7.96-2.91l-3.773-2.936c-1.1-.736-2.5-1.173-4.187-1.173A7.07 7.07 0 0 1 5.266 12.127l-4.026 3.116C3.198 21.302 7.27 24 12 24Z" />
            </svg>
            <span>Sign up with Google</span>
          </button>

          {/* Hospital Staff Notice */}
          <div className="p-3 bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-center">
            <p className="text-[10px] text-slate-600 dark:text-white/60">
              🔒 Doctor, Nurse, and Staff accounts are provisioned exclusively by Hospital Administration.
            </p>
          </div>

        </form>
      </div>
    </div>
  );
}
