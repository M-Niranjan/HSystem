import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import ClerkModal from './ClerkModal';
import HospitalSelector from './HospitalSelector';
import SuperAdminLoginModal from './SuperAdminLoginModal';
import { 
  Menu, 
  X, 
  LogOut, 
  ChevronDown, 
  Stethoscope, 
  Shield, 
  Users, 
  Sun, 
  Moon, 
  Building2, 
  KeyRound,
  ArrowRight,
  Sparkles,
  Activity,
  Home,
  FlaskConical,
  CalendarRange,
  PhoneCall,
  Fingerprint,
  ChevronRight,
  ShieldCheck,
  Check
} from 'lucide-react';

export default function Navbar({ currentView, setCurrentView, theme, setTheme }) {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated } = useSelector(state => state.auth);

  const [isClerkOpen, setIsClerkOpen] = useState(false);
  const [isSuperAdminOpen, setIsSuperAdminOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('patients'); // 'patients' | 'portals'
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isPortalsOpen, setIsPortalsOpen] = useState(false);

  const profileRef = useRef(null);
  const portalsRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileDropdownOpen(false);
      }
      if (portalsRef.current && !portalsRef.current.contains(e.target)) {
        setIsPortalsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (view, elementId = null) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
    setIsPortalsOpen(false);
    setIsProfileDropdownOpen(false);

    try {
      const path = view === 'patient-home' ? '/' : `/${view}`;
      window.history.pushState(null, '', path);
    } catch {
      // Ignored in sandboxed/iframe contexts
    }

    if (elementId) {
      setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const handleAppointmentsClick = () => {
    setIsMobileMenuOpen(false);
    const normRole = (role || '').toLowerCase();
    if (isAuthenticated && normRole === 'patient') {
      setCurrentView('my-appointments');
    } else {
      setCurrentView('login');
    }
  };

  const handleSignOut = () => {
    dispatch(logout());
    setIsProfileDropdownOpen(false);
    setCurrentView('patient-home');
  };

  const normRole = (role || '').toLowerCase();

  return (
    <>
      <nav className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#070b14]/95 backdrop-blur-md transition-colors">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3 lg:gap-4">
            
            {/* 1. Brand Logo & Hospital Selector */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <div 
                onClick={() => handleNavClick('patient-home')}
                className="flex items-center gap-2 cursor-pointer group shrink-0"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-black text-base shadow-sm group-hover:scale-105 transition duration-200">
                  M+
                </div>
                <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  MediCare<span className="text-emerald-500 font-extrabold">+</span>
                </span>
              </div>

              <div className="h-5 w-px bg-slate-200 dark:bg-white/10 shrink-0 hidden sm:block"></div>

              {/* Hospital Branch Selector */}
              <HospitalSelector compact />
            </div>

            {/* 2. Primary Navigation Links (Dead Centered on Desktop) */}
            <div className="hidden lg:flex items-center justify-center gap-1 xl:gap-2 flex-1 mx-2">
              <button
                type="button"
                onClick={() => handleNavClick('patient-home')}
                className={`h-9 px-3.5 flex items-center rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                  currentView === 'patient-home' 
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-black' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('patient-home', 'experts-grid')}
                className="h-9 px-3.5 flex items-center rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
              >
                Doctors
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('diagnostics')}
                className={`h-9 px-3.5 flex items-center rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                  currentView === 'diagnostics' 
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-black' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                Services
              </button>
              <button
                type="button"
                onClick={handleAppointmentsClick}
                className={`h-9 px-3.5 flex items-center rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                  currentView === 'my-appointments' 
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-black' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                Appointments
              </button>
              {isAuthenticated && normRole === 'patient' && (
                <button
                  type="button"
                  onClick={() => handleNavClick('patient-dashboard')}
                  className={`h-9 px-3.5 flex items-center gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                    currentView === 'patient-dashboard' 
                      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-black' 
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Health Record</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNavClick('hospital-registration')}
                className={`h-9 px-3.5 flex items-center rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                  currentView === 'hospital-registration' 
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-black' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                Join SaaS
              </button>
            </div>

            {/* 3. Action Controls & Portals */}
            <div className="hidden lg:flex items-center justify-end gap-2 shrink-0">
              
              {/* Unified Portals Dropdown */}
              <div className="relative" ref={portalsRef}>
                <button
                  type="button"
                  onClick={() => setIsPortalsOpen(!isPortalsOpen)}
                  className={`flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-bold transition cursor-pointer shrink-0 ${
                    isPortalsOpen
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Clinical & Staff Portals"
                >
                  <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="whitespace-nowrap">Portals</span>
                  <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isPortalsOpen ? 'rotate-180' : ''}`} />
                </button>

                {isPortalsOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#0c1222] p-2 shadow-2xl border border-slate-200 dark:border-slate-800 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Clinical & Management Access</p>
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                    </div>
                    
                    <div className="p-1 space-y-1">
                      {/* Doctor Portal */}
                      <button
                        type="button"
                        onClick={() => { setIsPortalsOpen(false); handleNavClick('doctor-dashboard'); }}
                        className="flex items-center gap-3 w-full p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition text-left cursor-pointer group"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition shrink-0">
                          <Stethoscope className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                            <span>Doctor Portal</span>
                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition text-emerald-500" />
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">Consultations, schedule & patient care</div>
                        </div>
                      </button>

                      {/* Staff Portal */}
                      <button
                        type="button"
                        onClick={() => { setIsPortalsOpen(false); handleNavClick('staff-dashboard'); }}
                        className="flex items-center gap-3 w-full p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition text-left cursor-pointer group"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 group-hover:scale-105 transition shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                            <span>Staff Portal</span>
                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition text-teal-500" />
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">Nurse, Reception, Lab & Pharmacy</div>
                        </div>
                      </button>

                      {/* Hospital Admin Panel */}
                      <button
                        type="button"
                        onClick={() => { setIsPortalsOpen(false); handleNavClick('admin-panel'); }}
                        className="flex items-center gap-3 w-full p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition text-left cursor-pointer group"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:scale-105 transition shrink-0">
                          <Shield className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                            <span>Hospital Admin</span>
                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition text-blue-500" />
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">Staff onboarding & hospital resources</div>
                        </div>
                      </button>

                      <div className="border-t border-slate-100 dark:border-slate-800/80 my-1"></div>

                      {/* Super Admin Console */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsPortalsOpen(false);
                          if (normRole === 'platform_super_admin') {
                            handleNavClick('super-admin-dashboard');
                          } else {
                            setIsSuperAdminOpen(true);
                          }
                        }}
                        className="flex items-center gap-3 w-full p-2.5 rounded-xl hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 transition text-left cursor-pointer group"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition shrink-0">
                          <KeyRound className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                            <span>SaaS Root Console</span>
                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition text-indigo-500" />
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">Platform Super Admin governance</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Theme Toggle Button */}
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' || theme === 'black' ? 'light' : 'dark')}
                className="theme-toggle-btn h-9 w-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer shrink-0"
                title={theme === 'dark' || theme === 'black' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle Theme"
              >
                {theme === 'dark' || theme === 'black' ? (
                  <Sun className="w-4 h-4 text-amber-400 animate-in spin-in-180 duration-300" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700 animate-in spin-in-180 duration-300" />
                )}
              </button>

              <div className="h-5 w-px bg-slate-200 dark:bg-white/10 shrink-0"></div>

              {/* Patient Auth / Profile Badge */}
              {isAuthenticated ? (
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                    className="flex items-center gap-2 h-9 rounded-xl bg-slate-50 dark:bg-slate-900/90 px-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-slate-200 dark:border-white/10 cursor-pointer shrink-0"
                  >
                    <div className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xs shrink-0">
                      {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
                    </div>
                    <div className="text-left leading-none hidden xl:block max-w-[85px] truncate">
                      <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
                        {user?.fullName || 'User'}
                      </p>
                      <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wide truncate mt-0.5">
                        {role || 'Patient'}
                      </p>
                    </div>
                    <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>

                  {/* Fully Opaque Solid Dropdown */}
                  {isProfileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-slate-950 p-2 shadow-2xl border border-slate-200 dark:border-slate-800 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Signed in as</p>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{user?.fullName || ''}</p>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{user?.email || ''}</p>
                        {user?.globalPatientId && (
                          <span className="mt-1 inline-block px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[9px] font-bold">
                            {user.globalPatientId}
                          </span>
                        )}
                      </div>
                      {normRole === 'patient' && (
                        <button
                          type="button"
                          onClick={() => { setIsProfileDropdownOpen(false); handleNavClick('patient-dashboard'); }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition mt-1 cursor-pointer"
                        >
                          <Activity className="w-4 h-4 text-emerald-500" />
                          <span>Health Records</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition mt-1 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNavClick('login')}
                  className="h-9 flex items-center rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Patient Login
                </button>
              )}
            </div>

            {/* 4. Mobile Menu Trigger */}
            <div className="flex lg:hidden items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' || theme === 'black' ? 'light' : 'dark')}
                className="theme-toggle-btn h-9 w-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 transition cursor-pointer shrink-0"
                title={theme === 'dark' || theme === 'black' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle Theme"
              >
                {theme === 'dark' || theme === 'black' ? (
                  <Sun className="w-4 h-4 text-amber-400 animate-in spin-in-180 duration-300" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700 animate-in spin-in-180 duration-300" />
                )}
              </button>

              {isAuthenticated && (
                <div 
                  onClick={handleAppointmentsClick}
                  className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xs cursor-pointer shrink-0"
                >
                  {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition shrink-0"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>

          </div>
        </div>

        {/* 5. Mobile Navigation Drawer — Concept 3: VisionOS Interactive Segmented Tabs */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#070b14]/95 backdrop-blur-xl p-4 space-y-4 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
            
            {/* Active Hospital Selector Pill */}
            <div className="flex items-center justify-between p-2 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/10 shadow-xs">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0 ring-4 ring-emerald-500/20 ml-1" />
                <HospitalSelector compact />
              </div>
              <span className="text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/20 shrink-0">
                Network Active
              </span>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200/60 dark:border-white/10 shadow-inner">
              <button
                type="button"
                onClick={() => setMobileTab('patients')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === 'patients'
                    ? 'bg-emerald-600 text-white font-black shadow-md shadow-emerald-600/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                Patients & Services
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('portals')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === 'portals'
                    ? 'bg-emerald-600 text-white font-black shadow-md shadow-emerald-600/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                Staff & Portals
              </button>
            </div>

            {/* TAB CONTENT: Patients & Services */}
            {mobileTab === 'patients' ? (
              <div className="space-y-3 animate-in fade-in zoom-in-95 duration-150">
                {/* 2x2 Squircle Micro-Cards Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleNavClick('patient-home')}
                    className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 hover:border-emerald-500/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all group cursor-pointer text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 flex items-center justify-center mb-2 group-hover:scale-110 transition duration-200 border border-cyan-500/20">
                      <Home className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">Home</span>
                    <span className="text-[10px] text-slate-400 font-medium">Main Portal</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('patient-home', 'experts-grid')}
                    className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 hover:border-emerald-500/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all group cursor-pointer text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-110 transition duration-200 border border-emerald-500/20">
                      <Stethoscope className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">Find Doctors</span>
                    <span className="text-[10px] text-slate-400 font-medium">Specialist OPD</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('diagnostics')}
                    className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 hover:border-emerald-500/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all group cursor-pointer text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 dark:text-teal-400 flex items-center justify-center mb-2 group-hover:scale-110 transition duration-200 border border-teal-500/20">
                      <FlaskConical className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">Diagnostics</span>
                    <span className="text-[10px] text-slate-400 font-medium">Lab & Scans</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAppointmentsClick}
                    className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 hover:border-emerald-500/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all group cursor-pointer text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 dark:text-amber-400 flex items-center justify-center mb-2 group-hover:scale-110 transition duration-200 border border-amber-500/20">
                      <CalendarRange className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">Bookings</span>
                    <span className="text-[10px] text-slate-400 font-medium">My Schedule</span>
                  </button>
                </div>

                {/* Hospital Highlights Card */}
                <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <a
                      href="tel:108"
                      className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold hover:underline"
                    >
                      <div className="w-6 h-6 rounded-lg bg-rose-500/15 flex items-center justify-center">
                        <PhoneCall className="w-3.5 h-3.5" />
                      </div>
                      <span>Emergency Hotline: <strong className="font-mono">108 / 24/7</strong></span>
                    </a>
                    <span className="text-[9px] font-black uppercase text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded">
                      Triage
                    </span>
                  </div>
                  <div className="h-px bg-slate-200/60 dark:bg-white/5" />
                  <button
                    type="button"
                    onClick={() => handleNavClick('patient-home', 'experts-grid')}
                    className="flex items-center justify-between w-full text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer"
                  >
                    <span>Book Specialist OPD Consultation</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>

                {/* Patient Auth / Profile CTA Card */}
                {isAuthenticated ? (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-sm shrink-0">
                          {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">{user?.fullName || ''}</h4>
                          <p className="text-[10px] text-slate-400 truncate">{user?.email || ''}</p>
                          {user?.globalPatientId && (
                            <span className="mt-0.5 inline-block text-[9px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              ID: {user.globalPatientId}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40 hover:bg-rose-100 transition shrink-0 cursor-pointer"
                        title="Sign Out"
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    </div>

                    {normRole === 'patient' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          handleNavClick('patient-dashboard');
                        }}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition cursor-pointer"
                      >
                        <Activity className="w-4 h-4" />
                        My Unified Health Records
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/20 dark:border-emerald-500/30 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                        <Fingerprint className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 dark:text-white">Patient Health Portal</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">Unified multi-hospital records & prescriptions</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleNavClick('login');
                      }}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs text-center shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <span>Sign In / Access Records</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* TAB CONTENT: Staff & Portals */
              <div className="space-y-3 animate-in fade-in zoom-in-95 duration-150">
                {/* Clinical Portals Group */}
                <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 p-2 space-y-1">
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 px-2 py-1">
                    Clinical Workstations
                  </p>

                  <button
                    type="button"
                    onClick={() => handleNavClick('doctor-dashboard')}
                    className="flex items-center justify-between w-full p-2.5 rounded-xl hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 transition text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition shrink-0 border border-emerald-500/20">
                        <Stethoscope className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Doctor Portal</p>
                        <p className="text-[10px] text-slate-400 truncate">OPD queue, digital Rx & history</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        Clinician
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('staff-dashboard')}
                    className="flex items-center justify-between w-full p-2.5 rounded-xl hover:bg-teal-50/60 dark:hover:bg-teal-950/30 transition text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center group-hover:scale-105 transition shrink-0 border border-teal-500/20">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Staff Portal</p>
                        <p className="text-[10px] text-slate-400 truncate">Nurse, intake, beds & lab desk</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
                        Care Team
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('admin-panel')}
                    className="flex items-center justify-between w-full p-2.5 rounded-xl hover:bg-blue-50/60 dark:hover:bg-blue-950/30 transition text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-105 transition shrink-0 border border-blue-500/20">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Hospital Admin</p>
                        <p className="text-[10px] text-slate-400 truncate">Staff onboarding & resources</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                        Admin
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
                    </div>
                  </button>
                </div>

                {/* Enterprise & SaaS Group */}
                <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 p-2 space-y-1">
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 px-2 py-1">
                    Enterprise & Platform
                  </p>

                  <button
                    type="button"
                    onClick={() => handleNavClick('hospital-registration')}
                    className="flex items-center justify-between w-full p-2.5 rounded-xl hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 transition text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition shrink-0 border border-emerald-500/20">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Register Hospital (SaaS)</p>
                        <p className="text-[10px] text-slate-400 truncate">Enroll new hospital branch</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        SaaS
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      if (normRole === 'platform_super_admin') {
                        handleNavClick('super-admin-dashboard');
                      } else {
                        setIsSuperAdminOpen(true);
                      }
                    }}
                    className="flex items-center justify-between w-full p-2.5 rounded-xl hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30 transition text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 transition shrink-0 border border-indigo-500/20">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">SaaS Root Console</p>
                        <p className="text-[10px] text-slate-400 truncate">Super Admin governance</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                        Root
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Clerk Auth Modal */}
      <ClerkModal isOpen={isClerkOpen} onClose={() => setIsClerkOpen(false)} />

      {/* Super Admin Root Login Modal */}
      <SuperAdminLoginModal isOpen={isSuperAdminOpen} onClose={() => setIsSuperAdminOpen(false)} />
    </>
  );
}
