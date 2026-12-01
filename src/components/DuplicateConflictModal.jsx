import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  X,
  Mail,
  KeyRound,
  Phone,
  ShieldAlert,
  Clock,
  Building2,
  IdCard,
  Pill,
  FlaskConical,
  Sparkles,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { clearDuplicatePopup, setView } from '../store/slices/medicareSlice';

const FieldBadgeIcon = ({ field = '' }) => {
  const lower = field.toLowerCase();
  if (lower.includes('password') && lower.includes('email')) return <ShieldAlert className="w-6 h-6" />;
  if (lower.includes('password')) return <KeyRound className="w-6 h-6" />;
  if (lower.includes('email')) return <Mail className="w-6 h-6" />;
  if (lower.includes('phone') || lower.includes('mobile')) return <Phone className="w-6 h-6" />;
  if (lower.includes('slot')) return <Clock className="w-6 h-6" />;
  if (lower.includes('hospital') || lower.includes('slug')) return <Building2 className="w-6 h-6" />;
  if (lower.includes('license') || lower.includes('registration') || lower.includes('employee')) {
    return <IdCard className="w-6 h-6" />;
  }
  if (lower.includes('medicine') || lower.includes('drug')) return <Pill className="w-6 h-6" />;
  if (lower.includes('diagnostic') || lower.includes('service')) return <FlaskConical className="w-6 h-6" />;
  return <ShieldAlert className="w-6 h-6" />;
};

export default function DuplicateConflictModal() {
  const dispatch = useDispatch();
  const duplicatePopup = useSelector((state) => state.medicare?.duplicatePopup);

  useEffect(() => {
    if (!duplicatePopup) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        dispatch(clearDuplicatePopup());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [duplicatePopup, dispatch]);

  if (!duplicatePopup || typeof document === 'undefined') return null;

  const {
    section = 'Validation Check',
    field = 'Unique Field',
    value = '',
    title = 'Already Exists',
    message = 'This record already exists in the system.',
    suggestion = 'Please update the highlighted value and try again.',
    primaryActionLabel = '',
    primaryActionType = ''
  } = duplicatePopup;

  const handleClose = () => {
    dispatch(clearDuplicatePopup());
  };

  const handlePrimaryAction = () => {
    dispatch(clearDuplicatePopup());
    if (primaryActionType === 'switch_to_login') {
      dispatch(setView('login'));
      try {
        window.history.pushState(null, '', '/login');
      } catch {
        // Safe in restricted contexts
      }
    } else if (primaryActionType === 'switch_to_admin') {
      dispatch(setView('admin-panel'));
    } else if (primaryActionType === 'switch_to_super_admin') {
      dispatch(setView('super-admin-dashboard'));
    } else if (primaryActionType === 'open_hospital_switcher') {
      window.dispatchEvent(new CustomEvent('medicare-open-hospital-selector'));
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-xl animate-fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-conflict-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-[28px] bg-white/88 dark:bg-[#0b1120]/88 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 dark:border-white/[0.14] shadow-[0_32px_90px_-15px_rgba(15,23,42,0.45),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_36px_100px_-15px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.16)] text-slate-900 dark:text-white transition-all"
      >
        {/* Top Ambient Conflict Aurora */}
        <div
          className="pointer-events-none absolute -top-24 -right-16 w-56 h-56 rounded-full blur-3xl opacity-35 dark:opacity-30"
          style={{ background: 'radial-gradient(circle, #f59e0b 0%, #f43f5e 55%, transparent 75%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-52 h-52 rounded-full blur-3xl opacity-20 dark:opacity-25"
          style={{ background: 'radial-gradient(circle, #38bdf8 0%, transparent 70%)' }}
        />

        {/* Specular Top Edge */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-500 opacity-90" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close duplicate warning"
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative p-6 sm:p-7 space-y-5 text-left">
          {/* Header Badge + Icon */}
          <div className="flex items-start gap-4 pr-8">
            <div className="w-13 h-13 shrink-0 rounded-2xl bg-gradient-to-br from-amber-500/20 via-rose-500/15 to-amber-500/10 border border-amber-500/35 dark:border-amber-400/30 text-amber-600 dark:text-amber-300 flex items-center justify-center shadow-[0_10px_25px_-6px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.4)]">
              <FieldBadgeIcon field={field} />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/12 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                <Sparkles className="w-3 h-3" />
                <span className="truncate max-w-[230px]">{section}</span>
              </div>

              <h3
                id="duplicate-conflict-title"
                className="text-lg sm:text-xl font-black font-heading tracking-tight text-slate-900 dark:text-white leading-snug"
              >
                {title}
              </h3>
            </div>
          </div>

          {/* Conflict Value Card */}
          <div className="p-4 rounded-2xl bg-slate-900/[0.04] dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.1] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Duplicate Field Detected
              </span>
              <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/25">
                {field}
              </span>
            </div>

            {value && (
              <div className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-white/10 font-mono text-xs font-bold text-slate-800 dark:text-amber-200 break-all">
                {value}
              </div>
            )}

            <p className="text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
              {message}
            </p>
          </div>

          {/* Helpful Per-Section Guidance */}
          <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-2xl bg-emerald-500/[0.08] dark:bg-emerald-500/[0.1] border border-emerald-500/20 text-left">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
              {suggestion}
            </p>
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            {primaryActionLabel && primaryActionType && (
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>{primaryActionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={handleClose}
              className={`py-3 px-5 rounded-2xl font-bold text-xs transition cursor-pointer ${
                primaryActionLabel
                  ? 'bg-slate-200/80 hover:bg-slate-300/80 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white'
                  : 'w-full bg-gradient-to-r from-slate-900 to-slate-800 dark:from-white dark:to-slate-200 hover:opacity-95 text-white dark:text-slate-900 shadow-lg'
              }`}
            >
              Got It, Update Details
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
