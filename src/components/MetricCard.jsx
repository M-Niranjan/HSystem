import React from 'react';

export default function MetricCard({ title, value, icon: Icon, color = 'bg-emerald-50 text-emerald-600 border-emerald-100', trend = null }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between hover:border-slate-300 transition duration-150">
      <div className="space-y-2 text-left">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{title}</p>
        <h3 className="text-2xl font-black text-slate-900 leading-none">{value}</h3>
        {trend && (
          <p className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5 mt-1">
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
