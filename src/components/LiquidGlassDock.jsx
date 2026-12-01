import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  Stethoscope,
  FlaskConical,
  User
} from 'lucide-react';
import { setView, setPatientDashboardTab } from '../store/slices/medicareSlice';

export default function LiquidGlassDock({ currentView, theme }) {
  const dispatch = useDispatch();
  const { isAuthenticated, role } = useSelector((state) => state.auth);

  // Explicitly track active dock section ('home' | 'doctors' | 'services' | 'profile')
  const [selectedSection, setSelectedSection] = useState('home');
  const pendingSectionRef = useRef(null);

  const isDark = theme === 'dark' || theme === 'black';
  const normRole = (role || '').toLowerCase();

  const profileViews = [
    'patient-dashboard',
    'doctor-dashboard',
    'staff-dashboard',
    'admin-panel',
    'super-admin-dashboard'
  ];

  // Synchronize selectedSection cleanly whenever external view navigation happens
  useEffect(() => {
    if (pendingSectionRef.current) {
      setSelectedSection(pendingSectionRef.current);
      pendingSectionRef.current = null;
      return;
    }
    if (currentView === 'diagnostics') {
      setSelectedSection('services');
    } else if (currentView === 'doctor-profile') {
      setSelectedSection('doctors');
    } else if (profileViews.includes(currentView)) {
      setSelectedSection('profile');
    } else {
      setSelectedSection('home');
    }
  }, [currentView]);

  const navigateTo = (viewId, scrollTargetId = null, patientTab = null) => {
    if (patientTab) {
      dispatch(setPatientDashboardTab(patientTab));
    }
    dispatch(setView(viewId));
    try {
      const path = viewId === 'patient-home' ? '/' : `/${viewId}`;
      window.history.pushState(null, '', path);
    } catch {
      // Ignored in sandboxed iframes
    }
    if (scrollTargetId) {
      setTimeout(() => {
        const el = document.getElementById(scrollTargetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleHomeClick = () => {
    setSelectedSection('home');
    if (currentView === 'patient-home' || currentView === 'patient-portal') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigateTo('patient-home');
  };

  const handleDoctorsClick = () => {
    if (currentView !== 'patient-home' && currentView !== 'patient-portal') {
      pendingSectionRef.current = 'doctors';
    }
    setSelectedSection('doctors');
    navigateTo('patient-home', 'experts-grid');
  };

  const handleServicesClick = () => {
    setSelectedSection('services');
    navigateTo('diagnostics');
  };

  const handleProfileClick = () => {
    setSelectedSection('profile');
    if (!isAuthenticated) {
      navigateTo('login');
      return;
    }
    if (normRole === 'patient') {
      navigateTo('patient-dashboard', null, 'overview');
    } else if (normRole === 'doctor') {
      navigateTo('doctor-dashboard');
    } else if (normRole === 'admin' || normRole === 'hospital_admin') {
      navigateTo('admin-panel');
    } else if (normRole === 'platform_super_admin') {
      navigateTo('super-admin-dashboard');
    } else {
      navigateTo('staff-dashboard');
    }
  };

  const navItems = [
    {
      id: 'home',
      label: 'Home',
      icon: LayoutGrid,
      onClick: handleHomeClick,
      ariaLabel: 'Home Portal'
    },
    {
      id: 'doctors',
      label: 'Doctors',
      icon: Stethoscope,
      onClick: handleDoctorsClick,
      ariaLabel: 'Find Doctors'
    },
    {
      id: 'services',
      label: 'Services',
      icon: FlaskConical,
      onClick: handleServicesClick,
      ariaLabel: 'Diagnostics and Lab Services'
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: User,
      onClick: handleProfileClick,
      ariaLabel: isAuthenticated ? 'My Profile and Dashboard' : 'Sign In to Profile'
    }
  ];

  // Active tab index (0..3) drives the sliding Liquid Glass capsule smoothly
  const activeTabId = selectedSection;
  const activeIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activeTabId)
  );

  const isDoctorDesktopWorkspace = currentView === 'doctor-dashboard';

  return (
    <>
      {/* Floating Liquid Glass Pill Dock */}
      <nav
        aria-label="Quick Navigation Dock"
        className={`fixed left-1/2 -translate-x-1/2 z-40 bottom-[max(0.75rem,env(safe-area-inset-bottom))] w-[calc(100vw-1rem)] max-w-[360px] xs:max-w-[390px] sm:max-w-[420px] select-none transition-all duration-300 ${
          isDoctorDesktopWorkspace ? 'lg:hidden' : ''
        }`}
      >
        <div
          style={{
            boxShadow: isDark
              ? '0 14px 36px -4px var(--accent-glow, rgba(16, 185, 129, 0.32)), 0 0 24px -4px var(--accent-tint, rgba(16, 185, 129, 0.16)), 0 18px 45px rgba(0, 0, 0, 0.68), inset 0 1px 0 rgba(255, 255, 255, 0.16)'
              : '0 12px 32px -4px var(--accent-glow, rgba(16, 185, 129, 0.26)), 0 0 18px -4px var(--accent-tint, rgba(16, 185, 129, 0.14)), 0 14px 34px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.95)'
          }}
          className={`p-1.5 rounded-full backdrop-blur-2xl border transition-all duration-300 ${
            isDark
              ? 'bg-[#0b101d]/82 border-emerald-400/25'
              : 'bg-white/90 border-emerald-200/80'
          }`}
        >
          {/* Relative track enabling deterministic sliding across all 4 slots */}
          <div className="relative grid grid-cols-4 items-center">
            {/* Raised Liquid Glass Active Pill Selector */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{ x: `${activeIndex * 100}%` }}
              transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
              style={{
                boxShadow: isDark
                  ? '0 6px 20px -2px var(--accent-glow, rgba(16, 185, 129, 0.35)), inset 0 1px 1px rgba(255, 255, 255, 0.3)'
                  : '0 6px 18px -2px var(--accent-glow, rgba(16, 185, 129, 0.28)), inset 0 1px 1px rgba(255, 255, 255, 1)'
              }}
              className={`absolute inset-y-0 left-0 w-1/4 rounded-full pointer-events-none transition-colors duration-300 ${
                isDark
                  ? 'bg-gradient-to-b from-emerald-500/22 via-white/[0.12] to-white/[0.04] border border-emerald-400/35'
                  : 'bg-gradient-to-b from-cyan-50/95 to-emerald-50/95 border border-emerald-300/80'
              }`}
            />

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTabId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  aria-label={item.ariaLabel}
                  aria-current={isActive ? 'page' : undefined}
                  className="group relative z-10 flex flex-col items-center justify-center gap-1 py-2 px-1 xs:px-2 rounded-full transition-transform duration-150 active:scale-95 cursor-pointer min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                >
                  <div className="flex items-center justify-center">
                    <Icon
                      strokeWidth={isActive ? 2.3 : 1.85}
                      style={
                        isActive && isDark
                          ? { filter: 'drop-shadow(0 0 8px var(--accent-500, #10b981))' }
                          : undefined
                      }
                      className={`w-4.5 h-4.5 xs:w-5 xs:h-5 transition-colors duration-200 ${
                        isActive
                          ? isDark
                            ? 'text-white'
                            : 'text-teal-700'
                          : isDark
                            ? 'text-slate-400 group-hover:text-slate-200'
                            : 'text-[#64748B] group-hover:text-[#172033]'
                      }`}
                    />
                  </div>

                  <span
                    className={`text-[10px] xs:text-[11px] leading-none truncate max-w-full tracking-tight transition-colors duration-200 ${
                      isActive
                        ? isDark
                          ? 'text-white font-bold'
                          : 'text-[#172033] font-bold'
                        : isDark
                          ? 'text-slate-400 group-hover:text-slate-200 font-medium'
                          : 'text-[#64748B] group-hover:text-[#172033] font-medium'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
