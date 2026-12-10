import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import store from './store/store';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LiquidGlassDock from './components/LiquidGlassDock';
import DuplicateConflictModal from './components/DuplicateConflictModal';
import {
  AppErrorBoundary,
  DashboardLoadingSkeleton,
  NotFound404Page,
  Forbidden403Page
} from './components/ErrorPages';

import PatientPortal from './pages/PatientPortal';
import './App.css';
import { Lock, LogOut, ArrowRight, Home } from 'lucide-react';
import { setView, setPatientDashboardTab, triggerToast } from './store/slices/medicareSlice';
import { handleRedirectResultThunk, logout } from './store/slices/authSlice';
import { syncGlobalModalScrollLock } from './utils/scrollLock';
import { getCrossPortalBlock, getRoleHomeView } from './utils/portalGuard';
import { parseLocationToRoute, pushAppHistory, DASHBOARD_VIEWS } from './utils/router';
import { applyUserPreferencesToDocument, loadUserPreferences, resolveThemeMode } from './utils/themeManager';
import { SPRING_CRISP, SPRING_FLUID, EASE_CROSSFADE, getAdaptiveMotionProfile } from './utils/motionSystem';

// Lazy-loaded Routes & Heavy Dashboards (Code Splitting + Idle Prefetch)
const DoctorsPage = lazy(() => import('./pages/DoctorsPage'));
const DoctorProfile = lazy(() => import('./pages/DoctorProfile'));
const DiagnosticsPage = lazy(() => import('./pages/DiagnosticsPage'));
const PublicDepartmentsPage = lazy(() => import('./pages/PublicPages').then((m) => ({ default: m.PublicDepartmentsPage })));
const PublicAboutPage = lazy(() => import('./pages/PublicPages').then((m) => ({ default: m.PublicAboutPage })));
const PublicContactPage = lazy(() => import('./pages/PublicPages').then((m) => ({ default: m.PublicContactPage })));
const HospitalRegistration = lazy(() => import('./pages/HospitalRegistration'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const UnifiedPatientDashboard = lazy(() => import('./pages/UnifiedPatientDashboard'));
const DoctorDashboard = lazy(() => import('./pages/DoctorDashboard'));
const StaffPortal = lazy(() => import('./pages/StaffPortal'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const SuperAdminDashboard = lazy(() => import('./pages/SuperAdmin/SuperAdminDashboard'));

const VIEW_ORDER = [
  'patient-home',
  'patient-portal',
  'doctors',
  'doctor-profile',
  'diagnostics',
  'departments',
  'about',
  'contact',
  'hospital-registration',
  'register-hospital',
  'patient-dashboard',
  'health-record',
  'my-records',
  'my-appointments',
  'login',
  'register',
  'doctor-dashboard',
  'staff-dashboard',
  'admin-panel',
  'super-admin-dashboard'
];

const pageStageVariants = {
  initial: (dir) => ({
    opacity: 0,
    x: dir * 20,
    y: 6,
    scale: 0.988
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: SPRING_FLUID
  },
  exit: (dir) => ({
    opacity: 0,
    x: dir * -14,
    y: -3,
    scale: 0.994,
    transition: {
      duration: 0.1,
      ease: EASE_CROSSFADE
    }
  })
};

function AppContent() {
  const dispatch = useDispatch();
  const { currentView, toast, patientDashboardTab } = useSelector(state => state.medicare);
  const { isAuthenticated, role, user } = useSelector(state => state.auth);

  const [routeTab, setRouteTab] = useState(() => parseLocationToRoute(window.location.pathname, window.location.search).tab || '');
  const [navDirection, setNavDirection] = useState(1);
  const prevViewRef = useRef(currentView);
  const isPoppingRef = useRef(false);
  const shouldScrollTopRef = useRef(false);
  const scrollCacheRef = useRef(new Map());
  const pendingScrollRestoreRef = useRef(null);

  // Synchronize browser URL <-> view on mount AND support Back / Forward buttons (popstate)
  useEffect(() => {
    const syncFromUrl = (isPop = false) => {
      isPoppingRef.current = isPop === true;
      const { view, tab } = parseLocationToRoute(window.location.pathname, window.location.search);
      dispatch(setView(view));
      setRouteTab(tab || '');
      if (tab && (view === 'patient-dashboard' || view === 'my-appointments')) {
        dispatch(setPatientDashboardTab(tab));
      }
    };

    syncFromUrl(false);
    const onPopState = () => syncFromUrl(true);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [dispatch]);

  // Keep browser URL synced, save scroll position & compute elastic slide direction on currentView changes
  useEffect(() => {
    const prevView = prevViewRef.current;
    const viewChanged = prevView !== currentView;
    prevViewRef.current = currentView;

    if (viewChanged) {
      if (typeof window !== 'undefined' && prevView) {
        scrollCacheRef.current.set(prevView, window.scrollY);
      }

      const prevIdx = VIEW_ORDER.indexOf(prevView || 'patient-home');
      const nextIdx = VIEW_ORDER.indexOf(currentView || 'patient-home');
      if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
        setNavDirection(nextIdx >= prevIdx ? 1 : -1);
      } else {
        setNavDirection(isPoppingRef.current ? -1 : 1);
      }
      if (isPoppingRef.current) {
        pendingScrollRestoreRef.current = scrollCacheRef.current.get(currentView) ?? 0;
        shouldScrollTopRef.current = false;
      } else {
        if (routeTab) {
          setRouteTab('');
        }
        pendingScrollRestoreRef.current = null;
        shouldScrollTopRef.current = true;
      }
    }

    const wasPop = isPoppingRef.current;
    isPoppingRef.current = false;

    if (!wasPop && currentView && currentView !== 'not-found' && currentView !== 'forbidden') {
      pushAppHistory(currentView, viewChanged ? '' : routeTab);
    }
  }, [currentView, routeTab]);

  // Synchronize view state with authentication role on auth state changes
  useEffect(() => {
    if (isAuthenticated && role) {
      const normRole = (role || '').toLowerCase();
      if (normRole === 'platform_super_admin' || normRole === 'super_admin') {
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
      } else if (['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'radiologist', 'accountant', 'hr_manager', 'hr', 'inventory_manager', 'inventory', 'staff'].includes(normRole)) {
        if (currentView === 'login' || currentView === 'register') {
          dispatch(setView('staff-dashboard'));
        }
      } else {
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

  // Apply saved per-user appearance, accent, font size, density, contrast & reduced-motion prefs on mount & login
  useEffect(() => {
    const prefs = loadUserPreferences(user);
    applyUserPreferencesToDocument(prefs, setTheme);

    if (prefs?.appearance?.mode === 'system' && typeof window !== 'undefined' && window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => setTheme(resolveThemeMode('system'));
      mql.addEventListener?.('change', onChange);
      return () => mql.removeEventListener?.('change', onChange);
    }
    return undefined;
  }, [user]);

  // Idle-prefetch frequently visited route chunks right after first paint for instant navigation
  useEffect(() => {
    const warmChunks = () => {
      import('./pages/DoctorsPage').catch(() => { });
      import('./pages/DoctorProfile').catch(() => { });
      import('./pages/DiagnosticsPage').catch(() => { });
      import('./pages/PublicPages').catch(() => { });
      import('./pages/HospitalRegistration').catch(() => { });
      import('./pages/UnifiedPatientDashboard').catch(() => { });
      import('./pages/Login').catch(() => { });
      import('./pages/Register').catch(() => { });
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warmChunks, { timeout: 2000 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(warmChunks, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Freeze background document scrolling whenever any popup/modal/drawer is open
  // Coalesced in rAF & excludes style ticks so 60fps animations never force layout reflows
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return undefined;
    let rafId = null;
    const scheduleSync = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        syncGlobalModalScrollLock();
      });
    };

    scheduleSync();
    const observer = new MutationObserver(scheduleSync);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-hidden', 'aria-modal']
    });

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('modal-scroll-locked');
      document.body.classList.remove('modal-scroll-locked');
    };
  }, []);

  const portalBlock = getCrossPortalBlock({ isAuthenticated, role, targetView: currentView });

  // Render active panel/page with Role-Based Access Control (RBAC) Protection
  const renderActiveView = () => {
    if (portalBlock) {
      return (
        <div className="min-h-[calc(100dvh-64px)] flex items-center justify-center p-4 bg-slate-50/70 dark:bg-[#070b14]">
          <div className="max-w-md w-full rounded-3xl bg-white/95 dark:bg-[#0b1120]/90 backdrop-blur-2xl border border-slate-200/90 dark:border-white/15 p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/12 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
              <Lock className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Active Session Detected • {portalBlock.activeRoleLabel}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
                Sign Out Required First
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                You are currently signed in as{' '}
                <strong className="text-slate-900 dark:text-white">
                  {user?.fullName || user?.email || portalBlock.activeRoleLabel}
                </strong>
                . Please sign out of your current dashboard before entering{' '}
                <strong className="text-slate-900 dark:text-white">{portalBlock.targetTitle}</strong>.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  dispatch(setView(portalBlock.activeHomeView));
                }}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Go to My Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  dispatch(logout());
                  dispatch(
                    triggerToast(
                      `Signed out of ${portalBlock.activeRoleLabel}. You can now sign in to ${portalBlock.targetTitle}.`,
                      'info'
                    )
                  );
                }}
                className="w-full py-3 px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-300 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out &amp; Continue to {portalBlock.targetTitle}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  dispatch(setView('patient-home'));
                }}
                className="w-full py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Return to Home Page</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    switch (currentView) {
      case 'patient-home':
      case 'patient-portal':
        return <PatientPortal />;

      case 'doctors':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <DoctorsPage />
          </Suspense>
        );

      case 'doctor-profile':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <DoctorProfile />
          </Suspense>
        );

      case 'diagnostics':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <DiagnosticsPage />
          </Suspense>
        );

      case 'departments':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <PublicDepartmentsPage />
          </Suspense>
        );

      case 'about':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <PublicAboutPage />
          </Suspense>
        );

      case 'contact':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <PublicContactPage />
          </Suspense>
        );

      case 'patient-dashboard':
      case 'health-record':
      case 'my-records':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <UnifiedPatientDashboard initialTab={patientDashboardTab || routeTab || 'overview'} theme={theme} setTheme={setTheme} />
          </Suspense>
        );

      case 'my-appointments':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <UnifiedPatientDashboard initialTab={patientDashboardTab || routeTab || 'appointments'} theme={theme} setTheme={setTheme} />
          </Suspense>
        );

      case 'doctor-dashboard':
      case 'doctor-login':
      case 'doctor-portal':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <DoctorDashboard theme={theme} setTheme={setTheme} initialTab={routeTab} />
          </Suspense>
        );

      case 'staff-dashboard':
      case 'staff-login':
      case 'staff-portal':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <StaffPortal theme={theme} setTheme={setTheme} initialTab={routeTab} />
          </Suspense>
        );

      case 'admin-panel':
      case 'admin-login':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <AdminPanel theme={theme} setTheme={setTheme} initialTab={routeTab} />
          </Suspense>
        );

      case 'super-admin-dashboard':
      case 'super-admin':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <SuperAdminDashboard theme={theme} setTheme={setTheme} initialTab={routeTab} />
          </Suspense>
        );

      case 'forbidden':
        return <Forbidden403Page onGoHome={() => dispatch(setView(getRoleHomeView(role)))} />;

      case 'not-found':
        return (
          <NotFound404Page
            onGoBack={() => window.history.back()}
            onGoHome={() => dispatch(setView('patient-home'))}
          />
        );

      case 'hospital-registration':
      case 'register-hospital':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <HospitalRegistration />
          </Suspense>
        );

      case 'login':
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <Login onSwitchToRegister={() => dispatch(setView('register'))} />
          </Suspense>
        );

      case 'register':
        // Public Self-Registration strictly for Patients only
        return (
          <Suspense fallback={<DashboardLoadingSkeleton />}>
            <Register onSwitchToLogin={() => dispatch(setView('login'))} />
          </Suspense>
        );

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
        return (
          <NotFound404Page
            onGoBack={() => window.history.back()}
            onGoHome={() => dispatch(setView('patient-home'))}
          />
        );
    }
  };

  const isHomePage = !currentView || currentView === 'patient-home' || currentView === 'patient-portal';

  const normRole = (role || '').toLowerCase();
  const staffRolesSet = ['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'radiologist', 'accountant', 'hr_manager', 'hr', 'inventory_manager', 'inventory', 'staff'];
  const isAuthScreen =
    Boolean(portalBlock) ||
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
    ((currentView === 'staff-dashboard' || currentView === 'staff-portal') && (!isAuthenticated || !staffRolesSet.includes(normRole))) ||
    (currentView === 'admin-panel' && (!isAuthenticated || !['admin', 'hospital_admin'].includes(normRole))) ||
    ((currentView === 'super-admin-dashboard' || currentView === 'super-admin') && (!isAuthenticated || (normRole !== 'platform_super_admin' && normRole !== 'super_admin'))) ||
    ((currentView === 'patient-dashboard' || currentView === 'health-record' || currentView === 'my-records' || currentView === 'my-appointments') && !isAuthenticated);

  // Inside authenticated SaaS dashboards, hide public website navigation & public bottom dock
  const isAuthenticatedDashboard = !isAuthScreen && isAuthenticated && DASHBOARD_VIEWS.has(currentView);
  const showPublicNavbar = !isAuthenticatedDashboard;
  const showLiquidDock = !isAuthScreen && !isAuthenticatedDashboard;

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
      className={`flex flex-col bg-transparent ${isAuthScreen
          ? 'h-[100dvh] max-h-[100dvh] overflow-hidden'
          : 'min-h-screen justify-between'
        }`}
    >
      {/* Public Website Navbar (never rendered inside authenticated dashboards) */}
      {showPublicNavbar && (
        <Navbar
          currentView={currentView}
          setCurrentView={(view) => dispatch(setView(view))}
          theme={theme}
          setTheme={setTheme}
        />
      )}

      {/* Main Content Area */}
      <main
        className={`relative flex-1 min-h-0 flex flex-col overflow-x-clip ${isAuthScreen
            ? 'overflow-hidden'
            : `justify-between ${showLiquidDock ? 'pb-24 lg:pb-0' : ''}`
          }`}
      >
        <AnimatePresence
          mode="popLayout"
          custom={navDirection}
          initial={false}
          onExitComplete={() => {
            if (typeof window === 'undefined') return;
            if (pendingScrollRestoreRef.current !== null) {
              const targetY = pendingScrollRestoreRef.current;
              pendingScrollRestoreRef.current = null;
              requestAnimationFrame(() => window.scrollTo({ top: targetY, behavior: 'auto' }));
            } else if (shouldScrollTopRef.current) {
              shouldScrollTopRef.current = false;
              window.scrollTo({ top: 0, behavior: 'auto' });
            }
          }}
        >
          <motion.div
            key={currentView || 'patient-home'}
            custom={navDirection}
            variants={pageStageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            style={{ transformOrigin: '50% 25%' }}
            className={
              isAuthScreen
                ? 'w-full flex-1 min-h-0 flex flex-col overflow-hidden'
                : 'w-full flex-grow flex flex-col justify-between'
            }
          >
            <div className={isAuthScreen ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'flex-grow'}>
              {renderActiveView()}
            </div>
            {/* Footer strictly on the Home Page only */}
            {isHomePage && <Footer theme={theme} setTheme={setTheme} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Premium Liquid Glass Floating Bottom Navigation Dock */}
      {showLiquidDock && (
        <LiquidGlassDock
          currentView={currentView}
          theme={theme}
          setTheme={setTheme}
        />
      )}

      {/* Global Elastic Toast Alerts */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={`${toast.type}:${toast.message}`}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={SPRING_CRISP}
            className={`fixed right-4 sm:right-6 left-4 sm:left-auto z-50 flex items-center gap-3 px-5 py-4 rounded-2xl shadow-2xl border bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl ${
              showLiquidDock ? 'bottom-24 lg:bottom-6' : 'bottom-4 sm:bottom-6'
            }`}
            style={{
              borderColor: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : toast.type === 'warning' ? '#f59e0b' : '#3b82f6',
              borderLeftWidth: '5px'
            }}
          >
            <div className="flex flex-col text-left">
              <span className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-black">
                {toast.type === 'success' ? 'Success Notification' : toast.type === 'error' ? 'Security Alert' : toast.type === 'warning' ? 'System Warning' : 'System Information'}
              </span>
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Global Duplicate Conflict Premium Popup */}
      <DuplicateConflictModal />
    </div>
  );
}

export default function App() {
  const [preferReducedMotion, setPreferReducedMotion] = useState(() => {
    try {
      return document.documentElement.getAttribute('data-motion') === 'reduced';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const syncMotion = (e) => {
      const reduced = Boolean(e?.detail?.privacy?.reducedMotion) ||
        document.documentElement.getAttribute('data-motion') === 'reduced';
      setPreferReducedMotion(reduced);
      document.documentElement.setAttribute('data-motion-tier', getAdaptiveMotionProfile());
    };
    document.documentElement.setAttribute('data-motion-tier', getAdaptiveMotionProfile());
    window.addEventListener('medicare-preferences-changed', syncMotion);
    return () => window.removeEventListener('medicare-preferences-changed', syncMotion);
  }, []);

  return (
    <Provider store={store}>
      <MotionConfig reducedMotion={preferReducedMotion ? 'always' : 'user'}>
        <AppErrorBoundary onReset={() => window.location.assign('/')}>
          <LayoutGroup id="medicare-fluid-root">
            <AppContent />
          </LayoutGroup>
        </AppErrorBoundary>
      </MotionConfig>
    </Provider>
  );
}
