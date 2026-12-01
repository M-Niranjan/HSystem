import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUserThunk, registerUserThunk } from '../store/slices/authSlice';
import { triggerToast, showDuplicatePopup } from '../store/slices/medicareSlice';
import { buildDuplicateConflictPayload, isDuplicateErrorMessage } from '../utils/duplicatePopup';
import { X, Mail, User, ShieldCheck } from 'lucide-react';

export default function ClerkModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('Email is required');
      return;
    }
    if (isSignUp && !name) {
      setError('Full name is required for registration');
      return;
    }

    setIsLoading(true);
    if (isSignUp) {
      dispatch(registerUserThunk({ email, fullName: name, role: 'patient', password: 'password', section: 'Quick Patient Portal' }))
        .unwrap()
        .then(() => {
          setIsLoading(false);
          dispatch(triggerToast(`Welcome, ${name}! Account created successfully.`, 'success'));
          onClose();
          setEmail('');
          setName('');
        })
        .catch((err) => {
          setIsLoading(false);
          if (err && (err.toLowerCase() === email.toLowerCase() || err.toLowerCase().includes('exists') || err.toLowerCase().includes('registered'))) {
            setError('An account with this email already exists. Please sign in instead.');
          } else {
            setError(err || 'Registration failed');
          }
          if (isDuplicateErrorMessage(err)) {
            dispatch(
              showDuplicatePopup(
                buildDuplicateConflictPayload({
                  section: 'Quick Patient Portal',
                  value: email,
                  message: err || 'An account with this email already exists. Please sign in instead.'
                })
              )
            );
          }
        });

    } else {
      dispatch(loginUserThunk({ email, password: 'password' }))
        .unwrap()
        .then((res) => {
          setIsLoading(false);
          dispatch(triggerToast(`Welcome back, ${res.fullName || email.split('@')[0]}!`, 'success'));
          onClose();
          setEmail('');
          setName('');
        })
        .catch((err) => {
          setIsLoading(false);
          setError(err || 'Authentication failed. Make sure email exists.');
        });
    }
  };

  const handleSocialLogin = (socialEmail, socialName) => {
    setIsLoading(true);
    setError('');
    // Try to register first. If registration fails (e.g. user exists), proceed to login.
    dispatch(registerUserThunk({ email: socialEmail, fullName: socialName, role: 'patient', password: 'password' }))
      .unwrap()
      .then(() => {
        setIsLoading(false);
        dispatch(triggerToast(`Welcome, ${socialName}!`, 'success'));
        onClose();
      })
      .catch(() => {
        // If registration fails (likely because user exists), just log them in
        dispatch(loginUserThunk({ email: socialEmail, password: 'password' }))
          .unwrap()
          .then(() => {
            setIsLoading(false);
            dispatch(triggerToast(`Welcome back, ${socialName}!`, 'success'));
            onClose();
          })
          .catch((err) => {
            setIsLoading(false);
            setError(err || 'Social login failed');
          });
      });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 transition-all text-slate-900 dark:text-slate-100">
        
        {/* Top Header Panel */}
        <div className="bg-slate-50 dark:bg-slate-950/70 px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-extrabold text-lg shadow-sm">
              M+
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">Clerk Patient Portal</h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bold">Secured & Sandbox Mode</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Body Form */}
        <div className="p-6">
          {/* Tab Selector */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl mb-6 border border-slate-200/50 dark:border-slate-800">
            <button
              onClick={() => { setIsSignUp(false); setError(''); }}
              className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${!isSignUp ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsSignUp(true); setError(''); }}
              className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${isSignUp ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alice Johnson"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@example.com"
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 p-2.5 rounded-lg border border-rose-200 dark:border-rose-500/20">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-emerald-700/20 text-xs transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  {isSignUp ? 'Create Clerk Account' : 'Continue with Sandbox'}
                </>
              )}
            </button>
          </form>

          {/* Social Logins simulation */}
          <div className="mt-6">
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
              <span className="flex-shrink mx-4 text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-widest">Or Social Login</span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <button
                type="button"
                onClick={() => handleSocialLogin('google.user@example.com', 'Google User')}
                className="flex items-center justify-center gap-2 py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5.04c1.74 0 3.3.6 4.53 1.76l3.38-3.38C17.85 1.54 15.11 1 12 1 7.35 1 3.39 3.65 1.48 7.52l3.96 3.07C6.39 7.42 8.97 5.04 12 5.04z" />
                  <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.44c-.28 1.47-1.11 2.72-2.36 3.56l3.66 2.84c2.14-1.97 3.39-4.87 3.39-8.56z" />
                  <path fill="#FBBC05" d="M5.44 14.48c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28L1.48 6.85C.53 8.78 0 10.94 0 13.2s.53 4.42 1.48 6.35l3.96-3.07z" />
                  <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.92l-3.66-2.84c-1.1.74-2.51 1.18-4.3 1.18-3.03 0-5.61-2.38-6.52-5.55L1.48 15.94C3.39 19.81 7.35 23 12 23z" />
                </svg>
                Google
              </button>
              <button
                type="button"
                onClick={() => handleSocialLogin('apple.user@example.com', 'Apple User')}
                className="flex items-center justify-center gap-2 py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current text-slate-800 dark:text-white" viewBox="0 0 24 24">
                  <path d="M17.05 20.28c-.98.95-2.05 1.88-3.08 1.88-1.07 0-1.42-.65-2.64-.65-1.25 0-1.63.63-2.64.65-1.04.02-2.26-1.02-3.24-1.98-2-1.97-3.53-5.56-3.53-8.96 0-5.48 3.56-8.39 7.07-8.39 1.1 0 2.14.39 2.82.68.68.29 1.7.68 2.52.68.82 0 1.57-.34 2.21-.61.76-.32 1.96-.75 3.16-.75 2.89 0 5.17 1.95 6.07 4.54-5.32 2.22-4.47 9.09 1 11.23-1.08 2.76-3.02 5.56-4.91 5.56M15.97 3.17c1.3-1.57 2.18-3.76 1.94-5.94-1.89.08-4.18 1.26-5.54 2.85-1.18 1.37-2.21 3.59-1.93 5.72 2.11.16 4.23-1.06 5.53-2.63" />
                </svg>
                Apple ID
              </button>
            </div>
          </div>
        </div>

        {/* Info footer */}
        <div className="bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 p-4 text-center">
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            This auth flow uses simulated Clerk endpoints mapping active credentials directly to localized states.
          </p>
        </div>

      </div>
    </div>
  );
}
