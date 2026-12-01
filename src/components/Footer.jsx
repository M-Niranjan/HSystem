import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Building2, PhoneCall, ShieldCheck, Activity, Stethoscope, 
  FlaskConical, CalendarRange, HeartPulse, Shield, Lock, 
  HelpCircle, FileText, CheckCircle2, X, Mail, Users, KeyRound,
  Pill, BedDouble, Receipt, Bell, Settings, User, ExternalLink,
  ChevronRight, Sparkles, MapPin, Phone, Trash2, AlertCircle
} from 'lucide-react';
import { setView, setPatientDashboardTab, triggerToast } from '../store/slices/medicareSlice';
import HospitalSettingsModal from './HospitalSettingsModal';
import HospitalSelector from './HospitalSelector';
import {
  getNotifications,
  markAllNotificationsRead,
  clearAllNotifications,
  requestNotificationPermission,
  formatNotificationTime
} from '../utils/notifications';

export default function Footer({ className = '', theme, setTheme }) {
  const dispatch = useDispatch();
  const { currentView, selectedHospital } = useSelector(state => state.medicare);
  const { user, role, isAuthenticated } = useSelector(state => state.auth);

  // Active functional modal states
  const [activeModal, setActiveModal] = useState(null); // 'privacy' | 'terms' | 'support' | 'contact' | 'notifications' | 'settings' | null
  const [isBranchOpen, setIsBranchOpen] = useState(false);
  const [localTheme, setLocalTheme] = useState(() => localStorage.getItem('sh_theme') || 'dark');
  const [notifications, setNotifications] = useState(() => getNotifications());
  const [pushPermission, setPushPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const activeTheme = theme || localTheme;
  const hospitalEmail = selectedHospital?.email || selectedHospital?.contactEmail || 'support@medicareplus.health';
  const hospitalPhone = selectedHospital?.phone || '1800-452-9000';
  const hospitalPhoneHref = `tel:${String(hospitalPhone).replace(/[^\d+]/g, '')}`;

  useEffect(() => {
    const syncNotifications = () => setNotifications(getNotifications());
    window.addEventListener('medicare-notifications-updated', syncNotifications);
    return () => window.removeEventListener('medicare-notifications-updated', syncNotifications);
  }, []);

  useEffect(() => {
    if (activeModal === 'notifications') {
      setNotifications(getNotifications());
    }
  }, [activeModal]);

  const normRole = (role || '').toLowerCase();

  const handleNavigate = (viewId, elementId = null, patientTab = null) => {
    if (patientTab) {
      dispatch(setPatientDashboardTab(patientTab));
    }
    dispatch(setView(viewId));

    try {
      const path = viewId === 'patient-home' ? '/' : `/${viewId}`;
      window.history.pushState(null, '', path);
    } catch {
      // Ignored
    }

    if (elementId) {
      setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleProfileClick = () => {
    if (!isAuthenticated) {
      handleNavigate('login');
      return;
    }
    if (normRole === 'patient') {
      handleNavigate('patient-dashboard', null, 'overview');
    } else if (normRole === 'doctor') {
      handleNavigate('doctor-dashboard');
    } else if (normRole === 'admin' || normRole === 'hospital_admin') {
      handleNavigate('admin-panel');
    } else if (normRole === 'platform_super_admin') {
      handleNavigate('super-admin-dashboard');
    } else {
      handleNavigate('staff-dashboard');
    }
  };

  const handleToggleTheme = () => {
    if (setTheme) {
      setTheme(activeTheme === 'dark' || activeTheme === 'black' ? 'light' : 'dark');
      return;
    }
    const newTheme = activeTheme === 'dark' || activeTheme === 'black' ? 'light' : 'dark';
    setLocalTheme(newTheme);
    localStorage.setItem('sh_theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark', 'black-theme');
      document.body.classList.remove('light-theme');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark', 'black-theme');
      document.body.classList.add('light-theme');
    }
  };

  return (
    <footer className={`w-full border-t border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#070b14]/95 text-slate-600 dark:text-slate-400 backdrop-blur-xl transition-colors select-none text-left ${className}`}>
      
      {/* =========================================================================
          FOUR ORGANIZED FOOTER SECTIONS
         ========================================================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          
          {/* -----------------------------------------------------------------------
              SECTION 1: BRAND & IDENTITY
             ----------------------------------------------------------------------- */}
          <div className="space-y-4">
            <div 
              onClick={() => handleNavigate('patient-home')}
              className="flex items-center gap-2.5 cursor-pointer group inline-flex"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-base shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition duration-200 shrink-0">
                M+
              </div>
              <div>
                <span className="text-xl font-black font-heading tracking-tight text-slate-900 dark:text-white leading-tight block">
                  MediCare<span className="text-emerald-500 font-extrabold">+</span>
                </span>
                <span className="apple-eyebrow text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">
                  Hospital Management System
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Enterprise healthcare network platform uniting clinical consultation records, digital e-prescriptions, diagnostic test orders, and multi-hospital patient data under one verified health profile.
            </p>

            {/* Compliance & Regulatory Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ABDM &amp; HIPAA Compliant
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/20 text-teal-700 dark:text-teal-300 text-[10px] font-bold">
                <Lock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                256-Bit SSL Encrypted
              </span>
            </div>

            {/* Copyright Note */}
            <div className="pt-2 text-[11px] text-slate-400">
              <p>&copy; {new Date().getFullYear()} MediCare+ Health Systems Inc.</p>
              <p className="text-[10px] text-slate-500">All rights reserved. Global Healthcare Standards.</p>
            </div>
          </div>

          {/* -----------------------------------------------------------------------
              SECTION 2: MAIN SECTIONS (DIRECT ACCESS - ROLE SCOPED)
             ----------------------------------------------------------------------- */}
          <div className="space-y-3">
            <h4 className="text-xs font-black font-heading uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              Main Sections (Direct Access)
            </h4>

            {/* Direct Access Links scoped by Role */}
            <ul className="space-y-2 text-xs">
              {/* Patient Role Links */}
              {(!isAuthenticated || normRole === 'patient') && (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'patient-home', null, 'overview')}
                      className={`hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left ${currentView === 'patient-dashboard' ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''}`}
                    >
                      <span>Dashboard &amp; Health Overview</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'patient-home', null, 'hospitals')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Hospitals Network</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('patient-home', 'experts-grid')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Doctors &amp; Specialists</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'login', null, 'appointments')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Appointments &amp; OPD</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'login', null, 'prescriptions')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Pharmacy &amp; Prescriptions</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'diagnostics', null, 'lab-reports')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Laboratory &amp; Scans</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'login', null, 'admissions')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Beds &amp; Admissions</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'login', null, 'payments')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Billing &amp; Payments</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate(isAuthenticated ? 'patient-dashboard' : 'login', null, 'emergency')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left text-rose-600 dark:text-rose-400 font-bold"
                    >
                      <span>Emergency Profile &amp; Card</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                </>
              )}

              {/* Doctor Role Links */}
              {isAuthenticated && normRole === 'doctor' && (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('doctor-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Doctor Workstation &amp; Queue</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('doctor-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Consultations &amp; Prescriptions</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('diagnostics')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Diagnostic Lab Catalog</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('patient-home', 'experts-grid')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Doctors Directory</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                </>
              )}

              {/* Hospital Admin Role Links */}
              {isAuthenticated && (normRole === 'admin' || normRole === 'hospital_admin') && (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('admin-panel')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Hospital Admin Console</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('admin-panel')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Staff Management</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('admin-panel')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Departments &amp; Services</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('admin-panel')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Appointments &amp; Rosters</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('admin-panel')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Diagnostic Catalog</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                </>
              )}

              {/* Staff Role Links (Nurse, Receptionist, Pharmacy, Lab, Emergency) */}
              {isAuthenticated && ['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'staff'].includes(normRole) && (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('staff-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Staff Intake &amp; Reception</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('staff-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Pharmacy Inventory</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('staff-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Diagnostic Lab Queue</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('staff-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Emergency Trauma Desk</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('staff-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Inpatient Bed Allocation</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                </>
              )}

              {/* Super Admin Role Links */}
              {isAuthenticated && normRole === 'platform_super_admin' && (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('super-admin-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>SaaS Root Dashboard</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('super-admin-dashboard')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Hospital Network Overview</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNavigate('hospital-registration')}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center justify-between w-full text-left"
                    >
                      <span>Enroll New Hospital (SaaS)</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* -----------------------------------------------------------------------
              SECTION 3: QUICK LINKS (SYSTEM & MODALS)
             ----------------------------------------------------------------------- */}
          <div className="space-y-3">
            <h4 className="text-xs font-black font-heading uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-teal-500" />
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={handleProfileClick}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center gap-2"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>My Profile {isAuthenticated ? `(${user?.fullName?.split(' ')[0] || 'Active'})` : '(Login)'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('notifications')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center gap-2"
                >
                  <Bell className="w-3.5 h-3.5 text-slate-400" />
                  <span>Notifications &amp; Alerts</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('settings')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>System Settings &amp; Theme</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('support')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center gap-2"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                  <span>Help &amp; Technical Support</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('contact')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center gap-2"
                >
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Contact Information</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('privacy')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center gap-2"
                >
                  <Shield className="w-3.5 h-3.5 text-slate-400" />
                  <span>Privacy Policy &amp; Consent</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('terms')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer flex items-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Terms &amp; Hospital Conditions</span>
                </button>
              </li>
            </ul>
          </div>

          {/* -----------------------------------------------------------------------
              SECTION 4: CONTACT INFORMATION & 24/7 EMERGENCY
             ----------------------------------------------------------------------- */}
          <div className="space-y-3">
            <h4 className="text-xs font-black font-heading uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <PhoneCall className="w-3.5 h-3.5 text-rose-500" />
              Contact Information
            </h4>
            
            {/* 24/7 Emergency Trauma Call Card */}
            <a
              href="tel:108"
              className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 hover:border-rose-400 transition block text-left group"
            >
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-xs mb-1">
                <PhoneCall className="w-4 h-4 group-hover:scale-110 transition shrink-0 animate-pulse" />
                <span>24/7 Emergency Trauma Hotline</span>
              </div>
              <div className="text-xl font-black text-rose-700 dark:text-rose-300 font-mono tracking-tight">
                108
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Immediate Ambulance Dispatch &amp; Code Red
              </p>
            </a>

            {/* Official Support Email */}
            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 space-y-1.5 text-xs">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Official Support Email:</span>
              <div className="flex items-center justify-between gap-2">
                <a 
                  href={`mailto:${hospitalEmail}`} 
                  className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1.5 min-w-0"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{hospitalEmail}</span>
                </a>
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(hospitalEmail)}&su=${encodeURIComponent('MediCare+ Support Inquiry')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/20 text-[10px] font-bold hover:bg-blue-500/20 transition shrink-0"
                >
                  Gmail
                </a>
              </div>
            </div>

            {/* Central Helpline Phone */}
            <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 space-y-1 text-xs">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Hospital Central Helpline:</span>
              <a 
                href={hospitalPhoneHref} 
                className="font-mono font-bold text-slate-800 dark:text-slate-200 hover:underline flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                <span>{hospitalPhone}</span>
              </a>
              <span className="text-[9px] text-slate-400 block">Available 08:00 AM – 09:00 PM IST</span>
            </div>

            {/* Dynamic Active Hospital Node Information */}
            <div className="pt-1 flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ring-4 ring-emerald-500/20 shrink-0 mt-1" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Active Hospital Branch:</span>
                <p className="font-bold text-slate-900 dark:text-white truncate">
                  {selectedHospital?.name || 'MediCare+ Central Hospital'}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {selectedHospital?.city ? `${selectedHospital.city}, ${selectedHospital.state || ''}` : 'Metropolis Health City'}
                </p>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* =========================================================================
          SUB-FOOTER BAR: COPYRIGHT & POLICIES
         ========================================================================= */}
      <div className="border-t border-slate-200/60 dark:border-white/5 bg-slate-50/50 dark:bg-slate-950/50 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>&copy; {new Date().getFullYear()} MediCare+ Health Systems Inc. All rights reserved.</span>
            <span className="hidden sm:inline">•</span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Production Release v1.2.0-LTS</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <button 
              onClick={() => setActiveModal('privacy')} 
              className="hover:underline hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              Privacy Policy
            </button>
            <span>•</span>
            <button 
              onClick={() => setActiveModal('terms')} 
              className="hover:underline hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              Terms of Use
            </button>
            <span>•</span>
            <button 
              onClick={() => setActiveModal('contact')} 
              className="hover:underline hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              Contact Us
            </button>
            <span>•</span>
            <button 
              onClick={() => setActiveModal('support')} 
              className="hover:underline hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              Help Support
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          INTERACTIVE FUNCTIONAL MODALS (Privacy, Terms, Support, Contact, Settings, Notifications)
         ========================================================================= */}
      
      {/* 1. Privacy Policy Modal */}
      {activeModal === 'privacy' && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl text-left space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Patient Privacy &amp; Data Consent Policy</h3>
                  <p className="text-[11px] text-slate-500">MediCare+ Global Identity Security Standards</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveModal(null)} 
                className="p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-3 leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                <strong>1. Unified Patient Identity (Global Patient ID):</strong> Each registered patient is assigned an immutable Global Patient ID (e.g., <code>MED-PAT-0001</code>). Medical records created across partner hospitals are referenced securely without duplicating patient profiles.
              </p>
              <p>
                <strong>2. Patient-Controlled Consent Architecture:</strong> Participating hospitals, physicians, and laboratories cannot inspect past medical histories from other hospitals without your explicit digital consent approval.
              </p>
              <p>
                <strong>3. Regulatory Compliance:</strong> MediCare+ aligns with Ayushman Bharat Digital Mission (ABDM) electronic health record standards and HIPAA data privacy requirements. All transit and stationary data is encrypted using 256-bit AES algorithms.
              </p>
              <p>
                <strong>4. Right to Revoke:</strong> Patients can review active consents and revoke record access from their Unified Patient Dashboard at any time.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer shadow-sm"
              >
                Acknowledge &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Terms of Service Modal */}
      {activeModal === 'terms' && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl text-left space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                  <FileText className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Terms of Service &amp; Hospital Governance</h3>
                  <p className="text-[11px] text-slate-500">Service level agreements for network members</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveModal(null)} 
                className="p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-3 leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                <strong>1. Platform Purpose:</strong> MediCare+ provides digital infrastructure for appointment booking, clinical consultation recording, laboratory findings reporting, and hospital management. Emergency services are managed directly by authorized medical responders.
              </p>
              <p>
                <strong>2. Authorized Practitioner Responsibility:</strong> Registered physicians and clinicians retain full statutory clinical liability for diagnoses, prescriptions, and medical decisions recorded through the Doctor Workstation.
              </p>
              <p>
                <strong>3. Multi-Hospital Operational Autonomy:</strong> Each hospital entity enrolled on the platform operates its own independent billing records, bed allocations, and operational staff directories.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition cursor-pointer shadow-sm"
              >
                Accept &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Help Desk & Support Modal */}
      {activeModal === 'support' && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="w-full max-w-md max-h-[85vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl text-left space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <HelpCircle className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">MediCare+ Help Desk</h3>
                  <p className="text-[11px] text-slate-500">24/7 technical and patient assistance</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveModal(null)} 
                className="p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                <Mail className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Technical Support Email:</span>
                  <a href={`mailto:${hospitalEmail}`} className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline truncate block">
                    {hospitalEmail}
                  </a>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                <PhoneCall className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Hospital Helpline (Toll-Free):</span>
                  <a href={hospitalPhoneHref} className="font-mono font-bold text-slate-900 dark:text-white hover:underline">
                    {hospitalPhone} (09:00 AM - 08:00 PM)
                  </a>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center gap-3">
                <Activity className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold uppercase block">Medical Emergency:</span>
                  <span className="font-black text-rose-700 dark:text-rose-300">Dial 108 immediately for Trauma &amp; Ambulance dispatch</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Contact Us Modal */}
      {activeModal === 'contact' && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="w-full max-w-md max-h-[85vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl text-left space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                  <Phone className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Contact Information</h3>
                  <p className="text-[11px] text-slate-500">Official MediCare+ platform channels</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveModal(null)} 
                className="p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Official Email</span>
                <a
                  href={`mailto:${hospitalEmail}?subject=${encodeURIComponent('MediCare+ Support Inquiry')}`}
                  className="font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition inline-flex items-center gap-1.5"
                >
                  <span>{hospitalEmail}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">National Toll-Free Helpline</span>
                <a
                  href={hospitalPhoneHref}
                  className="font-mono font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition inline-block"
                >
                  {hospitalPhone}
                </a>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Emergency Medical Hotline</span>
                <p className="font-mono font-black text-rose-600 dark:text-rose-400">108 (24x7 Ambulance &amp; Trauma)</p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Current Branch Location</span>
                <p className="font-bold text-slate-900 dark:text-white">{selectedHospital?.name || 'MediCare+ Central Hospital'}</p>
                <p className="text-slate-400">{selectedHospital?.address || 'Healthcare Boulevard, Medical District'}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Notifications Modal */}
      {activeModal === 'notifications' && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="w-full max-w-md max-h-[85vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl text-left space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <Bell className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">System Notifications</h3>
                  <p className="text-[11px] text-slate-500">Live network sync and health alerts</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveModal(null)} 
                className="p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={async () => {
                  const res = await requestNotificationPermission();
                  setPushPermission(res.permission);
                  if (res.granted) {
                    dispatch(triggerToast('Device push alerts enabled.', 'success'));
                  } else if (res.permission === 'denied') {
                    dispatch(triggerToast('Notifications are blocked in browser site settings.', 'warning'));
                  } else {
                    dispatch(triggerToast('Device push alerts are not supported on this browser.', 'info'));
                  }
                }}
                className={`px-2.5 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                  pushPermission === 'granted'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {pushPermission === 'granted' ? 'Push Alerts Enabled' : 'Enable Push Alerts'}
              </button>

              <div className="flex items-center gap-2">
                {notifications.some(n => !n.read) && (
                  <button
                    type="button"
                    onClick={() => setNotifications(markAllNotificationsRead())}
                    className="px-2.5 py-1.5 rounded-xl font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setNotifications(clearAllNotifications())}
                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 transition cursor-pointer"
                    title="Clear notifications"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              {notifications.length === 0 ? (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-1">
                  <Bell className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="font-bold text-slate-700 dark:text-slate-300">No notifications yet</p>
                  <p className="text-[11px] text-slate-500">
                    Booking confirmations, inquiries, consent alerts, and security updates appear here.
                  </p>
                </div>
              ) : (
                notifications.map((item) => {
                  const toneMap = {
                    success: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300',
                    info: 'bg-blue-500/10 border-blue-500/20 text-blue-700 dark:text-blue-300',
                    warning: 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300',
                    error: 'bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300'
                  };
                  const tone = toneMap[item.type] || 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200';
                  const IconComp = item.type === 'success' ? CheckCircle2 : item.type === 'warning' || item.type === 'error' ? AlertCircle : Activity;
                  return (
                    <div key={item.id} className={`p-3 rounded-2xl border flex items-start gap-2.5 ${tone}`}>
                      <IconComp className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold truncate">{item.title}</p>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Unread" />
                          )}
                        </div>
                        <p className="text-[11px] opacity-85 mt-0.5 leading-relaxed">{item.message}</p>
                        <div className="flex items-center gap-2 text-[9px] opacity-65 mt-1">
                          <span>{formatNotificationTime(item.createdAt)}</span>
                          {item.channel && <span>• {item.channel}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Hospital Settings & Preferences Modal */}
      <HospitalSettingsModal
        isOpen={activeModal === 'settings'}
        onClose={() => setActiveModal(null)}
        theme={activeTheme}
        setTheme={(next) => {
          if (setTheme) {
            setTheme(next);
          } else {
            handleToggleTheme();
          }
        }}
        onOpenBranchSelector={() => setIsBranchOpen(true)}
      />

      {/* Hospital Branch Selector triggered from Footer Settings */}
      <HospitalSelector
        isOpen={isBranchOpen}
        onClose={() => setIsBranchOpen(false)}
        hideTrigger
      />

    </footer>
  );
}
