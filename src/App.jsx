import React, { useState, useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import store from './store/store';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

import PatientPortal from './pages/PatientPortal';
import DoctorProfile from './pages/DoctorProfile';
import DiagnosticsPage from './pages/DiagnosticsPage';
import MyAppointments from './pages/MyAppointments';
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
        // Patient role: prevent direct access to staff or admin views
        if (currentView === 'admin-panel' || currentView === 'staff-dashboard' || currentView === 'super-admin-dashboard') {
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
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark', 'black-theme');
      document.body.classList.remove('light-theme');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark', 'black-theme');
      document.body.classList.add('light-theme');
    }
    localStorage.setItem('sh_theme', theme);
  }, [theme]);

  // Render active panel/page with Role-Based Access Control (RBAC) Protection
  const renderActiveView = () => {
    switch (currentView) {
      case 'patient-home':
      case 'patient-portal':
        return <PatientPortal />;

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
          <div className="max-w-md mx-auto my-20 p-8 bg-slate-900 text-white rounded-3xl border border-slate-800 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center font-bold">
              🔒
            </div>
            <h3 className="text-xl font-bold">Public Registration Disabled</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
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
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-extrabold text-xs transition cursor-pointer"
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

  return (
    <div className={`min-h-screen flex flex-col justify-between bg-transparent ${currentView === 'doctor-dashboard' ? 'lg:h-screen lg:max-h-screen lg:overflow-hidden' : ''}`}>
      {/* Dynamic Top Navbar */}
      <Navbar 
        currentView={currentView} 
        setCurrentView={(view) => dispatch(setView(view))} 
        theme={theme}
        setTheme={setTheme}
      />

      {/* Main Content Area */}
      <main className={`flex-grow flex flex-col justify-between ${currentView === 'doctor-dashboard' ? 'lg:overflow-hidden' : ''}`}>
        <div className="flex-grow">
          {renderActiveView()}
        </div>

        {/* Professional Global Footer */}
        {currentView !== 'doctor-dashboard' ? (
          <Footer theme={theme} setTheme={setTheme} />
        ) : (
          <Footer theme={theme} setTheme={setTheme} className="block lg:hidden" />
        )}
      </main>

      {/* Global Toast Alerts */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border transition-all duration-300 transform translate-y-0 scale-100 animate-bounce bg-white/95 backdrop-blur-md"
             style={{
               borderColor: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : toast.type === 'warning' ? '#f59e0b' : '#3b82f6',
               borderLeftWidth: '6px'
             }}>
          <div className="flex flex-col text-left">
            <span className="text-xs uppercase tracking-widest text-slate-400 font-bold">
              {toast.type === 'success' ? 'Success Notification' : toast.type === 'error' ? 'Security Alert' : toast.type === 'warning' ? 'System Warning' : 'System Information'}
            </span>
            <span className="text-sm font-semibold text-slate-800 mt-0.5">{toast.message}</span>
          </div>
        </div>
      )}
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
