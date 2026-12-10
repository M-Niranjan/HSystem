import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  loginUserThunk,
  clearError,
  fetchEmployeesThunk
} from '../store/slices/authSlice';
import {
  triggerToast,
  setView,
  fetchDoctorsThunk,
  fetchServicesThunk,
  fetchMedicareAdminStatsThunk
} from '../store/slices/medicareSlice';
import ReceptionistDashboard from './Dashboards/ReceptionistDashboard';
import PharmacyDashboard from './Dashboards/PharmacyDashboard';
import LabDashboard from './Dashboards/LabDashboard';
import EmergencyDashboard from './Dashboards/EmergencyDashboard';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import DashboardShell from '../components/DashboardShell';
import UnifiedSettingsPanel from '../components/UnifiedSettingsPanel';
import SaaSModulesPanel from '../components/SaaSModulesPanel';
import MetricCard from '../components/MetricCard';
import { pushAppHistory } from '../utils/router';
import { getRoleDisplayName, getUserRoleGroup } from '../utils/portalGuard';
import {
  getStaffRoleNavGroups,
  getDefaultTabForStaffRole,
  getAllowedTabsForGroups
} from '../config/navigationConfig';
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
  Calendar,
  Stethoscope,
  Activity,
  CheckCircle2
} from 'lucide-react';
import './Login.css';

