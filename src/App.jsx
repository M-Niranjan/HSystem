import React, { useState, useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import store from './store/store';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LiquidGlassDock from './components/LiquidGlassDock';
import DuplicateConflictModal from './components/DuplicateConflictModal';

import PatientPortal from './pages/PatientPortal';
import DoctorsPage from './pages/DoctorsPage';
import DoctorProfile from './pages/DoctorProfile';
import DiagnosticsPage from './pages/DiagnosticsPage';
import UnifiedPatientDashboard from './pages/UnifiedPatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import StaffPortal from './pages/StaffPortal';
import AdminPanel from './pages/AdminPanel';
import SuperAdminDashboard from './pages/SuperAdmin/SuperAdminDashboard';
import HospitalRegistration from './pages/HospitalRegistration';
import Login from './pages/Login';
import Register from './pages/Register';
import './App.css';
import { setView } from './store/slices/medicareSlice';
import { handleRedirectResultThunk } from './store/slices/authSlice';
import { syncGlobalModalScrollLock } from './utils/scrollLock';

function AppContent() {
  const dispatch = useDispatch();
  const { currentView, toast, patientDashboardTab } = useSelector(state => state.medicare);
  const { isAuthenticated, role } = useSelector(state => state.auth);

  // Synchronize browser URL on load (e.g. /admin, /doctor, /staff, /login, /register, /super-admin, /hospital-registration)
  useEffect(() => {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('/super-admin')) {
      dispatch(setView('super-admin-dashboard'));
    } else if (path.includes('/patient-dashboard') || path.includes('/health-record')) {
      dispatch(setView('patient-dashboard'));
    } else if (path.includes('/my-appointments')) {
      dispatch(setView('my-appointments'));
    } else if (path.includes('/diagnostics')) {
      dispatch(setView('diagnostics'));
    } else if (path.includes('/doctor-profile')) {
      dispatch(setView('doctor-profile'));
    } else if (path.includes('/doctors')) {
      dispatch(setView('doctors'));
    } else if (path.includes('/hospital-registration')) {
      dispatch(setView('hospital-registration'));
    } else if (path.includes('/admin')) {
      dispatch(setView('admin-panel'));
    } else if (path.includes('/doctor')) {
      dispatch(setView('doctor-dashboard'));
    } else if (path.includes('/staff')) {
      dispatch(setView('staff-dashboard'));
    } else if (path.includes('/login')) {
      dispatch(setView('login'));
    } else if (path.includes('/register')) {
      dispatch(setView('register'));
    }
  }, [dispatch]);

  // Synchronize view state with authentication role on auth state changes
  useEffect(() => {
    if (isAuthenticated && role) {
      const normRole = (role || '').toLowerCase();
      if (normRole === 'platform_super_admin') {
        if (currentView === 'login' || currentView === 'register') {
          dispatch(setView('super-admin-dashboard'));
        }
      } else if (normRole === 'doctor') {
        if (currentView === 'login' || currentView === 'register') {
          dispatch(setView('doctor-dashboard'));
        }
      } else if (normRole === 'admin' || normRole === 'hospital_admin') {
        if (currentView === 'login' || currentView === 'register') {
          dispatch(setView('admin-panel'));
        }
      } else if (['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'staff'].includes(normRole)) {
        if (currentView === 'login' || currentView === 'register') {
          dispatch(setView('staff-dashboard'));
        }
      } else {
        // Patient role: redirect away from login/register once signed in
        if (currentView === 'login' || currentView === 'register') {
          dispatch(setView('patient-home'));
        }
      }
    }
  }, [isAuthenticated, role, currentView, dispatch]);

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('sh_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  // Handle Firebase OAuth redirect results on app load
  useEffect(() => {
    dispatch(handleRedirectResultThunk())
      .unwrap()
      .then((res) => {
        if (res) {
          if (res.role === 'doctor') {
            dispatch(setView('doctor-dashboard'));
          } else if (res.role === 'admin') {
            dispatch(setView('admin-panel'));
          } else if (['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'staff'].includes(res.role)) {
            dispatch(setView('staff-dashboard'));
          } else {
            dispatch(setView('patient-home'));
          }
        }
      })
      .catch((err) => {
        console.error('Redirect sign-in check failed:', err);
      });
  }, [dispatch]);

  useEffect(() => {
    const isDark = theme === 'dark' || theme === 'black';
    const resolved = isDark ? 'dark' : 'light';
    const root = document.documentElement;
    root.setAttribute('data-theme', resolved);
    root.style.colorScheme = resolved;

    if (isDark) {
      root.classList.add('dark');
      root.classList.remove('light-theme');
      document.body.classList.add('dark', 'black-theme');
      document.body.classList.remove('light-theme');
    } else {
      root.classList.remove('dark');
      root.classList.add('light-theme');
      document.body.classList.remove('dark', 'black-theme');
      document.body.classList.add('light-theme');
    }

    const metaTheme = document.getElementById('meta-theme-color') || document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#070b14' : '#ffffff');
    }

    try {
      localStorage.setItem('sh_theme', theme);
    } catch {
      // Safe fallback in private/restricted browsers
    }
  }, [theme]);

  // Apply saved Console Accent Color theme on initial load
  useEffect(() => {
    try {
      const savedAccent = localStorage.getItem('medicare_accent_color') || 'emerald';
      document.documentElement.setAttribute('data-accent', savedAccent);
    } catch {
      document.documentElement.setAttribute('data-accent', 'emerald');
    }
  }, []);

  // Freeze background document scrolling whenever any popup/modal/drawer is open
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return undefined;
    let rafId = null;
    const scheduleSync = () => {
      syncGlobalModalScrollLock();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        syncGlobalModalScrollLock();
      });
    };

    scheduleSync();
    const observer = new MutationObserver(scheduleSync);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'aria-hidden', 'aria-modal']
    });

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('modal-scroll-locked');
      document.body.classList.remove('modal-scroll-locked');
    };
  }, []);

  // Render active panel/page with Role-Based Access Control (RBAC) Protection
  const renderActiveView = () => {
    switch (currentView) {
      case 'patient-home':
      case 'patient-portal':
        return <PatientPortal />;

      case 'doctors':
        return <DoctorsPage />;

      case 'doctor-profile':
        return <DoctorProfile />;

      case 'diagnostics':
        return <DiagnosticsPage />;

      case 'patient-dashboard':
      case 'health-record':
      case 'my-records':
        return <UnifiedPatientDashboard initialTab={patientDashboardTab || 'overview'} />;

      case 'my-appointments':
        return <UnifiedPatientDashboard initialTab={patientDashboardTab || 'appointments'} />;

      case 'doctor-dashboard':
      case 'doctor-login':
      case 'doctor-portal':
        return <DoctorDashboard />;

      case 'staff-dashboard':
      case 'staff-login':
      case 'staff-portal':
        return <StaffPortal />;

      case 'admin-panel':
      case 'admin-login':
        return <AdminPanel />;

      case 'super-admin-dashboard':
      case 'super-admin':
        return <SuperAdminDashboard />;

      case 'hospital-registration':
      case 'register-hospital':
        return <HospitalRegistration />;

      case 'login':
        return <Login onSwitchToRegister={() => dispatch(setView('register'))} />;

      case 'register':
        // Public Self-Registration strictly for Patients only
        return <Register onSwitchToLogin={() => dispatch(setView('login'))} />;

      case 'register-doctor':
      case 'register-admin':
      case 'register-staff':
        // Public registration disabled for Staff & Admin - Redirect to Patient Self-Registration
        return (
          <div className="max-w-md mx-auto my-20 p-8 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-3xl border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-xl dark:shadow-2xl transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center font-bold">
              🔒
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Public Registration Disabled</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Doctor, Nurse, and Staff accounts are provisioned solely by the Hospital Administrator. Public self-registration is allowed for Patients only.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => dispatch(setView('register'))}
                className="flex-1 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-extrabold text-xs transition cursor-pointer"
              >
                Register as Patient
              </button>
              <button 
                onClick={() => dispatch(setView('admin-panel'))}
                className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-extrabold text-xs transition cursor-pointer"
              >
                Admin Terminal
              </button>
            </div>
          </div>
        );

      default:
        return <PatientPortal />;
    }
  };

  const isHomePage = !currentView || currentView === 'patient-home' || currentView === 'patient-portal' || ![
    'doctors',
    'doctor-profile',
    'diagnostics',
    'patient-dashboard',
    'health-record',
    'my-records',
    'my-appointments',
    'doctor-dashboard',
    'doctor-login',
    'doctor-portal',
    'staff-dashboard',
    'staff-login',
    'staff-portal',
    'admin-panel',
    'admin-login',
    'super-admin-dashboard',
    'super-admin',
    'hospital-registration',
    'register-hospital',
    'login',
    'register',
    'register-doctor',
    'register-admin',
    'register-staff'
  ].includes(currentView);

  const normRole = (role || '').toLowerCase();
  const isAuthScreen =
    [
      'login',
      'register',
      'register-doctor',
      'register-admin',
      'register-staff',
      'doctor-login',
      'staff-login',
      'admin-login'
    ].includes(currentView) ||
    ((currentView === 'doctor-dashboard' || currentView === 'doctor-portal') && (!isAuthenticated || normRole !== 'doctor')) ||
    ((currentView === 'staff-dashboard' || currentView === 'staff-portal') && (!isAuthenticated || !['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'staff'].includes(normRole))) ||
    (currentView === 'admin-panel' && (!isAuthenticated || !['admin', 'hospital_admin'].includes(normRole))) ||
    ((currentView === 'super-admin-dashboard' || currentView === 'super-admin') && (!isAuthenticated || normRole !== 'platform_super_admin'));

  const showLiquidDock = !isAuthScreen;

  // Lock page viewport scrolling on Login / Register / Staff Auth terminals so login stays fixed
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    if (isAuthScreen) {
      document.documentElement.classList.add('auth-viewport-locked');
      document.body.classList.add('auth-viewport-locked');
    } else {
      document.documentElement.classList.remove('auth-viewport-locked');
      document.body.classList.remove('auth-viewport-locked');
    }
    return () => {
      document.documentElement.classList.remove('auth-viewport-locked');
      document.body.classList.remove('auth-viewport-locked');
    };
  }, [isAuthScreen]);

  return (
    <div
      className={`flex flex-col bg-transparent ${
        isAuthScreen
          ? 'h-[100dvh] max-h-[100dvh] overflow-hidden'
          : `min-h-screen justify-between ${currentView === 'doctor-dashboard' ? 'lg:h-screen lg:max-h-screen lg:overflow-hidden' : ''}`
      }`}
    >
      {/* Dynamic Top Navbar */}
      <Navbar 
        currentView={currentView} 
        setCurrentView={(view) => dispatch(setView(view))} 
        theme={theme}
        setTheme={setTheme}
      />

      {/* Main Content Area */}
      <main
        className={`flex-1 min-h-0 flex flex-col ${
          isAuthScreen
            ? 'overflow-hidden'
            : `justify-between ${currentView === 'doctor-dashboard' ? 'lg:overflow-hidden' : ''} ${showLiquidDock ? 'pb-24 lg:pb-0' : ''}`
        }`}
      >
        <div className={isAuthScreen ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'flex-grow'}>
          {renderActiveView()}
        </div>

        {/* Footer strictly on the Home Page only */}
        {isHomePage && <Footer theme={theme} setTheme={setTheme} />}
      </main>

      {/* Premium Liquid Glass Floating Bottom Navigation Dock */}
      {showLiquidDock && (
        <LiquidGlassDock
          currentView={currentView}
          theme={theme}
          setTheme={setTheme}
        />
      )}

      {/* Global Toast Alerts */}
      {toast && (
        <div className={`fixed right-4 sm:right-6 left-4 sm:left-auto z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border transition-all duration-300 transform translate-y-0 scale-100 animate-bounce bg-white/95 dark:bg-slate-900/95 backdrop-blur-md ${
          showLiquidDock ? 'bottom-24 lg:bottom-6' : 'bottom-4 sm:bottom-6'
        }`}
             style={{
               borderColor: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : toast.type === 'warning' ? '#f59e0b' : '#3b82f6',
               borderLeftWidth: '6px'
             }}>
          <div className="flex flex-col text-left">
            <span className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 font-bold">
              {toast.type === 'success' ? 'Success Notification' : toast.type === 'error' ? 'Security Alert' : toast.type === 'warning' ? 'System Warning' : 'System Information'}
            </span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{toast.message}</span>
          </div>
        </div>
      )}
      {/* Global Duplicate Conflict Premium Popup */}
      <DuplicateConflictModal />
    </div>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}
