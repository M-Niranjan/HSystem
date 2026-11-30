import React from 'react';

export default function MetricCard({ title, value, icon: Icon, color = 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/30', trend = null }) {
  return (
    <div className="bg-white dark:bg-slate-900/90 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between hover:border-slate-300 dark:hover:border-slate-700 transition duration-150">
      <div className="space-y-1.5 text-left">
        <p className="apple-eyebrow text-slate-500 dark:text-slate-400">{title}</p>
        <h3 className="text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white leading-none">{value}</h3>
        {trend && (
          <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1 tabular-nums">
            <span>↑</span>
            <span>{trend} this month</span>
          </p>
        )}
      </div>

      <div className={`p-3 rounded-xl border ${color} shrink-0`}>
        <Icon className="w-5.5 h-5.5" />
      </div>
    </div>
  );
}
