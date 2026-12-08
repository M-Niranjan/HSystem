import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  loginUserThunk, 
  clearError 
} from '../store/slices/authSlice';
import { triggerToast, setView } from '../store/slices/medicareSlice';
import ReceptionistDashboard from './Dashboards/ReceptionistDashboard';
import PharmacyDashboard from './Dashboards/PharmacyDashboard';
import LabDashboard from './Dashboards/LabDashboard';
import EmergencyDashboard from './Dashboards/EmergencyDashboard';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import DashboardShell from '../components/DashboardShell';
import SaaSModulesPanel from '../components/SaaSModulesPanel';
import { pushAppHistory } from '../utils/router';
import { getRoleDisplayName } from '../utils/portalGuard';
import { 
  Users, 
  Pill, 
  FlaskConical, 
  BedDouble, 
  Ambulance, 
  Mail, 
  Eye, 
  EyeOff, 
  HeartPulse,
  ScanLine,
  CreditCard,
  Package,
  ClipboardCheck
} from 'lucide-react';
import './Login.css';

export default function StaffPortal({ theme, setTheme, initialTab = '' }) {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, loading, error } = useSelector(state => state.auth);
  const { selectedHospital, publicHospitals } = useSelector(state => state.medicare);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const getDefaultModuleForRole = (r) => {
    const norm = String(r || '').toLowerCase();
    if (norm === 'pharmacist') return 'pharmacy-dispense';
    if (norm === 'lab_technician') return 'lab';
    if (norm === 'nurse') return 'nursing';
    if (norm === 'radiologist') return 'radiology';
    if (norm === 'accountant') return 'billing';
    if (norm === 'hr_manager' || norm === 'hr') return 'hr';
    if (norm === 'inventory_manager' || norm === 'inventory') return 'inventory';
    return 'reception';
  };

  // Active Staff Module Tab state for authenticated staff
  const [activeModule, setActiveModule] = useState(() => initialTab || getDefaultModuleForRole(role));

  useEffect(() => {
    if (role) {
      setActiveModule(initialTab || getDefaultModuleForRole(role));
    }
  }, [role, initialTab]);

  const handleSelectModule = (modId) => {
    setActiveModule(modId);
    pushAppHistory('staff-dashboard', modId);
  };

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
        setActiveModule(getDefaultModuleForRole(normRes));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Staff authentication failed', 'error'));
      });
  };

  const isStaffRole = [
    'nurse',
    'receptionist',
    'pharmacist',
    'lab_technician',
    'radiologist',
    'accountant',
    'hr_manager',
    'hr',
    'inventory_manager',
    'inventory',
    'staff',
    'admin',
    'hospital_admin'
  ].includes((role || '').toLowerCase());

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
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('radiology@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Dr. R. Nair (Radiology)"
                >
                  🩻 Radiology
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('accounts@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Vikram Kapoor (Billing & Finance)"
                >
                  💳 Accountant
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('hr@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Priya Menon (HR)"
                >
                  👥 HR Manager
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoStaff('inventory@medicare.com')}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-teal-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Karan Mehta (Inventory)"
                >
                  📦 Inventory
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

  // Strict Role-Based Sidebar Configuration (each role sees only its own operational modules)
  const normRole = String(role || 'staff').toLowerCase();
  const buildStaffNavGroups = () => {
    if (normRole === 'receptionist') {
      return [
        {
          category: 'Front Desk & Intake',
          items: [
            { id: 'reception', label: 'Reception & Admissions', icon: BedDouble },
            { id: 'billing', label: 'Billing Desk & Payments', icon: CreditCard }
          ]
        }
      ];
    }
    if (normRole === 'nurse') {
      return [
        {
          category: 'Nursing & Ward Care',
          items: [
            { id: 'nursing', label: 'Vitals, Meds & Care Tasks', icon: HeartPulse },
            { id: 'emergency', label: 'Ward Triage & ICU Beds', icon: Ambulance }
          ]
        }
      ];
    }
    if (normRole === 'pharmacist') {
      return [
        {
          category: 'Pharmacy Dispensary',
          items: [
            { id: 'pharmacy-dispense', label: 'Rx Orders & Dispense', icon: ClipboardCheck },
            { id: 'pharmacy', label: 'Medicine Stock & Expiry', icon: Pill },
            { id: 'inventory', label: 'Medical Supplies', icon: Package }
          ]
        }
      ];
    }
    if (normRole === 'lab_technician') {
      return [
        {
          category: 'Diagnostic Laboratory',
          items: [
            { id: 'lab', label: 'Test Requests & Results', icon: FlaskConical }
          ]
        }
      ];
    }
    if (normRole === 'radiologist') {
      return [
        {
          category: 'Radiology & Imaging',
          items: [
            { id: 'radiology', label: 'X-Ray, CT, MRI & Ultrasound', icon: ScanLine }
          ]
        }
      ];
    }
    if (normRole === 'accountant') {
      return [
        {
          category: 'Finance & Revenue',
          items: [
            { id: 'billing', label: 'Invoices, Claims & Refunds', icon: CreditCard }
          ]
        }
      ];
    }
    if (normRole === 'hr_manager' || normRole === 'hr') {
      return [
        {
          category: 'Human Resources',
          items: [
            { id: 'hr', label: 'Staff Attendance, Leave & Payroll', icon: Users }
          ]
        }
      ];
    }
    if (normRole === 'inventory_manager' || normRole === 'inventory') {
      return [
        {
          category: 'Supply Chain & Assets',
          items: [
            { id: 'inventory', label: 'Stock, Equipment & Stores', icon: Package }
          ]
        }
      ];
    }
    return [
      {
        category: 'Clinical Operations',
        items: [
          { id: 'reception', label: 'Reception & Intake', icon: BedDouble },
          { id: 'nursing', label: 'Nursing Vitals & Tasks', icon: HeartPulse },
          { id: 'pharmacy-dispense', label: 'Pharmacy Dispense', icon: Pill },
          { id: 'lab', label: 'Diagnostic Lab', icon: FlaskConical },
          { id: 'radiology', label: 'Radiology', icon: ScanLine },
          { id: 'billing', label: 'Billing & Insurance', icon: CreditCard },
          { id: 'hr', label: 'HR & Payroll', icon: Users },
          { id: 'inventory', label: 'Inventory', icon: Package },
          { id: 'emergency', label: 'Emergency & ICU', icon: Ambulance }
        ]
      }
    ];
  };

  const hospObj =
    (publicHospitals || []).find((h) => String(h?._id || '') === String(user?.hospitalId || '')) ||
    selectedHospital;

  return (
    <DashboardShell
      workspaceTitle={`${getRoleDisplayName(role)} Workspace`}
      roleLabel={getRoleDisplayName(role)}
      hospitalName={hospObj?.name || hospObj?.hospitalName || user?.hospitalName || 'MediCare+ Central Hospital'}
      hospitalCode={hospObj?.hospitalCode || user?.hospitalCode || 'MED-001'}
      navGroups={buildStaffNavGroups()}
      activeTab={activeModule}
      onSelectTab={handleSelectModule}
      accent="teal"
      theme={theme}
      setTheme={setTheme}
    >
      <div className="max-w-7xl mx-auto">
        {activeModule === 'reception' && <ReceptionistDashboard activeTab="intake" />}
        {activeModule === 'pharmacy' && <PharmacyDashboard activeTab="inventory" />}
        {activeModule === 'pharmacy-dispense' && <SaaSModulesPanel mode="pharmacy-dispense" hospitalId={user?.hospitalId} />}
        {activeModule === 'lab' && <LabDashboard activeTab="reports" />}
        {activeModule === 'emergency' && <EmergencyDashboard activeTab="triage" />}
        {activeModule === 'nursing' && <SaaSModulesPanel mode="nursing" hospitalId={user?.hospitalId} />}
        {activeModule === 'radiology' && <SaaSModulesPanel mode="radiology" hospitalId={user?.hospitalId} />}
        {activeModule === 'billing' && <SaaSModulesPanel mode="billing" hospitalId={user?.hospitalId} />}
        {activeModule === 'hr' && <SaaSModulesPanel mode="hr" hospitalId={user?.hospitalId} />}
        {activeModule === 'inventory' && <SaaSModulesPanel mode="inventory" hospitalId={user?.hospitalId} />}
      </div>
    </DashboardShell>
  );
}
