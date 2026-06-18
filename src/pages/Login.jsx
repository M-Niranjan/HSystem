import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUserThunk, clearError } from '../store/slices/authSlice';
import { setView } from '../store/slices/medicareSlice';
import { KeyRound, Mail, ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import './Login.css';

export default function Login({ onSwitchToRegister }) {
  const dispatch = useDispatch();
  const { loading, error, isAuthenticated, role } = useSelector(state => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  // Redirect if logged in successfully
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    dispatch(loginUserThunk({ email, password }));
  };

  return (
    <div className="login-page-bg relative min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4">
      <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
        <form onSubmit={handleSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-6">
          
          {/* Brand header matching mockup */}
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-bold text-white tracking-tight">Login Account</h2>
            <p className="text-[11px] text-white/70 leading-relaxed max-w-xs mx-auto">
              Lorem ipsum dolor sit amet, consectetuer adipiscing elit, sed diam nonummy nibh euismod tincidunt ut laoreet dolore magna aliquam erat volutpat. Ut wisi enim ad minim veniam, quis nos.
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
                  placeholder="Password"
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
              onClick={onSwitchToRegister} 
              className="animated-highlight-link animate-pulse-link"
            >
              Create Account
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
              <span>LOGIN</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
