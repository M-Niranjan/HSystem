import React from 'react';
import { Award, ShieldAlert, Award as Medal, Heart, Activity, BadgeCheck } from 'lucide-react';

export default function InfiniteMarquee() {
  const certifications = [
    { label: "Joint Commission Accredited", icon: ShieldAlert, color: "text-blue-600" },
    { label: "AMA Council Certified", icon: Award, color: "text-emerald-600" },
    { label: "Mayo Clinic Network Member", icon: Medal, color: "text-indigo-600" },
    { label: "FDA Approved Facility", icon: BadgeCheck, color: "text-teal-600" },
    { label: "Harvard Medical School Affiliate", icon: Heart, color: "text-rose-600" },
    { label: "ISO 9001 Health Standards", icon: Activity, color: "text-sky-600" },
  ];

  // Repeat the array to create seamless loop scrolling
  const listItems = [...certifications, ...certifications, ...certifications];

  return (
    <div className="w-full bg-[#F8FAFC] dark:bg-slate-900 py-6 overflow-hidden border-y border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 mb-2 flex justify-between items-center">
        <span className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-extrabold">Ecosystem Accreditations</span>
        <div className="h-px bg-slate-200 dark:bg-slate-800 flex-grow mx-4"></div>
        <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20">Verified Credentials</span>
      </div>
      <div className="relative flex overflow-x-hidden">
        <div className="animate-marquee flex gap-12 font-bold items-center py-2">
          {listItems.map((cert, index) => {
            const Icon = cert.icon;
            return (
              <div key={index} className="flex items-center gap-3 shrink-0 bg-white dark:bg-slate-950 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-md">
                <Icon className={`w-5 h-5 ${cert.color}`} />
                <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">{cert.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
