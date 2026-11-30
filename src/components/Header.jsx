import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Activity, Bell, Shield, Network, Menu } from 'lucide-react';
import axios from 'axios';
import { getApiUrl } from '../utils/api';

export default function Header({ onToggleMobileSidebar = () => {} }) {
  const { user, role } = useSelector(state => state.auth);
  const [dbStatus, setDbStatus] = useState('Checking...');

  useEffect(() => {
    // Hit base backend endpoint to inspect database connection type
    const rootUrl = getApiUrl().replace(/\/api\/?$/, '');
    axios.get(`${rootUrl}/`)
      .then((res) => {
        if (res.data?.database?.includes('MongoDB')) {
          setDbStatus('MongoDB Active');
        } else {
          setDbStatus('Sandbox Mode');
        }
      })
      .catch(() => {
        setDbStatus('Sandbox Mode');
      });
  }, []);

  if (!user) return null;

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 h-14 sm:h-16 px-3.5 sm:px-6 flex items-center justify-between sticky top-0 z-30 transition-colors shrink-0">
      
      {/* Left: Mobile Menu Toggle + Title / Description */}
      <div className="text-left flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="md:hidden p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer shrink-0"
          aria-label="Toggle navigation drawer"
          title="Open Menu"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <div className="min-w-0">
          <h2 className="text-xs sm:text-xs font-black font-heading uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
            Smart Hospital
          </h2>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold hidden xs:block truncate">
            Console Terminal v1.0.0
          </p>
        </div>
      </div>

      {/* Right: Badges, Alert Bell, User Profile */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        
        {/* Connection status (shown on md+ screens) */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300">
          <Network className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>DB: </span>
          <span className={dbStatus.includes('Sandbox') ? 'text-amber-600 dark:text-amber-400 font-extrabold' : 'text-emerald-600 dark:text-emerald-400 font-extrabold'}>
            {dbStatus}
          </span>
        </div>

        {/* System Alerts Bell */}
        <button 
          type="button"
          className="p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition relative cursor-pointer shrink-0"
          aria-label="System Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
        </button>

        {/* User Card */}
        <div className="flex items-center gap-2 sm:gap-2.5 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800 shrink-0">
          <div className="text-right hidden sm:block">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight truncate max-w-[120px]">{user.fullName}</h4>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider mt-0.5 truncate">{role}</p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs uppercase shrink-0">
            {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
          </div>
        </div>

      </div>

    </header>
  );
}
