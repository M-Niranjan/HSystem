import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Activity, Bell, Shield, Network } from 'lucide-react';
import axios from 'axios';
import { getApiUrl } from '../utils/api';

export default function Header() {
  const { user, role } = useSelector(state => state.auth);
  const [dbStatus, setDbStatus] = useState('Checking database...');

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
    <header className="bg-white border-b border-slate-200 h-16 px-6 flex items-center justify-between sticky top-0 z-30">
      
      {/* Title / Description */}
      <div className="text-left flex items-center gap-2">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">Smart Hospital Management System</h2>
        <span className="h-4 w-px bg-slate-200 hidden sm:block"></span>
        <span className="text-[10px] text-slate-400 font-semibold hidden sm:block">Console Terminal v1.0.0</span>
      </div>

      {/* Stats/Badges */}
      <div className="flex items-center gap-4">
        
        {/* Connection status */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-100 bg-slate-50 text-[10px] font-bold text-slate-600">
          <Network className="w-3.5 h-3.5 text-emerald-500" />
          <span>DB Status: </span>
          <span className={dbStatus.includes('Sandbox') ? 'text-amber-600 font-extrabold' : 'text-emerald-600 font-extrabold'}>
            {dbStatus}
          </span>
        </div>

        {/* System Alerts Bell */}
        <button className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition relative">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping"></span>
        </button>

        {/* User Card */}
        <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200">
          <div className="text-right hidden sm:block">
            <h4 className="text-xs font-bold text-slate-800 leading-tight">{user.fullName}</h4>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{role}</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center font-bold text-xs uppercase">
            {user.fullName[0]}
          </div>
        </div>

      </div>

    </header>
  );
}
