import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUserThunk, logout, clearError } from '../store/slices/authSlice';
import { triggerToast, setView } from '../store/slices/medicareSlice';
import ReceptionistDashboard from './Dashboards/ReceptionistDashboard';
import PharmacyDashboard from './Dashboards/PharmacyDashboard';
import LabDashboard from './Dashboards/LabDashboard';
import EmergencyDashboard from './Dashboards/EmergencyDashboard';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { 
  Users, 
  Stethoscope, 
  Pill, 
  FlaskConical, 
  BedDouble, 
  Ambulance, 
  LogOut, 
  ShieldCheck, 
  Mail, 
  KeyRound, 
  Eye, 
  EyeOff, 
  Activity 
} from 'lucide-react';
import './Login.css';

export default function StaffPortal() {
  const dispatch = useDispatch();
  const { user, role, status, isAuthenticated, loading, error } = useSelector(state => state.auth);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Active Staff Module Tab state for authenticated staff
  const [activeModule, setActiveModule] = useState(() => {
    const norm = (role || '').toLowerCase();
    if (norm === 'pharmacist') return 'pharmacy';
    if (norm === 'lab_technician') return 'lab';
    if (norm === 'receptionist') return 'reception';
    if (norm === 'nurse') return 'emergency';
    return 'reception';
  });

  useEffect(() => {
    const norm = (role || '').toLowerCase();
    if (norm === 'pharmacist') setActiveModule('pharmacy');
    else if (norm === 'lab_technician') setActiveModule('lab');
    else if (norm === 'nurse') setActiveModule('emergency');
    else if (norm === 'receptionist') setActiveModule('reception');
  }, [role]);

  const handleSelectDemoStaff = (demoEmail, demoPassword = 'password') => {
    if (error) dispatch(clearError());
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  const handleStaffLogin = (e) => {
    e.preventDefault();
    if (!email || !password) return;

    dispatch(loginUserThunk({
      email,
      password,
      targetPortal: 'staff'
    }))
      .unwrap()
      .then((res) => {
        dispatch(triggerToast(`Welcome back, ${res.fullName}! Role: ${(res.role || '').toUpperCase()}`, 'success'));
        const normRes = (res.role || '').toLowerCase();
        if (normRes === 'pharmacist') setActiveModule('pharmacy');
        else if (normRes === 'lab_technician') setActiveModule('lab');
        else if (normRes === 'nurse') setActiveModule('emergency');
        else setActiveModule('reception');
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Staff authentication failed', 'error'));
      });
  };

  const isStaffRole = ['nurse', 'receptionist', 'pharmacist', 'lab_technician', 'staff', 'admin', 'hospital_admin'].includes((role || '').toLowerCase());

  // IF NOT AUTHENTICATED OR NOT A STAFF MEMBER -> RENDER STAFF LOGIN TERMINAL
  if (!isAuthenticated || !isStaffRole) {
    return (
      <div className="login-page-bg relative h-full min-h-full w-full flex items-center justify-center p-4">
        <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
          <form onSubmit={handleStaffLogin} className="crystal-card p-8 sm:p-10 text-left space-y-6">
            
            {/* Header */}
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/15 dark:bg-teal-500/20 text-teal-600 dark:text-teal-300 mx-auto flex items-center justify-center font-bold">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Staff Portal</h2>
              <p className="text-[11px] text-slate-600 dark:text-white/70 leading-relaxed max-w-xs mx-auto">
                Authorized clinical support access for Nurses, Receptionists, Pharmacists, and Laboratory Technicians.
              </p>
            </div>

            {/* Credentials Fields */}
            <div className="space-y-4">
              <div className="glass-input-wrapper">
                <label>Staff Email ID</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    if (error) dispatch(clearError());
                    setEmail(e.target.value);
                  }}
                  placeholder="employee@medicare.com"
                  className="glass-input"
                  autoComplete="off"
                />
              </div>

              <div className="glass-input-wrapper relative">
                <label>Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      if (error) dispatch(clearError());
                      setPassword(e.target.value);
                    }}
                    placeholder="Enter password"
                    className="glass-input pr-10"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-white/50 dark:hover:text-white transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Links */}
            <div className="flex items-center justify-between text-xs py-1">
              <button 
                type="button"
                onClick={() => setShowForgotModal(true)} 
                className="animated-highlight-link text-[11px] cursor-pointer"
              >
                Forgot Password?
              </button>
              <button 
                type="button"
                onClick={() => dispatch(setView('login'))} 
                className="animated-highlight-link text-[11px]"
              >
                Switch to Patient Portal →
              </button>
            </div>

            <ForgotPasswordModal 
              isOpen={showForgotModal} 
              onClose={() => setShowForgotModal(false)} 
              defaultEmail={email}
            />

            {/* Quick Demo Staff Accounts */}
            <div className="p-3 bg-slate-100/80 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2 text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400 flex items-center gap-1">
                <span>⚡</span> Quick Demo Staff Clearance
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('recep@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="John Receptionist (Front Desk)"
                >
                  🛎️ Receptionist
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('pharm@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Mary Pharmacist (Dispensary)"
                >
                  💊 Pharmacist
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('lab@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="David Labtech (Diagnostics)"
                >
                  🔬 Lab Technician
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('nurse.sarah@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Sarah Jenkins, RN (Ward / ICU)"
                >
                  🩺 Nurse (ICU)
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="haptic-glow-btn flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>SIGN IN TO STAFF WORKSPACE</span>
              )}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => dispatch(setView('admin-panel'))}
                className="text-[10px] text-slate-500 hover:text-slate-900 dark:text-white/40 dark:hover:text-white/70 transition cursor-pointer"
              >
                Hospital Administration Terminal →
              </button>
            </div>

          </form>
        </div>
      </div>
    );
  }

  // AUTHENTICATED STAFF WORKSPACE
  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Top Banner & Profile Bar */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm dark:shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-400 flex items-center justify-center font-black text-xl">
            {user?.fullName ? user.fullName[0] : 'S'}
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{user?.fullName || 'Hospital Staff'}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20 dark:border-teal-500/30">
                {role}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-500/30">
                Active Clearance
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Employee ID: <strong className="text-slate-700 dark:text-slate-200">{user?.employeeId || 'STF-100'}</strong> • Department: <strong className="text-slate-700 dark:text-slate-200">{user?.department || 'Clinical Operations'}</strong> • Email: <strong className="text-slate-700 dark:text-slate-200">{user?.email}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto">
          <button
            onClick={() => {
              dispatch(logout());
              dispatch(triggerToast('Signed out of Staff Workspace', 'info'));
            }}
            className="px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Staff Module Selector Tabs */}
      <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveModule('reception')}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
            activeModule === 'reception'
              ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 dark:shadow-teal-900/40'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <BedDouble className="w-4 h-4" />
          <span>Reception & Patient Intake</span>
        </button>

        <button
          onClick={() => setActiveModule('pharmacy')}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
            activeModule === 'pharmacy'
              ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 dark:shadow-teal-900/40'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Pill className="w-4 h-4" />
          <span>Pharmacy & Dispensary</span>
        </button>

        <button
          onClick={() => setActiveModule('lab')}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
            activeModule === 'lab'
              ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 dark:shadow-teal-900/40'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <FlaskConical className="w-4 h-4" />
          <span>Diagnostic Laboratory</span>
        </button>

        <button
          onClick={() => setActiveModule('emergency')}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
            activeModule === 'emergency'
              ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 dark:shadow-teal-900/40'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Ambulance className="w-4 h-4" />
          <span>Emergency & ICU Units</span>
        </button>
      </div>

      {/* Main Staff Active View */}
      <div className="max-w-7xl mx-auto">
        {activeModule === 'reception' && <ReceptionistDashboard activeTab="intake" />}
        {activeModule === 'pharmacy' && <PharmacyDashboard activeTab="inventory" />}
        {activeModule === 'lab' && <LabDashboard activeTab="reports" />}
        {activeModule === 'emergency' && <EmergencyDashboard activeTab="triage" />}
      </div>

    </div>
  );
}
