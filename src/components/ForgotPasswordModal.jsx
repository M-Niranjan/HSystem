import React, { useState, useEffect } from 'react';
import { auth } from '../utils/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { X, Mail, KeyRound, CheckCircle2, AlertCircle, Loader2, ExternalLink } from 'lucide-react';
import { addNotification } from '../utils/notifications';

export default function ForgotPasswordModal({ isOpen, onClose, defaultEmail = '' }) {
  const [email, setEmail] = useState(defaultEmail);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (defaultEmail) {
      setEmail(defaultEmail);
    }
  }, [defaultEmail]);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setMessage(`Password reset email sent to ${trimmedEmail}. Please check your inbox and spam folders.`);
      addNotification({
        title: 'Password Reset Dispatched',
        message: `Password recovery email sent to ${trimmedEmail}. Check Inbox or Spam.`,
        type: 'info',
        channel: 'Email Security'
      });
    } catch (err) {
      console.error('Firebase password reset error:', err);
      let friendlyError = 'Failed to send password reset email. Please verify the email address.';
      if (err.code === 'auth/user-not-found') {
        friendlyError = 'No Firebase account was found with this email address. Check the spelling or contact support.';
      } else if (err.code === 'auth/invalid-email') {
        friendlyError = 'The email address format is invalid.';
      } else if (err.code === 'auth/too-many-requests') {
        friendlyError = 'Too many reset attempts right now. Please wait a few minutes before retrying.';
      } else if (err.code === 'auth/operation-not-allowed') {
        friendlyError = 'Email password reset is disabled in authentication settings. Use Email Support below.';
      } else if (err.code === 'auth/invalid-api-key' || err.code === 'auth/app-deleted') {
        friendlyError = 'Email reset service configuration is unavailable in this environment. Contact Support via email below.';
      } else if (err.code === 'auth/network-request-failed') {
        friendlyError = 'Network connection unavailable for sending reset emails. Reconnect to the internet and retry, or contact Support below.';
      }
      setError(friendlyError);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 text-slate-900 dark:text-white shadow-2xl space-y-6">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-left space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
            <KeyRound className="w-6 h-6" />
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Reset Password</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Enter your registered hospital or account email. Firebase will send you a secure verification link to reset your credentials.
          </p>
        </div>

        {/* Feedback alerts */}
        {message && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start gap-3 text-left">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium leading-relaxed">
              {message}
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl space-y-2.5 text-left">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-700 dark:text-rose-300 font-medium leading-relaxed">
                {error}
              </div>
            </div>
            <div className="pl-8">
              <a
                href={`mailto:support@medicareplus.health?subject=${encodeURIComponent('Password Reset Assistance')}&body=${encodeURIComponent(`Account Email: ${email || 'Not entered'}\nIssue: ${error}`)}`}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-300 hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Support Desk</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleResetPassword} className="space-y-4 text-left">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              Account Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="doctor@medicare.com or patient@example.com"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500 transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-teal-900/30"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <span>Send Reset Link</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
