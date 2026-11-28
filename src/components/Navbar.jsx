import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import ClerkModal from './ClerkModal';
import { Menu, X, LogOut, ChevronDown, Stethoscope, Shield, User, Users, Sun, Moon, Sparkles } from 'lucide-react';

export default function Navbar({ currentView, setCurrentView, theme, setTheme }) {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated } = useSelector(state => state.auth);

  const [isClerkOpen, setIsClerkOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const handleNavClick = (view, elementId = null) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);

    try {
      const path = view === 'patient-home' ? '/' : `/${view}`;
      window.history.pushState(null, '', path);
    } catch (_e) {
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
    if (isAuthenticated && role === 'patient') {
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

  return (
    <>
      <nav className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            
            {/* Logo */}
            <div 
              onClick={() => handleNavClick('patient-home')}
              className="flex items-center gap-2 cursor-pointer group"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold text-lg shadow-md group-hover:scale-105 transition duration-200">
                M+
              </div>
              <span className="text-lg font-black tracking-tight text-slate-900">
                MediCare<span className="text-emerald-600 font-extrabold">+</span>
              </span>
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-6">
              <button
                onClick={() => handleNavClick('patient-home')}
                className={`text-xs font-bold uppercase tracking-wider transition ${currentView === 'patient-home' ? 'text-emerald-600' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Home
              </button>
              <button
                onClick={() => handleNavClick('patient-home', 'experts-grid')}
                className="text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900 transition"
              >
                Doctors
              </button>
              <button
                onClick={() => handleNavClick('diagnostics')}
                className={`text-xs font-bold uppercase tracking-wider transition ${currentView === 'diagnostics' ? 'text-emerald-600' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Services
              </button>
              <button
                onClick={handleAppointmentsClick}
                className={`text-xs font-bold uppercase tracking-wider transition ${currentView === 'my-appointments' ? 'text-emerald-600' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Appointments
              </button>
              <button
                onClick={() => handleNavClick('patient-home', 'contact-us')}
                className="text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900 transition"
              >
                Contact
              </button>
            </div>

            {/* Action Buttons */}
            <div className="hidden md:flex items-center gap-4">
              
              {/* Doctor Portal access */}
              <button
                onClick={() => handleNavClick('doctor-dashboard')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                Doctor Portal
              </button>

              {/* Staff Portal access */}
              <button
                onClick={() => handleNavClick('staff-dashboard')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-teal-600" />
                Staff Portal
              </button>

              {/* Admin Panel access */}
              <button
                onClick={() => handleNavClick('admin-panel')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-blue-600" />
                Admin Panel
              </button>

              {/* Theme Toggle Button */}
              <button
                onClick={() => setTheme(theme === 'dark' ? 'black' : 'dark')}
                className="theme-toggle-btn p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition cursor-pointer flex items-center justify-center"
                title={`Active Theme: ${theme === 'dark' ? 'Sage-Green' : 'OLED Black'}`}
              >
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-slate-700 fill-slate-700/10" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 fill-amber-500/10" />
                )}
              </button>

              <div className="h-4 w-px bg-slate-200"></div>

              {/* Patient Clerk Auth Badge */}
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                    className="flex items-center gap-2 rounded-xl bg-slate-50 p-1.5 pr-3 hover:bg-slate-100 transition border border-slate-100"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center font-bold text-xs">
                      {user?.fullName ? user.fullName[0] : ''}
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] font-bold text-slate-800 leading-tight truncate max-w-[80px]">
                        {user?.fullName || ''}
                      </p>
                      <p className="text-[8px] text-slate-400 font-extrabold uppercase tracking-wide">{role}</p>
                    </div>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>

                  {isProfileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white p-1.5 shadow-xl border border-slate-100">
                      <div className="px-3 py-2 border-b border-slate-100">
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Signed In As</p>
                        <p className="text-xs font-bold text-slate-700 truncate">{user?.email || ''}</p>
                      </div>
                      <button
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 transition mt-1"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => handleNavClick('login')}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 text-xs shadow transition cursor-pointer"
                >
                  Patient Login
                </button>
              )}

            </div>

            {/* Mobile menu toggle */}
            <div className="flex md:hidden items-center gap-3">
              {/* Mobile Theme Toggle */}
              <button
                onClick={() => setTheme(theme === 'dark' ? 'black' : 'dark')}
                className="theme-toggle-btn p-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition cursor-pointer flex items-center justify-center"
              >
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-slate-700 fill-slate-700/10" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 fill-amber-500/10" />
                )}
              </button>

              {isAuthenticated && (
                <div 
                  onClick={handleAppointmentsClick}
                  className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xs cursor-pointer"
                >
                  {user?.fullName ? user.fullName[0] : ''}
                </div>
              )}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 transition"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>

          </div>
        </div>

        {/* Mobile menu drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white p-4 space-y-3 shadow-xl">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleNavClick('patient-home')}
                className="flex items-center justify-center py-2.5 rounded-lg bg-slate-50 text-xs font-bold text-slate-700"
              >
                Home
              </button>
              <button
                onClick={() => handleNavClick('patient-home', 'experts-grid')}
                className="flex items-center justify-center py-2.5 rounded-lg bg-slate-50 text-xs font-bold text-slate-700"
              >
                Doctors Grid
              </button>
              <button
                onClick={() => handleNavClick('diagnostics')}
                className="flex items-center justify-center py-2.5 rounded-lg bg-slate-50 text-xs font-bold text-slate-700"
              >
                Diagnostics
              </button>
              <button
                onClick={handleAppointmentsClick}
                className="flex items-center justify-center py-2.5 rounded-lg bg-slate-50 text-xs font-bold text-slate-700"
              >
                My Bookings
              </button>
            </div>

            <div className="border-t border-slate-100 my-2"></div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => handleNavClick('doctor-dashboard')}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
              >
                <Stethoscope className="w-4 h-4 text-emerald-600" />
                Doctor Portal
              </button>
              <button
                onClick={() => handleNavClick('staff-dashboard')}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
              >
                <Users className="w-4 h-4 text-teal-600" />
                Staff Portal
              </button>
              <button
                onClick={() => handleNavClick('admin-panel')}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
              >
                <Shield className="w-4 h-4 text-blue-600" />
                Admin Panel
              </button>
            </div>

            <div className="border-t border-slate-100 my-2"></div>

            {isAuthenticated ? (
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm">
                    {user?.fullName ? user.fullName[0] : ''}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{user?.fullName || ''}</h4>
                    <p className="text-[9px] text-slate-400 font-extrabold uppercase">{user?.email || ''}</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="p-2 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleNavClick('login');
                }}
                className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs text-center shadow-lg cursor-pointer"
              >
                Patient Login
              </button>
            )}
          </div>
        )}
      </nav>

      {/* Clerk Auth Modal */}
      <ClerkModal isOpen={isClerkOpen} onClose={() => setIsClerkOpen(false)} />
    </>
  );
}
