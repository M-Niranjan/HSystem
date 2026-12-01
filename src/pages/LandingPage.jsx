import React from 'react';
import { ShieldAlert, HeartPulse, Stethoscope, BedDouble, Pill, FlaskConical, Truck, ChevronRight } from 'lucide-react';

export default function LandingPage({ onEnterPortal }) {
  const hospitalFeatures = [
    { name: "Admin Terminal", desc: "Combined statistics, staff directories, and RBAC console permissions.", icon: ShieldAlert, color: "text-blue-500 bg-blue-50 border-blue-100 dark:bg-blue-950/50 dark:border-blue-800/50" },
    { name: "Doctor Portal", desc: "Interactive client queue, clinical prescriptions pad, and lab test requisitions.", icon: Stethoscope, color: "text-emerald-500 bg-emerald-50 border-emerald-100 dark:bg-emerald-950/50 dark:border-emerald-800/50" },
    { name: "Patient Portal", desc: "Selectable scheduling slots, Stripe payments, and prescription logs.", icon: HeartPulse, color: "text-teal-500 bg-teal-50 border-teal-100 dark:bg-teal-950/50 dark:border-teal-800/50" },
    { name: "Intake desk", desc: "Patient registries, ward bed check-ins, and room allocations.", icon: BedDouble, color: "text-indigo-500 bg-indigo-50 border-indigo-100 dark:bg-indigo-950/50 dark:border-indigo-800/50" },
    { name: "Pharmacy Inventory", desc: "Medicines stock tracking, low stock limit triggers, and retail price logs.", icon: Pill, color: "text-purple-500 bg-purple-50 border-purple-100 dark:bg-purple-950/50 dark:border-purple-800/50" },
    { name: "Diagnostics Lab", desc: "Requisitions tracker, lab result upload forms, and patient logs.", icon: FlaskConical, color: "text-amber-500 bg-amber-50 border-amber-100 dark:bg-amber-950/50 dark:border-amber-800/50" },
    { name: "Trauma Emergency", desc: "ICU bed occupancy trackers, ambulance dispatches, and emergency cases.", icon: Truck, color: "text-rose-500 bg-rose-50 border-rose-100 dark:bg-rose-950/50 dark:border-rose-800/50" }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">
      
      {/* Navbar Banner */}
      <nav className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 h-16 px-6 flex items-center justify-between sticky top-0 z-35 shadow-sm transition-colors">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold text-lg shadow-md">
            S+
          </div>
          <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
            Smart Hospital
          </span>
        </div>
        
        <button
          onClick={onEnterPortal}
          className="rounded-xl bg-slate-900 hover:bg-emerald-600 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 font-bold px-4 py-2 text-xs shadow transition duration-200 flex items-center gap-1"
        >
          <span>Access Portal Consoles</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </nav>

      {/* Hero Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-[#070b14] text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 py-16 sm:py-24 px-6 text-center shadow-xs dark:shadow-inner transition-colors">
        <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-3xl filter -z-10 w-96 h-96 m-auto"></div>
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mx-auto">
            ⚡ Secure MERN Stack Environment
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight text-slate-900 dark:text-white">
            Integrated Hospital <span className="text-emerald-600 dark:text-emerald-400">Management Dashboard</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl mx-auto">
            A secure full-stack medical environment supporting secure JSONWebTokens (JWT), granular role-based access controllers (RBAC), database persistence, and individual portals for patients, clinicians, lab tech crews, emergency ambulances, and pharmacy catalog stocks.
          </p>
          <div className="pt-4">
            <button
              onClick={onEnterPortal}
              className="bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold py-3.5 px-8 rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Initialize Role Session</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Modules Catalog */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16 space-y-10">
        <div className="text-center space-y-2">
          <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">Modules Architecture</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Operational Consoles & Wing Modules</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Audit separate dashboards customized specifically for staff duties, clinical operations, and check-in workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
          {hospitalFeatures.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div key={idx} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 hover:shadow-lg transition flex gap-4">
                <div className={`p-3 rounded-2xl border ${feat.color} shrink-0 h-11 w-11 flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-800 dark:text-white text-xs leading-none">{feat.name}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sandbox guide */}
      <section className="bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-12 text-slate-600 dark:text-slate-400 text-xs text-center px-6 transition-colors">
        <div className="max-w-xl mx-auto space-y-2.5">
          <p className="font-bold text-slate-800 dark:text-slate-300">Sandbox Testing Environment</p>
          <p className="leading-relaxed text-slate-600 dark:text-slate-400">
            The project starts automatically in full-stack mode, connecting to MongoDB locally. If MongoDB is not active on port 27017, the server launches in a simulated sandbox database mode, maintaining 100% interactivity right inside your browser session.
          </p>
        </div>
      </section>

    </div>
  );
}
