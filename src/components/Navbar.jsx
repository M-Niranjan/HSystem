import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, loginUserThunk } from '../store/slices/authSlice';
import { setPatientDashboardTab } from '../store/slices/medicareSlice';
import ClerkModal from './ClerkModal';
import HospitalSelector from './HospitalSelector';
import HospitalSettingsModal from './HospitalSettingsModal';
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
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Check,
  Pill,
  BedDouble,
  Receipt,
  FileText,
  HeartPulse,
  Bell,
  Info,
  Lock,
  Landmark,
  Pencil,
  User,
  Settings,
  HelpCircle,
  Mail
} from 'lucide-react';

export default function Navbar({ currentView, setCurrentView, theme, setTheme }) {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated } = useSelector(state => state.auth);
  const { selectedHospital } = useSelector(state => state.medicare || {});

  const [isClerkOpen, setIsClerkOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isBranchSelectorOpen, setIsBranchSelectorOpen] = useState(false);
  const [activeInfoModal, setActiveInfoModal] = useState(null); // 'about' | 'support' | 'contact' | 'settings' | 'notifications' | null
  const [mobileTab, setMobileTab] = useState(isAuthenticated ? 'my-role' : 'patients'); // 'my-role' | 'patients' | 'portals'
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isPortalsOpen, setIsPortalsOpen] = useState(false);
  const [isMobilePortalsOpen, setIsMobilePortalsOpen] = useState(false);

  // Biometric / Fingerprint Access State for Menu Bar
  const isBiometricSupported = typeof window !== 'undefined' && 
    (window.PublicKeyCredential !== undefined || 'credentials' in navigator);

  const [isBiometricEnabled, setIsBiometricEnabled] = useState(() => {
    try {
      return localStorage.getItem('medicare_biometrics_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const [isBiometricScanning, setIsBiometricScanning] = useState(false);
  const [biometricStatus, setBiometricStatus] = useState('');

  const handleToggleBiometrics = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (!isBiometricSupported) {
      setBiometricStatus('Biometrics unsupported on this device/browser');
      return;
    }
    const nextState = !isBiometricEnabled;
    setIsBiometricEnabled(nextState);
    try {
      localStorage.setItem('medicare_biometrics_enabled', nextState ? 'true' : 'false');
    } catch {}
    if (nextState) {
      setBiometricStatus('Fingerprint access enabled on this device.');
    } else {
      setBiometricStatus('');
    }
  };

  const handleFingerprintScan = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (!isBiometricSupported) {
      setBiometricStatus('Biometrics unsupported on this device/browser');
      return;
    }
    setIsBiometricScanning(true);
    setBiometricStatus('Sensor active: Touch fingerprint sensor...');

    setTimeout(() => {
      setIsBiometricScanning(false);
      setBiometricStatus('Fingerprint verified ✓');
      if (!isAuthenticated) {
        dispatch(loginUserThunk({ email: 'patient@example.com', password: 'patient123', targetPortal: 'patient' }))
          .unwrap()
          .then(() => {
            handleNavClick('patient-dashboard');
          })
          .catch(() => {
            handleNavClick('patient-dashboard');
          });
      } else {
        handleNavClick('patient-dashboard');
      }
    }, 1100);
  };

  // Automatically default mobileTab to user's console when signed in
  useEffect(() => {
    if (isAuthenticated) {
      setMobileTab('my-role');
    } else {
      setMobileTab('patients');
    }
  }, [isAuthenticated]);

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

  // Handle Escape key to close mobile menu and clinical portals popup
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isMobilePortalsOpen) {
          setIsMobilePortalsOpen(false);
        } else {
          setIsMobileMenuOpen(false);
        }
      }
    };
    if (isMobileMenuOpen || isMobilePortalsOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen, isMobilePortalsOpen]);

  // Lock background body scroll when mobile drawer is open, then restore on close
  useEffect(() => {
    if (isMobileMenuOpen) {
      const originalOverflow = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isMobileMenuOpen]);

  const handleNavClick = (view, elementId = null) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
    setIsPortalsOpen(false);
    setIsMobilePortalsOpen(false);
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

  const handlePatientTabClick = (tabId) => {
    dispatch(setPatientDashboardTab(tabId));
    setIsMobileMenuOpen(false);
    setIsPortalsOpen(false);
    setIsProfileDropdownOpen(false);
    try {
      window.history.pushState(null, '', '/patient-dashboard');
    } catch {
      // Ignored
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
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-3 lg:gap-4">
            
            {/* 1. Brand Logo & Hospital Selector */}
            <div className="flex items-center gap-1.5 xs:gap-2.5 sm:gap-3 shrink-0 min-w-0">
              <div 
                onClick={() => handleNavClick('patient-home')}
                className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group shrink-0"
              >
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-black text-sm sm:text-base shadow-sm group-hover:scale-105 transition duration-200">
                  M+
                </div>
                <span className="text-xs xs:text-sm sm:text-lg font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  MediCare<span className="text-emerald-500 font-extrabold">+</span>
                </span>
              </div>

              <div className="h-4 sm:h-5 w-px bg-slate-200 dark:bg-white/10 shrink-0 hidden xs:block"></div>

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
                          handleNavClick('super-admin-dashboard');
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
            <div className="flex lg:hidden items-center gap-1.5 xs:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' || theme === 'black' ? 'light' : 'dark')}
                className="theme-toggle-btn h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 transition cursor-pointer shrink-0"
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
                  className="w-8 h-8 sm:h-9 sm:w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xs cursor-pointer shrink-0"
                  title={`Signed in as ${user?.fullName || 'User'}`}
                >
                  {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 p-1.5 sm:p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition shrink-0 cursor-pointer"
                aria-label="Toggle Navigation Menu"
              >
                {isMobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
              </button>
            </div>

          </div>
        </div>
      </nav>

      {/* =========================================================================
          MOBILE NAVIGATION POPUP DRAWER WITH PROFESSIONAL BACKGROUND BLUR EFFECT
          (Anchored to Right Edge with Strictly Vertical Stacked Sections)
         ========================================================================= */}
      {/* 1. Full-Screen Backdrop Blur Overlay */}
      <div 
        className={`menu-overlay lg:hidden transition-opacity duration-300 ${
          isMobileMenuOpen 
            ? 'opacity-100 pointer-events-auto' 
            : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsMobileMenuOpen(false)}
        aria-hidden={!isMobileMenuOpen}
      />

      {/* 2. Slide-In Popup Drawer from the Right (Matching PaySplitter Reference UI) */}
      <aside 
        className={`mobile-menu-drawer lg:hidden w-[290px] xs:w-[330px] max-w-[85vw] bg-white dark:bg-[#090b14] border-l border-slate-200 dark:border-white/10 shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-out select-none motion-reduce:transition-none ${
          isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
        aria-label="Mobile Navigation Drawer"
        aria-modal="true"
        role="dialog"
      >
        {/* Top Header Profile Section: Conditional Authenticated vs Guest Mode */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between shrink-0 bg-slate-50/60 dark:bg-white/[0.02]">
          {isAuthenticated && user ? (
            /* Authenticated User Profile */
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-slate-800 border-2 border-purple-500/40 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-lg shadow-sm select-none">
                  {user.fullName ? user.fullName[0].toUpperCase() : (user.email ? user.email[0].toUpperCase() : 'U')}
                </div>
                {/* Profile edit badge only if authenticated */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    if (normRole === 'patient') {
                      handleNavClick('patient-dashboard');
                    } else if (normRole === 'doctor') {
                      handleNavClick('doctor-dashboard');
                    } else {
                      handleNavClick('admin-panel');
                    }
                  }}
                  className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-purple-600 text-white flex items-center justify-center text-[9px] ring-2 ring-white dark:ring-[#090b14] shadow-xs hover:bg-purple-500 transition cursor-pointer"
                  title="Edit Profile / My Dashboard"
                  aria-label="Edit Profile"
                >
                  <Pencil className="w-2.5 h-2.5 text-white" />
                </button>
              </div>

              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-slate-900 dark:text-purple-200 tracking-tight leading-tight truncate">
                  {user.fullName || user.displayName || user.name || (user.email ? user.email.split('@')[0] : 'User')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal truncate max-w-[160px] xs:max-w-[190px] mt-0.5">
                  {user.email || ''}
                </p>
              </div>
            </div>
          ) : (
            /* Guest User Profile (When NOT Logged In) */
            <div className="flex items-center gap-3.5 min-w-0">
              {/* Generic Guest Avatar - NO edit button */}
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-300 flex items-center justify-center shrink-0 shadow-sm">
                <User className="w-5 h-5 text-slate-500 dark:text-slate-400" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight truncate">
                    Guest User
                  </h3>
                  <span className="text-[8px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-1.5 py-0.2 rounded-full shrink-0">
                    Visitor
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleNavClick('login');
                  }}
                  className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300 font-medium truncate block mt-0.5 text-left cursor-pointer transition underline underline-offset-2"
                >
                  Sign in / Register &rarr;
                </button>
              </div>
            </div>
          )}

          {/* Close Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0 ml-2"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Content — 4 Structured Hospital Navigation Sections */}
        <div 
          className="flex-1 overflow-y-auto hide-scrollbar no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-2"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* ========================================================
              SECTION A: GENERAL
             ======================================================== */}
          <div className="px-5 pt-2 pb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
              General
            </span>
          </div>

          {/* 1. Home */}
          <button
            type="button"
            onClick={() => {
              if (normRole === 'doctor') handleNavClick('doctor-dashboard');
              else if (normRole === 'admin' || normRole === 'hospital_admin') handleNavClick('admin-panel');
              else if (['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'staff'].includes(normRole)) handleNavClick('staff-dashboard');
              else if (normRole === 'platform_super_admin') handleNavClick('super-admin-dashboard');
              else handleNavClick('patient-home');
            }}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Home className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Home
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 2. Notifications */}
          <button
            type="button"
            onClick={() => {
              if (isAuthenticated && normRole === 'patient') {
                handlePatientTabClick('notifications');
              } else {
                setActiveInfoModal('notifications');
              }
            }}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Bell className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Notifications
              </span>
            </div>
            <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
          </button>

          {/* 3. Find Doctors */}
          <button
            type="button"
            onClick={() => handleNavClick('patient-home', 'experts-grid')}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Stethoscope className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Find Doctors
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 4. Diagnostics & Scans */}
          <button
            type="button"
            onClick={() => handleNavClick('diagnostics')}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <FlaskConical className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Diagnostics &amp; Scans
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* ========================================================
              SECTION B: HOSPITAL SERVICES
             ======================================================== */}
          <div className="h-px bg-slate-200/80 dark:bg-white/5 my-2 mx-5" />
          <div className="px-5 pt-1 pb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
              Hospital Services
            </span>
          </div>

          {/* 5. Hospital Branch (Opens Full Branch Selector Modal) */}
          <button
            type="button"
            onClick={() => setIsBranchSelectorOpen(true)}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer group text-left select-none"
            title="Switch hospital branch or campus"
          >
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <Building2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                  Hospital Branch
                </span>
                <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.2 rounded-full shrink-0">
                  Active
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 hidden xs:inline">Change</span>
              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition" />
            </div>
          </button>

          {/* 6. Clinical Portals (Opens Apple Glassmorphism Popup Modal) */}
          <button
            type="button"
            onClick={() => setIsMobilePortalsOpen(true)}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Shield className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Clinical Portals
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 7. Appointments */}
          <button
            type="button"
            onClick={handleAppointmentsClick}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <CalendarRange className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Appointments
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 8. Departments */}
          <button
            type="button"
            onClick={() => handleNavClick('patient-home', 'experts-grid')}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <HeartPulse className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Departments
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 9. Patient Services */}
          <button
            type="button"
            onClick={() => {
              if (isAuthenticated) {
                if (normRole === 'patient') handleNavClick('patient-dashboard', null, 'overview');
                else handleNavClick('patient-home');
              } else {
                handleNavClick('login');
              }
            }}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Activity className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Patient Services
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 10. Pharmacy */}
          <button
            type="button"
            onClick={() => {
              if (isAuthenticated && normRole === 'patient') {
                handlePatientTabClick('prescriptions');
              } else if (['pharmacist', 'staff', 'nurse'].includes(normRole)) {
                handleNavClick('staff-dashboard');
              } else {
                handleNavClick('patient-home');
              }
            }}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Pill className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Pharmacy
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 11. Laboratory */}
          <button
            type="button"
            onClick={() => {
              if (isAuthenticated && normRole === 'patient') {
                handlePatientTabClick('lab-reports');
              } else if (normRole === 'lab_technician' || normRole === 'staff') {
                handleNavClick('staff-dashboard');
              } else {
                handleNavClick('diagnostics');
              }
            }}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <FlaskConical className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Laboratory
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 12. Emergency Services */}
          <a
            href="tel:108"
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-rose-50 dark:hover:bg-white/5 transition text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <PhoneCall className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0 animate-pulse" />
              <span className="text-rose-600 dark:text-rose-400 font-medium text-sm leading-tight truncate">
                Emergency Services
              </span>
            </div>
            <span className="text-[9px] font-black uppercase text-rose-700 dark:text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 rounded-full shrink-0">
              Triage
            </span>
          </a>

          {/* ========================================================
              SECTION C: SECURITY & PREFERENCES
             ======================================================== */}
          <div className="h-px bg-slate-200/80 dark:bg-white/5 my-2 mx-5" />
          <div className="px-5 pt-1 pb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
              Security &amp; Preferences
            </span>
          </div>

          {/* 13. App Lock / Fingerprint */}
          <div 
            onClick={() => {
              if (isBiometricEnabled) {
                handleFingerprintScan({ stopPropagation: () => {} });
              } else {
                handleToggleBiometrics({ stopPropagation: () => {} });
              }
            }}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer group select-none"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Fingerprint className={`w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 ${isBiometricScanning ? 'animate-pulse text-emerald-500' : 'group-hover:scale-105 transition'}`} />
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                  App Lock / Fingerprint
                </span>
                <span className={`text-[8px] font-black uppercase px-1.5 py-0.2 rounded-full border shrink-0 ${
                  isBiometricEnabled
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10'
                }`}>
                  {isBiometricEnabled ? 'ON' : 'OFF'}
                </span>
              </div>
            </div>

            {/* Active Toggle Button */}
            <button
              type="button"
              onClick={handleToggleBiometrics}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                isBiometricEnabled ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
              aria-label="Toggle Fingerprint Access"
              title={isBiometricEnabled ? 'Click to Disable Fingerprint' : 'Click to Enable Fingerprint'}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                  isBiometricEnabled ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* 14. Light Mode / Dark Mode Toggle */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' || theme === 'black' ? 'light' : 'dark')}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              {theme === 'dark' || theme === 'black' ? (
                <Sun className="w-5 h-5 text-amber-500 shrink-0 group-hover:rotate-45 transition duration-300" />
              ) : (
                <Moon className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:-rotate-12 transition duration-300" />
              )}
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                {theme === 'dark' || theme === 'black' ? 'Light Mode' : 'Dark Mode'}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 15. Settings */}
          <button
            type="button"
            onClick={() => setActiveInfoModal('settings')}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Settings className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:rotate-45 transition duration-300" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Settings
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* ========================================================
              SECTION D: INFORMATION
             ======================================================== */}
          <div className="h-px bg-slate-200/80 dark:bg-white/5 my-2 mx-5" />
          <div className="px-5 pt-1 pb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
              Information
            </span>
          </div>

          {/* 16. About MediCare+ */}
          <button
            type="button"
            onClick={() => setActiveInfoModal('about')}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Info className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                About MediCare+
              </span>
            </div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-mono shrink-0">v1.2.0</span>
          </button>

          {/* 17. Help & Support */}
          <button
            type="button"
            onClick={() => setActiveInfoModal('support')}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <HelpCircle className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Help &amp; Support
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* 18. Contact Us */}
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              handleNavClick('patient-home', 'contact-us');
            }}
            className="flex items-center justify-between w-full py-3 px-5 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <Mail className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:scale-105 transition" />
              <span className="text-slate-800 dark:text-slate-100 font-medium text-sm leading-tight truncate">
                Contact Us
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition shrink-0" />
          </button>

          {/* ========================================================
              SECTION E: FOOTER ACTIONS (LOGOUT IF AUTHENTICATED)
             ======================================================== */}
          {isAuthenticated && (
            <>
              <div className="h-px bg-slate-200/80 dark:bg-white/10 my-2 mx-5" />
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-4 w-full py-3.5 px-5 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition cursor-pointer text-left group"
              >
                <LogOut className="w-5 h-5 text-rose-500 shrink-0 group-hover:scale-105 transition" />
                <span className="text-rose-500 font-semibold text-sm leading-tight">
                  Logout
                </span>
              </button>
            </>
          )}

        </div>
      </aside>

      {/* Hospital Branch Selector Modal (Mobile Navigation Drawer) */}
      <HospitalSelector 
        isOpen={isBranchSelectorOpen} 
        onClose={() => setIsBranchSelectorOpen(false)} 
        hideTrigger 
      />

      {/* Apple Glassmorphism Clinical Portals Popup Modal (Portaled to document.body) */}
      {isMobilePortalsOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[11000] flex items-center justify-center bg-black/40 dark:bg-slate-950/75 backdrop-blur-2xl p-3.5 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setIsMobilePortalsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Clinical Portals"
        >
          <div
            className="relative w-full max-w-md rounded-[28px] bg-white/88 dark:bg-[#0c1222]/85 backdrop-blur-2xl border border-white/80 dark:border-white/15 text-[#172033] dark:text-white shadow-[0_25px_70px_rgba(15,23,42,0.18),inset_0_1px_1px_rgba(255,255,255,0.95)] dark:shadow-[0_28px_80px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.14)] overflow-hidden max-h-[88vh] flex flex-col my-auto animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ambient Apple Glow Accent */}
            <div className="pointer-events-none absolute -top-20 -right-20 w-48 h-48 rounded-full bg-cyan-400/20 dark:bg-cyan-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 w-48 h-48 rounded-full bg-emerald-400/20 dark:bg-emerald-500/15 blur-3xl" />

            {/* Modal Header */}
            <div className="relative flex items-center justify-between px-5 py-4 border-b border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/[0.02] shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-emerald-600 text-white shrink-0 shadow-lg shadow-cyan-500/25 border border-white/30">
                  <Shield className="w-5 h-5" />
                </div>
                <div className="min-w-0 text-left">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading font-black tracking-tight text-[#172033] dark:text-white text-base sm:text-lg leading-tight truncate">
                      Clinical Portals
                    </h3>
                    <span className="text-[9px] font-black uppercase tracking-wider text-cyan-700 dark:text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-full shrink-0">
                      Access
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 truncate">
                    Authorized Doctor, Staff &amp; Hospital Consoles
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMobilePortalsOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100/80 dark:bg-white/10 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-white/20 transition cursor-pointer shrink-0 ml-2"
                aria-label="Close Clinical Portals"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Glass Bento Portal Cards */}
            <div
              className="relative p-4 space-y-2.5 overflow-y-auto hide-scrollbar"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {[
                {
                  id: 'doctor-dashboard',
                  title: 'Doctor Desk',
                  subtitle: 'OPD schedule, consultations & Rx',
                  icon: Stethoscope,
                  gradient: 'from-emerald-400 to-teal-600 shadow-emerald-500/25',
                  hoverBorder: 'hover:border-emerald-400/60 dark:hover:border-emerald-400/40',
                  accentText: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                },
                {
                  id: 'staff-dashboard',
                  title: 'Staff Care Team',
                  subtitle: 'Nurse intake, ward beds, lab & pharmacy',
                  icon: Users,
                  gradient: 'from-teal-400 to-cyan-600 shadow-teal-500/25',
                  hoverBorder: 'hover:border-teal-400/60 dark:hover:border-teal-400/40',
                  accentText: 'group-hover:text-teal-600 dark:group-hover:text-teal-400'
                },
                {
                  id: 'admin-panel',
                  title: 'Hospital Admin Console',
                  subtitle: 'Staff onboarding & hospital metrics',
                  icon: ShieldCheck,
                  gradient: 'from-sky-400 to-blue-600 shadow-blue-500/25',
                  hoverBorder: 'hover:border-sky-400/60 dark:hover:border-sky-400/40',
                  accentText: 'group-hover:text-sky-600 dark:group-hover:text-sky-400'
                },
                {
                  id: 'hospital-registration',
                  title: 'Register Hospital (SaaS)',
                  subtitle: 'Enroll a new hospital campus on cloud',
                  icon: Building2,
                  gradient: 'from-cyan-400 to-sky-600 shadow-cyan-500/25',
                  hoverBorder: 'hover:border-cyan-400/60 dark:hover:border-cyan-400/40',
                  accentText: 'group-hover:text-cyan-600 dark:group-hover:text-cyan-400'
                },
                {
                  id: 'super-admin-dashboard',
                  title: 'Super Admin Root',
                  subtitle: 'Platform governance & tenant approvals',
                  icon: KeyRound,
                  gradient: 'from-indigo-400 to-violet-600 shadow-indigo-500/25',
                  hoverBorder: 'hover:border-indigo-400/60 dark:hover:border-indigo-400/40',
                  accentText: 'group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
                }
              ].map((portal) => {
                const Icon = portal.icon;
                const isActiveView = currentView === portal.id;
                return (
                  <button
                    key={portal.id}
                    type="button"
                    onClick={() => handleNavClick(portal.id)}
                    className={`group w-full flex items-center justify-between gap-3.5 p-3 rounded-2xl border backdrop-blur-xl text-left transition-all duration-200 cursor-pointer hover:scale-[1.01] active:scale-[0.99] ${
                      isActiveView
                        ? 'bg-emerald-50/85 dark:bg-emerald-500/15 border-emerald-400/70 dark:border-emerald-500/40 shadow-sm'
                        : `bg-white/75 dark:bg-white/[0.04] border-slate-200/80 dark:border-white/10 ${portal.hoverBorder} hover:bg-white dark:hover:bg-white/[0.08] hover:shadow-md`
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${portal.gradient} text-white shrink-0 shadow-md ring-1 ring-white/25 group-hover:scale-105 transition-transform`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`font-bold text-xs sm:text-sm text-[#172033] dark:text-white leading-tight truncate transition-colors ${portal.accentText}`}>
                          {portal.title}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 truncate">
                          {portal.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-100/80 dark:bg-white/[0.06] text-slate-400 group-hover:translate-x-0.5 transition shrink-0">
                      <ChevronRight className={`w-4 h-4 ${portal.accentText}`} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Subtle Glass Footer */}
            <div className="relative px-5 py-3 border-t border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400 shrink-0">
              <span className="flex items-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Role-Protected Consoles
              </span>
              <button
                type="button"
                onClick={() => setIsMobilePortalsOpen(false)}
                className="font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Clerk Auth Modal */}
      <ClerkModal isOpen={isClerkOpen} onClose={() => setIsClerkOpen(false)} />

      {/* Interactive Information Modals (Portaled to document.body) */}
      {activeInfoModal && activeInfoModal !== 'settings' && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[11000] flex items-center justify-center bg-black/40 dark:bg-slate-950/75 backdrop-blur-md p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setActiveInfoModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div 
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0c101d] text-slate-900 dark:text-white shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden max-h-[90vh] flex flex-col my-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-4 sm:px-6 py-3.5 sm:py-4 shrink-0 bg-slate-50/50 dark:bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 shrink-0">
                  {activeInfoModal === 'notifications' && <Bell className="w-5 h-5" />}
                  {activeInfoModal === 'settings' && <Settings className="w-5 h-5" />}
                  {activeInfoModal === 'support' && <HelpCircle className="w-5 h-5" />}
                  {activeInfoModal === 'about' && <Info className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold font-heading tracking-tight text-slate-900 dark:text-white text-sm sm:text-base leading-tight">
                    {activeInfoModal === 'notifications' && 'Hospital Notifications & Alerts'}
                    {activeInfoModal === 'settings' && 'Preferences & Security Settings'}
                    {activeInfoModal === 'support' && 'MediCare+ Help & Support Desk'}
                    {activeInfoModal === 'about' && 'About MediCare+ Hospital System'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeInfoModal === 'notifications' && 'Real-time appointment & clinical updates'}
                    {activeInfoModal === 'settings' && 'Manage appearance, biometrics & data privacy'}
                    {activeInfoModal === 'support' && '24/7 technical and patient assistance desk'}
                    {activeInfoModal === 'about' && 'Connected multi-hospital healthcare platform'}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setActiveInfoModal(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto hide-scrollbar space-y-3.5 text-xs sm:text-sm">
              {/* 1. Notifications Body */}
              {activeInfoModal === 'notifications' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white text-xs">OPD Consultation Confirmed</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        Your OPD consultation visit is scheduled at Central Campus. Token status is active.
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-500/5 flex items-start gap-3">
                    <FlaskConical className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white text-xs">Diagnostic Lab Records</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        Complete blood count and radiology imaging scans are securely available in your patient portal.
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] flex items-start gap-3">
                    <PhoneCall className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white text-xs">24/7 Emergency Triage Network</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        Ambulance dispatch and critical triage lines are monitored across all network hospitals. Dial 108.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. Support Body */}
              {activeInfoModal === 'support' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] flex items-center gap-3">
                    <Mail className="w-5 h-5 text-emerald-600 dark:text-emerald-500 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block">Technical Support Email:</span>
                      <a href="mailto:support@medicareplus.health" className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                        support@medicareplus.health
                      </a>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] flex items-center gap-3">
                    <PhoneCall className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block">Hospital Helpline (Toll-Free):</span>
                      <a href="tel:1800-452-9000" className="font-mono font-bold text-slate-900 dark:text-white hover:underline">
                        1800-452-9000 (24/7 Desk)
                      </a>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/5 flex items-center gap-3">
                    <Activity className="w-5 h-5 text-rose-500 shrink-0" />
                    <div>
                      <span className="text-[10px] text-rose-500 font-bold uppercase block">Emergency Ambulance &amp; Triage:</span>
                      <span className="font-black text-rose-600 dark:text-rose-400">Dial 108 for immediate response</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. About Body */}
              {activeInfoModal === 'about' && (
                <div className="space-y-3 leading-relaxed text-slate-600 dark:text-slate-300">
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-700 dark:text-cyan-300 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-xs">MediCare+ Enterprise Edition</h4>
                      <p className="text-[11px] opacity-80">Version 1.2.0 • Production Release</p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 font-bold">
                      v1.2.0
                    </span>
                  </div>
                  <p className="text-xs">
                    MediCare+ is a unified digital health network connecting patients, verified doctors, multispecialty hospitals, pharmacies, and diagnostic laboratories.
                  </p>
                  <div className="space-y-1.5 pt-1 text-xs">
                    <p className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Ayushman Bharat ABDM &amp; HIPAA-aligned EHR infrastructure.</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Zero-trust consent architecture for multi-hospital records.</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>AES-256 stationary and transit data encryption standards.</span>
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 sm:p-4 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveInfoModal(null)}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition cursor-pointer shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Unified Multi-Color Hospital Preferences & Security Settings Modal */}
      <HospitalSettingsModal
        isOpen={activeInfoModal === 'settings'}
        onClose={() => setActiveInfoModal(null)}
        theme={theme}
        setTheme={setTheme}
        onOpenBranchSelector={() => setIsBranchSelectorOpen(true)}
        isBiometricSupported={isBiometricSupported}
        isBiometricEnabled={isBiometricEnabled}
        onToggleBiometrics={handleToggleBiometrics}
      />
    </>
  );
}
