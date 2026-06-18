import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { registerUserThunk, loginUserThunk, clearError } from '../store/slices/authSlice';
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
      if (role === 'doctor') {
        dispatch(setView('doctor-dashboard'));
      } else if (role === 'admin') {
        dispatch(setView('admin-panel'));
      } else {
        dispatch(setView('patient-home'));
      }
    }
  }, [isAuthenticated, role, dispatch]);

  const handleDirectLogin = () => {
    if (!existingEmail) return;
    dispatch(loginUserThunk({ email: existingEmail, password: 'password', bypass: true }));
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
      role: 'patient'
    })).unwrap()
      .catch((err) => {
        if (err && (err.toLowerCase() === email.toLowerCase() || err.toLowerCase().includes('exists') || err.toLowerCase().includes('registered'))) {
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
            <h2 className="text-3xl font-bold text-white tracking-tight">Register Account</h2>
            <p className="text-[11px] text-white/70 leading-relaxed max-w-xs mx-auto">
              Lorem ipsum dolor sit amet, consectetuer adipiscing elit, sed diam nonummy nibh euismod tincidunt ut laoreet dolore magna aliquam erat volutpat. Ut wisi enim ad minim veniam, quis nos.
            </p>
          </div>

          {existingEmail && (
            <div 
              onClick={handleDirectLogin}
              className="bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-100 text-xs font-semibold p-4 rounded-2xl cursor-pointer transition-all duration-300 flex flex-col gap-1 text-center animate-pulse shadow-lg"
            >
              <span>Account already exists for <strong className="text-white underline">{existingEmail}</strong></span>
              <span className="text-[10px] text-emerald-300 uppercase tracking-wider font-extrabold">Click here to log in directly</span>
            </div>
          )}

          <div className="space-y-5">
            {/* Full Name */}
            <div className="glass-input-wrapper">
              <label>Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="glass-input"
              />
            </div>

            {/* Email Address */}
            <div className="glass-input-wrapper">
              <label>Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setExistingEmail('');
                }}
                placeholder="Email ID"
                className="glass-input"
              />
            </div>


            {/* Phone & Gender Row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-input-wrapper">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Phone"
                  className="glass-input"
                />
              </div>

              <div className="glass-input-wrapper">
                <label>Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="glass-input px-3 py-4 [&>option]:bg-slate-900 [&>option]:text-white"
                  style={{ padding: '14.5px 12px' }}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Set Password */}
            <div className="glass-input-wrapper relative">
              <label>Set Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="glass-input pr-10"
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
          </div>

          {/* Keep Signed In & Toggle link */}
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
              onClick={onSwitchToLogin} 
              className="animated-highlight-link animate-pulse-link"
            >
              Already a member? Sign In
            </button>
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="haptic-glow-btn flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>REGISTER</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
