import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { Lock, Fingerprint, KeyRound, LogOut, ShieldCheck, AlertCircle } from 'lucide-react';
import { getApiUrl } from '../utils/api';
import { checkPlatformBiometricAvailability, verifyPasskeyInBrowser } from '../utils/webauthn';

const API_URL = getApiUrl();

export default function LockScreenOverlay({ isOpen, user, roleLabel, onUnlock, onSignOut }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [bioReady, setBioReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPassword('');
    setError('');
    checkPlatformBiometricAvailability().then(setBioReady);
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handlePasswordUnlock = async (e) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('sh_token');
      await axios.post(
        `${API_URL}/auth/verify-password`,
        { password },
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );
      setPassword('');
      onUnlock();
    } catch (err) {
      setError(err?.response?.data?.message || 'Incorrect password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeyUnlock = async () => {
    if (!user?.email) return;
    setLoading(true);
    setError('');
    try {
      const { data: options } = await axios.post(`${API_URL}/auth/webauthn/auth-options`, {
        email: user.email
      });
      const assertion = await verifyPasskeyInBrowser(options);
      await axios.post(`${API_URL}/auth/webauthn/auth-verify`, {
        email: user.email,
        ...assertion
      });
      onUnlock();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Passkey unlock unavailable. Use password.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Locked Dashboard Screen"
      className="fixed inset-0 z-[12000] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-2xl animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-3xl bg-white/95 dark:bg-[#0d1424]/95 border border-slate-200 dark:border-white/15 p-7 shadow-2xl space-y-5 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
            <ShieldCheck className="w-3 h-3" /> Session Locked • {roleLabel}
          </span>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {user?.fullName || 'Workspace User'}
          </h2>
          <p className="text-xs text-slate-500">{user?.email || ''}</p>
        </div>

        <form onSubmit={handlePasswordUnlock} className="space-y-3 text-left">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              Account Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password to unlock workspace"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
          >
            {loading ? 'Verifying...' : 'Unlock Workspace'}
          </button>
        </form>

        {bioReady && (
          <button
            type="button"
            disabled={loading}
            onClick={handlePasskeyUnlock}
            className="w-full py-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Fingerprint className="w-4 h-4" /> Unlock with Passkey / Biometrics
          </button>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-500 hover:underline cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Switch Account / Sign Out
        </button>
      </div>
    </div>,
    document.body
  );
}
