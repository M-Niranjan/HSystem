import React, { useState, useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import store from './store/store';
import Navbar from './components/Navbar';

import PatientPortal from './pages/PatientPortal';
import DoctorProfile from './pages/DoctorProfile';
import DiagnosticsPage from './pages/DiagnosticsPage';
import MyAppointments from './pages/MyAppointments';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminPanel from './pages/AdminPanel';
import Login from './pages/Login';
import Register from './pages/Register';
import './App.css';
import { setView } from './store/slices/medicareSlice';
import { handleRedirectResultThunk } from './store/slices/authSlice';

function AppContent() {
  const dispatch = useDispatch();
  const { currentView, toast } = useSelector(state => state.medicare);
  const { isAuthenticated, role } = useSelector(state => state.auth);

  // Synchronize view state with authentication role on mount or auth change
  useEffect(() => {
    if (isAuthenticated && role) {
      if (role === 'doctor') {
        dispatch(setView('doctor-dashboard'));
      } else if (role === 'admin') {
        dispatch(setView('admin-panel'));
      } else {
        // Only redirect patients to home if they are currently looking at staff views
        if (currentView === 'doctor-dashboard' || currentView === 'admin-panel') {
          dispatch(setView('patient-home'));
        }
      }
    }
  }, [isAuthenticated, role, dispatch]);

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('sh_theme');
    return (saved === 'light' ? 'dark' : saved) || 'dark';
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
    document.body.classList.remove('light-theme', 'black-theme');
    
    if (theme === 'black') {
      document.body.classList.add('black-theme');
    }
    
    localStorage.setItem('sh_theme', theme);
  }, [theme]);

  // Render active panel/page based on Redux view state
  const renderActiveView = () => {
    switch (currentView) {
      case 'patient-home':
        return <PatientPortal />;
      case 'doctor-profile':
        return <DoctorProfile />;
      case 'diagnostics':
        return <DiagnosticsPage />;
      case 'my-appointments':
        return <MyAppointments />;
      case 'doctor-dashboard':
        return <DoctorDashboard />;
      case 'admin-panel':
        return <AdminPanel />;
      case 'login':
        return <Login onSwitchToRegister={() => dispatch(setView('register'))} />;
      case 'register':
        return <Register initialRole="patient" onSwitchToLogin={() => dispatch(setView('login'))} />;
      case 'register-doctor':
        return <Register initialRole="doctor" onSwitchToLogin={() => dispatch(setView('doctor-dashboard'))} />;
      case 'register-admin':
        return <Register initialRole="admin" onSwitchToLogin={() => dispatch(setView('admin-panel'))} />;
      default:
        return <PatientPortal />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-transparent">
      {/* Dynamic Top Navbar */}
      <Navbar 
        currentView={currentView} 
        setCurrentView={(view) => dispatch(setView(view))} 
        theme={theme}
        setTheme={setTheme}
      />

      {/* Main Content Area */}
      <main className="flex-grow">
        {renderActiveView()}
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
