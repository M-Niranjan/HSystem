import React from 'react';
import { ShieldAlert, FileSearch, ServerCrash, Home, RefreshCw, ArrowLeft } from 'lucide-react';

export function NotFound404Page({ onGoHome, onGoBack }) {
  return (
    <div className="min-h-[calc(100dvh-80px)] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white/90 dark:bg-[#0c1324]/90 backdrop-blur-2xl border border-slate-200 dark:border-white/10 p-8 text-center space-y-5 shadow-2xl">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-sky-500/12 border border-sky-500/25 text-sky-600 dark:text-sky-400 flex items-center justify-center">
          <FileSearch className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <span className="text-[11px] font-black uppercase tracking-widest text-sky-600 dark:text-sky-400">
            Error 404 • Route Not Found
          </span>
          <h1 className="text-2xl font-black font-heading text-slate-900 dark:text-white">
            Page Not Available
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            The route you requested does not match an active MediCare+ portal or clinical module.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          {onGoBack && (
            <button
              type="button"
              onClick={onGoBack}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-200 dark:hover:bg-white/10 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome}
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/20 transition"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function Forbidden403Page({ title = 'Access Restricted', message, onGoHome }) {
  return (
    <div className="min-h-[calc(100dvh-80px)] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white/90 dark:bg-[#0c1324]/90 backdrop-blur-2xl border border-rose-500/25 p-8 text-center space-y-5 shadow-2xl">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/12 border border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <span className="text-[11px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">
            Error 403 • Forbidden
          </span>
          <h1 className="text-2xl font-black font-heading text-slate-900 dark:text-white">{title}</h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {message || 'Your active security clearance does not permit access to this tenant module.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoHome}
          className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/20 transition"
        >
          <Home className="w-4 h-4" />
          <span>Return to Authorized Workspace</span>
        </button>
      </div>
    </div>
  );
}

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#070b14]">
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-rose-500/30 p-8 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center">
              <ServerCrash className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <span className="text-[11px] font-black uppercase tracking-widest text-rose-500">
                Error 500 • Safe Recovery
              </span>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                Workspace Encountered an Issue
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {this.state.errorMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                if (this.props.onReset) this.props.onReset();
                else window.location.href = '/';
              }}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Clean Workspace</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function DashboardLoadingSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6 animate-in fade-in duration-200">
      <div className="h-24 rounded-3xl skeleton-shimmer border border-slate-200/80 dark:border-white/10" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl skeleton-shimmer border border-slate-200/80 dark:border-white/10 p-4 flex flex-col justify-between">
            <div className="h-3 w-20 rounded bg-slate-300/40 dark:bg-white/10" />
            <div className="h-7 w-24 rounded-lg bg-slate-300/50 dark:bg-white/15" />
          </div>
        ))}
      </div>
      <div className="h-72 rounded-3xl skeleton-shimmer border border-slate-200/80 dark:border-white/10 p-5 space-y-3">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="h-11 rounded-2xl bg-slate-200/50 dark:bg-white/[0.06]" />
        ))}
      </div>
    </div>
  );
}

export function DataTableSkeleton({ rows = 5 }) {
  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 p-5 space-y-3">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/10">
        <div className="h-5 w-44 rounded-lg skeleton-shimmer" />
        <div className="h-8 w-28 rounded-xl skeleton-shimmer" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 rounded-2xl skeleton-shimmer" />
      ))}
    </div>
  );
}