export default function StaffPortal({ theme, setTheme, initialTab = '' }) {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, loading, error, employees = [] } = useSelector((state) => state.auth);
  const { selectedHospital, publicHospitals, doctors = [], services = [], adminStats } = useSelector((state) => state.medicare);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');

  const [activeModule, setActiveModule] = useState(() => initialTab || getDefaultTabForStaffRole(role));

  useEffect(() => {
    if (role) {
      const roleGroups = getStaffRoleNavGroups(role);
      const allowed = getAllowedTabsForGroups(roleGroups);
      const targetTab = initialTab && allowed.has(initialTab) ? initialTab : getDefaultTabForStaffRole(role);
      setActiveModule(targetTab);
    }
  }, [role, initialTab]);

  useEffect(() => {
    if (isAuthenticated && user?.hospitalId) {
      dispatch(fetchDoctorsThunk(user.hospitalId));
      dispatch(fetchServicesThunk(user.hospitalId));
      if (['hr_manager', 'hr'].includes(String(role || '').toLowerCase())) {
        dispatch(fetchEmployeesThunk());
      }
      if (['receptionist'].includes(String(role || '').toLowerCase())) {
        dispatch(fetchMedicareAdminStatsThunk());
      }
    }
  }, [dispatch, isAuthenticated, user?.hospitalId, role]);

  const handleSelectModule = (modId) => {
    const allowed = getAllowedTabsForGroups(getStaffRoleNavGroups(role));
    const safeTab = allowed.has(modId) ? modId : getDefaultTabForStaffRole(role);
    setStaffSearch('');
    setActiveModule(safeTab);
    pushAppHistory('staff-dashboard', safeTab);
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
        setActiveModule(getDefaultTabForStaffRole(normRes));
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

  // Strict Role-Based Sidebar Configuration (each role sees ONLY its own authorized modules)
  const normRole = String(role || 'staff').toLowerCase();
  const roleNavGroups = getStaffRoleNavGroups(normRole);
  const allowedTabs = getAllowedTabsForGroups(roleNavGroups);
  const safeModule = allowedTabs.has(activeModule) ? activeModule : getDefaultTabForStaffRole(normRole);

  const hospObj =
    (publicHospitals || []).find((h) => String(h?._id || '') === String(user?.hospitalId || '')) ||
    selectedHospital;

  const scopedDoctors = (doctors || []).filter(
    (d) => !user?.hospitalId || String(d?.hospitalId || 'hosp_default_1') === String(user.hospitalId)
  );
  const hospitalAppointments = adminStats?.appointments || [];
  const q = staffSearch.trim().toLowerCase();

  const renderRoleView = () => {
    if (safeModule === 'settings') {
      return (
        <UnifiedSettingsPanel
          theme={theme}
          setTheme={setTheme}
          hospitalName={hospObj?.name || hospObj?.hospitalName || user?.hospitalName || 'MediCare+ Central Hospital'}
          hospitalCode={hospObj?.hospitalCode || user?.hospitalCode || 'MED-001'}
        />
      );
    }

    // 6. RECEPTIONIST WORKSPACE
    if (normRole === 'receptionist' || normRole === 'staff') {
      if (safeModule === 'dashboard') {
        return (
          <div className="space-y-6 text-left">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <MetricCard title="Active Appointments" value={hospitalAppointments.length} icon={Calendar} color="bg-teal-500/10 text-teal-600 border-teal-500/20" />
              <MetricCard title="Available Doctors" value={scopedDoctors.length} icon={Stethoscope} color="bg-emerald-500/10 text-emerald-600 border-emerald-500/20" />
              <MetricCard title="Front Desk Intake" value="Live" icon={BedDouble} color="bg-sky-500/10 text-sky-600 border-sky-500/20" />
              <MetricCard title="Billing Desk" value="Online" icon={CreditCard} color="bg-indigo-500/10 text-indigo-600 border-indigo-500/20" />
            </div>
            <ReceptionistDashboard activeTab="intake" />
          </div>
        );
      }
      if (safeModule === 'registration') return <ReceptionistDashboard activeTab="registration" />;
      if (safeModule === 'check-in') return <ReceptionistDashboard activeTab="intake" />;
      if (safeModule === 'admissions') return <ReceptionistDashboard activeTab="admissions" />;
      if (safeModule === 'billing') return <SaaSModulesPanel mode="billing" hospitalId={user?.hospitalId} sectionTitle="Front Desk Billing & Settlements" />;
      if (safeModule === 'doctor-availability') {
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
            <h3 className="font-bold text-base">Doctor Availability &amp; Schedules ({scopedDoctors.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {scopedDoctors.map((doc) => (
                <div key={doc._id || doc.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <h4 className="font-bold text-sm">{doc.name}</h4>
                  <p className="text-xs font-bold text-teal-600 dark:text-teal-400">{doc.specialty}</p>
                  <p className="text-[11px] text-slate-500">Days: {(doc.availableDays || ['Mon', 'Wed', 'Fri']).join(', ')}</p>
                  <p className="text-[11px] text-slate-500">Slots: {(doc.availableSlots || ['09:00 AM', '11:00 AM']).join(', ')}</p>
                </div>
              ))}
            </div>
          </div>
        );
      }
      if (safeModule === 'patients' || safeModule === 'appointments' || safeModule === 'queue') {
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-base">
                {safeModule === 'patients' ? 'Patient Directory' : safeModule === 'queue' ? 'Front-Desk Queue Management' : 'Appointments Schedule'}
              </h3>
              <input value={staffSearch} onChange={(e) => setStaffSearch(e.target.value)} placeholder="Search patient or doctor..." className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
                  <tr><th className="py-2.5 px-3">Patient</th><th className="py-2.5 px-3">Doctor / Wing</th><th className="py-2.5 px-3">Date &amp; Slot</th><th className="py-2.5 px-3">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {hospitalAppointments
                    .filter((a) => !q || `${a.patientName} ${a.doctorName}`.toLowerCase().includes(q))
                    .map((a, idx) => (
                      <tr key={a._id || a.id || idx}>
                        <td className="py-2.5 px-3 font-bold">{a.patientName}</td>
                        <td className="py-2.5 px-3">{a.doctorName || a.serviceName || 'OPD'}</td>
                        <td className="py-2.5 px-3">{a.date} • {a.slot}</td>
                        <td className="py-2.5 px-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-600 dark:text-teal-300">{a.status || 'Confirmed'}</span></td>
                      </tr>
                    ))}
                  {hospitalAppointments.length === 0 && (
                    <tr><td colSpan={4} className="py-8 text-center text-slate-400">Use Check-in or Patient Registration to add arrivals.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      }
      return <ReceptionistDashboard activeTab="intake" />;
    }

    // 7. NURSE WORKSPACE
    if (normRole === 'nurse') {
      if (safeModule === 'dashboard') {
        return (
          <div className="space-y-6 text-left">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <MetricCard title="Ward & ICU Care" value="Active" icon={HeartPulse} color="bg-rose-500/10 text-rose-500 border-rose-500/20" />
              <MetricCard title="Bed Occupancy" value="Live Map" icon={BedDouble} color="bg-teal-500/10 text-teal-600 border-teal-500/20" />
              <MetricCard title="Vitals Monitor" value="SpO2 / BP" icon={Activity} color="bg-emerald-500/10 text-emerald-600 border-emerald-500/20" />
              <MetricCard title="Shift Status" value="On Duty" icon={CheckCircle2} color="bg-sky-500/10 text-sky-600 border-sky-500/20" />
            </div>
            <SaaSModulesPanel mode="nursing" hospitalId={user?.hospitalId} subView="vitals" sectionTitle="Nursing Station — Vitals & Care Tasks" />
          </div>
        );
      }
      if (safeModule === 'patients' || safeModule === 'beds') return <EmergencyDashboard activeTab="triage" />;
      if (safeModule === 'schedule') {
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base">My Nursing Shift Schedule</h3>
                <p className="text-xs text-slate-500">Assigned ward rotations &amp; duty hours for {user?.name || 'On-Duty Nurse'}</p>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">Active Roster</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { day: 'Monday – Wednesday', shift: 'Morning Duty (07:00 AM – 03:00 PM)', ward: 'ICU & Critical Care Wing' },
                { day: 'Thursday – Friday', shift: 'Evening Handover (03:00 PM – 11:00 PM)', ward: 'General Ward B' },
                { day: 'Saturday', shift: 'On-Call Rotation (08:00 AM – 04:00 PM)', ward: 'Emergency Triage Desk' }
              ].map((s) => (
                <div key={s.day} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <p className="text-xs font-black text-teal-600 dark:text-teal-400 uppercase">{s.day}</p>
                  <p className="text-sm font-bold">{s.shift}</p>
                  <p className="text-[11px] text-slate-500">{s.ward}</p>
                </div>
              ))}
            </div>
          </div>
        );
      }
      return (
        <SaaSModulesPanel
          mode="nursing"
          subView={safeModule}
          hospitalId={user?.hospitalId}
          sectionTitle={`Nursing Care — ${safeModule.replace('-', ' ').toUpperCase()}`}
        />
      );
    }

    // 8. PHARMACIST WORKSPACE
    if (normRole === 'pharmacist') {
      if (safeModule === 'dashboard') return <PharmacyDashboard activeTab="inventory" />;
      if (safeModule === 'orders' || safeModule === 'dispense') {
        return <SaaSModulesPanel mode="pharmacy-dispense" subView={safeModule} hospitalId={user?.hospitalId} sectionTitle={safeModule === 'orders' ? 'Incoming Prescription Orders' : 'Dispense Medicines & Bill'} />;
      }
      if (safeModule === 'inventory' || safeModule === 'expiry' || safeModule === 'reports') {
        return <PharmacyDashboard activeTab={safeModule === 'expiry' ? 'alerts' : safeModule === 'reports' ? 'reports' : 'inventory'} />;
      }
      if (safeModule === 'billing') {
        return <SaaSModulesPanel mode="billing" subView="pharmacy" hospitalId={user?.hospitalId} sectionTitle="Pharmacy Dispensary Billing" />;
      }
      return <SaaSModulesPanel mode="inventory" subView={safeModule} hospitalId={user?.hospitalId} sectionTitle={`Pharmacy Supply — ${safeModule.replace('-', ' ').toUpperCase()}`} />;
    }

    // 9. LABORATORY WORKSPACE
    if (normRole === 'lab_technician' || normRole === 'lab' || normRole === 'labtech') {
      if (safeModule === 'catalog') {
        const scopedServices = (services || []).filter((s) => !user?.hospitalId || (s.hospitalId || 'hosp_default_1') === user.hospitalId);
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
            <h3 className="font-bold text-base">Hospital Diagnostic Test Catalog ({scopedServices.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {scopedServices.map((s) => (
                <div key={s._id || s.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <h4 className="font-bold text-sm">{s.name}</h4>
                  <p className="text-[11px] text-slate-500">{s.category}</p>
                  <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">${s.fees}</p>
                </div>
              ))}
            </div>
          </div>
        );
      }
      if (safeModule === 'equipment') {
        return <SaaSModulesPanel mode="inventory" subView="equipment" hospitalId={user?.hospitalId} sectionTitle="Laboratory Equipment & Analyzers" />;
      }
      return <LabDashboard activeTab={safeModule} />;
    }

    // 10. RADIOLOGY WORKSPACE (with Imaging Procedures submenu filtering)
    if (normRole === 'radiologist' || normRole === 'radiology') {
      if (safeModule === 'equipment') {
        return <SaaSModulesPanel mode="inventory" subView="equipment" hospitalId={user?.hospitalId} sectionTitle="Radiology Scanners & Imaging Equipment" />;
      }
      const modalityMap = {
        'procedures-xray': 'X-Ray',
        'procedures-mri': 'MRI',
        'procedures-ct': 'CT Scan',
        'procedures-ultrasound': 'Ultrasound'
      };
      return (
        <SaaSModulesPanel
          mode="radiology"
          subView={safeModule}
          modalityFilter={modalityMap[safeModule] || ''}
          sectionTitle={modalityMap[safeModule] ? `${modalityMap[safeModule]} Imaging Procedures` : ''}
          hospitalId={user?.hospitalId}
        />
      );
    }

    // 11. ACCOUNTANT WORKSPACE
    if (normRole === 'accountant' || normRole === 'finance' || normRole === 'billing') {
      const accTitles = {
        dashboard: 'Accounting & Financial Overview',
        'patient-billing': 'Patient Billing & Ledgers',
        invoices: 'Hospital Invoices Registry',
        payments: 'Cleared Payments & Settlements',
        claims: 'Insurance Claims Processing',
        expenses: 'Departmental Operating Expenses',
        refunds: 'Authorized Billing Refunds',
        reports: 'Financial Statements & Revenue Reports'
      };
      return (
        <SaaSModulesPanel
          mode="billing"
          subView={safeModule}
          sectionTitle={accTitles[safeModule] || 'Hospital Finance & Accounting'}
          hospitalId={user?.hospitalId}
        />
      );
    }

    // 12. HR MANAGER WORKSPACE
    if (normRole === 'hr_manager' || normRole === 'hr') {
      if (safeModule === 'employees') {
        return (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
            <h3 className="font-bold text-base">Hospital Workforce Directory ({employees.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {employees.map((emp) => (
                <div key={emp.id || emp.uid || emp.email} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <h4 className="font-bold text-sm">{emp.fullName}</h4>
                  <p className="text-[11px] font-bold uppercase text-teal-600 dark:text-teal-400">{emp.role}</p>
                  <p className="text-xs text-slate-500 truncate">{emp.email}</p>
                </div>
              ))}
              {employees.length === 0 && <p className="col-span-full py-8 text-center text-xs text-slate-400">Hospital employees will appear here once synced.</p>}
            </div>
          </div>
        );
      }
      return (
        <SaaSModulesPanel
          mode="hr"
          subView={safeModule}
          sectionTitle={`Human Resources — ${safeModule.replace('-', ' ').toUpperCase()}`}
          hospitalId={user?.hospitalId}
        />
      );
    }

    // 13. INVENTORY MANAGER WORKSPACE
    if (normRole === 'inventory_manager' || normRole === 'inventory') {
      return (
        <SaaSModulesPanel
          mode="inventory"
          subView={safeModule}
          sectionTitle={`Supply Chain & Assets — ${safeModule.replace('-', ' ').toUpperCase()}`}
          hospitalId={user?.hospitalId}
        />
      );
    }

    return <ReceptionistDashboard activeTab="intake" />;
  };

  const roleGroup = getUserRoleGroup(normRole);
  if (roleGroup !== 'staff') {
    return (
      <DashboardShell
        workspaceTitle="Staff Care Portal"
        roleLabel="Unauthorized Role"
        hospitalName={hospObj?.name || 'MediCare+'}
        hospitalCode={hospObj?.hospitalCode || 'MED-001'}
        navGroups={[]}
        activeTab=""
        onSelectTab={() => {}}
        theme={theme}
        setTheme={setTheme}
      >
        <div className="p-8 text-center text-xs text-slate-500">
          Your role ({getRoleDisplayName(role)}) does not use Staff Care Portal. Please return to your authorized workspace.
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      workspaceTitle={`${getRoleDisplayName(role)} Workspace`}
      roleLabel={getRoleDisplayName(role)}
      hospitalName={hospObj?.name || hospObj?.hospitalName || user?.hospitalName || 'MediCare+ Central Hospital'}
      hospitalCode={hospObj?.hospitalCode || user?.hospitalCode || 'MED-001'}
      navGroups={roleNavGroups}
      activeTab={safeModule}
      onSelectTab={handleSelectModule}
      accent="teal"
      theme={theme}
      setTheme={setTheme}
      subscriptionPlan={hospObj?.subscriptionPlan || 'ENTERPRISE'}
    >
      <div className="max-w-7xl mx-auto">
        {renderRoleView()}
      </div>
    </DashboardShell>
  );
}
