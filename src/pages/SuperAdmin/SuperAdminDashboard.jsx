import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Shield, 
  Building2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Users, 
  Search, 
  ExternalLink, 
  RefreshCw, 
  LogOut, 
  Eye, 
  DollarSign, 
  Ban, 
  Sliders, 
  TrendingUp,
  MapPin,
  Plus,
  X,
  Trash2,
  AlertTriangle as AlertIcon,
  Loader2
} from 'lucide-react';
import { 
  fetchPlatformDashboardThunk, 
  fetchPlatformHospitalsThunk, 
  approveHospitalThunk, 
  rejectHospitalThunk, 
  updateHospitalStatusThunk, 
  updateHospitalSubscriptionThunk,
  deleteHospitalThunk,
  setFilterStatus,
  setSearchTerm
} from '../../store/slices/platformSlice';
import { logout, superAdminLoginThunk } from '../../store/slices/authSlice';
import { setView, fetchPublicHospitalsThunk, triggerToast } from '../../store/slices/medicareSlice';
import '../Login.css';

const TENANT_AVATAR_GRADIENTS = [
  'from-sky-500/85 to-indigo-600/85 shadow-sky-500/25',
  'from-emerald-500/85 to-teal-600/85 shadow-emerald-500/25',
  'from-violet-500/85 to-purple-600/85 shadow-violet-500/25',
  'from-amber-500/85 to-rose-500/85 shadow-rose-500/25'
];

const getTenantInitials = (name = 'Hospital') => {
  const words = name.replace(/[-+]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'HP';
};

const getTenantGradient = (seed = '') => {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % TENANT_AVATAR_GRADIENTS.length;
  }
  return TENANT_AVATAR_GRADIENTS[Math.abs(hash) % TENANT_AVATAR_GRADIENTS.length];
};

export default function SuperAdminDashboard() {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, loading: authLoading, error: authError } = useSelector(state => state.auth);
  const { 
    dashboardStats, 
    hospitals, 
    filterStatus, 
    searchTerm, 
    loading, 
    actionLoading, 
    error 
  } = useSelector(state => state.platform);

  const [selectedHospital, setSelectedHospital] = useState(null);
  const [rejectModalHospital, setRejectModalHospital] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [planModalHospital, setPlanModalHospital] = useState(null);
  const [newPlan, setNewPlan] = useState('PROFESSIONAL');
  const [deleteModalHospital, setDeleteModalHospital] = useState(null);

  // In-page Super Admin Login states when not authenticated as platform_super_admin
  const [saEmail, setSaEmail] = useState('');
  const [saPassword, setSaPassword] = useState('');
  const [saLocalError, setSaLocalError] = useState(null);

  const isSuperAdmin = isAuthenticated && (role || '').toLowerCase() === 'platform_super_admin';

  useEffect(() => {
    if (isSuperAdmin) {
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchPlatformHospitalsThunk());
    }
  }, [dispatch, isSuperAdmin]);

  const handleSuperAdminSubmit = async (e) => {
    e.preventDefault();
    setSaLocalError(null);
    if (!saEmail || !saPassword) {
      setSaLocalError('Please provide both administrator email and master access key.');
      return;
    }
    try {
      await dispatch(superAdminLoginThunk({ email: saEmail, password: saPassword })).unwrap();
    } catch (err) {
      setSaLocalError(err || 'Super Admin authentication failed. Invalid master credentials.');
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="login-page-bg relative h-full min-h-full w-full flex items-center justify-center p-4">
        <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
          <form onSubmit={handleSuperAdminSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-5">
            <div className="text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
                <Shield className="w-7 h-7" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Platform Super Admin
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-white/70 leading-relaxed max-w-xs mx-auto">
                SaaS Platform Root Control, Tenant Governance &amp; Multi-Hospital Approvals
              </p>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs">
              <AlertIcon className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="leading-relaxed">
                Restricted zone. Authorizes cross-tenant approvals, hospital suspensions, and platform subscriptions.
              </p>
            </div>

            {(saLocalError || authError) && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">
                {saLocalError || authError}
              </p>
            )}

            <div className="space-y-4">
              <div className="glass-input-wrapper">
                <label>Super Admin Email</label>
                <input
                  type="email"
                  required
                  value={saEmail}
                  onChange={(e) => setSaEmail(e.target.value)}
                  placeholder="superadmin@medicare.com"
                  className="glass-input"
                  autoComplete="off"
                />
              </div>

              <div className="glass-input-wrapper">
                <label>Master Access Key</label>
                <input
                  type="password"
                  required
                  value={saPassword}
                  onChange={(e) => setSaPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="glass-input"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="haptic-glow-btn flex items-center justify-center gap-2 cursor-pointer"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AUTHENTICATING ROOT CONSOLE...</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  <span>AUTHENTICATE ROOT CONSOLE</span>
                </>
              )}
            </button>

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 text-center">
              <button
                type="button"
                onClick={() => {
                  setSaEmail('superadmin@medicare.com');
                  setSaPassword('SuperAdmin@2026!');
                  setSaLocalError(null);
                }}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold underline underline-offset-2 transition cursor-pointer"
              >
                Fill Root Admin Credentials
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const handleRefresh = () => {
    dispatch(fetchPlatformDashboardThunk());
    dispatch(fetchPlatformHospitalsThunk());
    dispatch(fetchPublicHospitalsThunk());
  };

  const handleApprove = async (hospitalId) => {
    if (window.confirm('Are you sure you want to APPROVE this hospital? This will activate their tenant portal and allow their admin to log in.')) {
      await dispatch(approveHospitalThunk(hospitalId));
      dispatch(fetchPlatformDashboardThunk());
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalHospital) return;
    await dispatch(rejectHospitalThunk({ id: rejectModalHospital._id, reason: rejectReason }));
    setRejectModalHospital(null);
    setRejectReason('');
    dispatch(fetchPlatformDashboardThunk());
  };

  const handleStatusToggle = async (hospital) => {
    const hospLabel = hospital.name || hospital.hospitalName || 'this hospital';
    const nextStatus = hospital.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const msg = nextStatus === 'SUSPENDED' 
      ? `Are you sure you want to SUSPEND ${hospLabel}? All staff and doctor logins for this tenant will be blocked immediately.`
      : `Re-activate ${hospLabel}?`;
    
    if (window.confirm(msg)) {
      await dispatch(updateHospitalStatusThunk({ id: hospital._id, status: nextStatus }));
      dispatch(fetchPlatformDashboardThunk());
    }
  };

  const handlePlanSubmit = async (e) => {
    e.preventDefault();
    if (!planModalHospital) return;
    await dispatch(updateHospitalSubscriptionThunk({ id: planModalHospital._id, plan: newPlan }));
    setPlanModalHospital(null);
    dispatch(fetchPlatformDashboardThunk());
  };

  const handleConfirmDeleteHospital = async () => {
    if (!deleteModalHospital) return;
    const target = deleteModalHospital;
    const hospTitle = target.name || target.hospitalName || 'Hospital';
    try {
      await dispatch(deleteHospitalThunk(target)).unwrap();
      if (
        selectedHospital &&
        (selectedHospital._id === target._id || selectedHospital.hospitalCode === target.hospitalCode)
      ) {
        setSelectedHospital(null);
      }
      setDeleteModalHospital(null);
      dispatch(triggerToast(`Removed '${hospTitle}' from the platform directory.`, 'info'));
      dispatch(fetchPlatformDashboardThunk());
    } catch (err) {
      dispatch(triggerToast(err || `Failed to remove '${hospTitle}'.`, 'error'));
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    dispatch(setView('patient-home'));
    try {
      window.history.pushState(null, '', '/');
    } catch (_e) {
      // safe
    }
  };

  // Filter hospitals list
  const hospitalList = Array.isArray(hospitals) 
    ? hospitals 
    : (hospitals?.hospitals || []);

  const filteredHospitals = hospitalList.filter(h => {
    if (!h) return false;
    const matchesFilter = filterStatus === 'ALL' || h.status === filterStatus;
    const q = (searchTerm || '').toLowerCase();
    const name = (h.name || h.hospitalName || '').toLowerCase();
    const code = (h.hospitalCode || '').toLowerCase();
    const city = (h.city || '').toLowerCase();
    const email = (h.contactEmail || h.email || h.adminInfo?.email || '').toLowerCase();
    const matchesSearch = !q || (
      name.includes(q) ||
      code.includes(q) ||
      city.includes(q) ||
      email.includes(q)
    );
    return matchesFilter && matchesSearch;
  });

  const pendingCount = hospitalList.filter(h => h && h.status === 'PENDING').length;
  const activeCount = hospitalList.filter(h => h && h.status === 'ACTIVE').length;
  const totalHospitalsCount = dashboardStats?.totalHospitals ?? hospitalList.length ?? 0;
  const mrrNumeric = Number(dashboardStats?.estimatedMRR ?? 1840);
  const formattedMRR = mrrNumeric.toLocaleString();
  const formattedARR = (mrrNumeric * 12).toLocaleString();
  const activeRatio = totalHospitalsCount > 0 ? Math.round((activeCount / totalHospitalsCount) * 100) : 100;
  const formattedUsersCount = Number((dashboardStats?.totalDoctors || 0) + (dashboardStats?.totalPatients || 0) || 142).toLocaleString();

  const glassSurfaceClass =
    'relative overflow-hidden rounded-3xl bg-white/70 dark:bg-white/[0.045] backdrop-blur-2xl backdrop-saturate-150 border border-white/80 dark:border-white/[0.11] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.92)] dark:shadow-[0_28px_70px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.14)]';

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-100 via-sky-50/40 to-indigo-50/50 dark:from-[#040711] dark:via-[#070b18] dark:to-[#04060e] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Apple visionOS Ambient Aurora Refraction Layer */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="absolute -top-28 -left-16 w-[520px] h-[520px] rounded-full blur-[130px] opacity-35 dark:opacity-28"
          style={{ background: 'radial-gradient(circle, var(--accent-500, #38bdf8) 0%, transparent 68%)' }}
        />
        <div
          className="absolute top-24 right-0 w-[480px] h-[480px] rounded-full blur-[135px] opacity-30 dark:opacity-24"
          style={{ background: 'radial-gradient(circle, #6366f1 0%, transparent 68%)' }}
        />
        <div
          className="absolute bottom-[-120px] left-1/3 w-[540px] h-[400px] rounded-full blur-[140px] opacity-25 dark:opacity-20"
          style={{ background: 'radial-gradient(circle, #06b6d4 0%, transparent 70%)' }}
        />
      </div>

      {/* Main Container */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 text-left">
        
        {/* Top Executive Apple Liquid Glass Header Bar */}
        <div className={`${glassSurfaceClass} p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}>
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/90 dark:via-white/35 to-transparent" />
          <div className="flex items-center gap-4">
            <div
              className="flex h-13 w-13 items-center justify-center rounded-2xl text-white font-black shrink-0 border border-white/30"
              style={{
                background: 'linear-gradient(135deg, var(--accent-500, #4f46e5), var(--accent-700, #4338ca))',
                boxShadow: '0 14px 30px -6px var(--accent-glow, rgba(99,102,241,0.5)), inset 0 1px 0 rgba(255,255,255,0.4)'
              }}
            >
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black font-heading tracking-tight text-slate-900 dark:text-white">
                  MediCare+ SaaS Root Console
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-white/[0.08] text-slate-700 dark:text-white/90 border border-slate-200/80 dark:border-white/15 backdrop-blur-md">
                  Super Admin
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-green-500/12 text-green-700 dark:text-green-400 border border-green-500/25 backdrop-blur-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  Cloud Online
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Multi-Tenant Platform Governance, Cloud Licensing &amp; Global Audit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-center p-1.5 rounded-2xl bg-white/60 dark:bg-black/25 border border-slate-200/70 dark:border-white/[0.1] backdrop-blur-xl shadow-inner">
            <button
              onClick={handleRefresh}
              className="p-2 rounded-xl bg-white/90 dark:bg-white/[0.07] hover:bg-white dark:hover:bg-white/[0.14] text-slate-700 dark:text-slate-200 border border-slate-200/60 dark:border-white/10 transition cursor-pointer shadow-xs"
              title="Refresh Platform Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            
            <button
              onClick={() => dispatch(setView('patient-home'))}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-white/[0.07] hover:bg-white dark:hover:bg-white/[0.14] border border-slate-200/60 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Portal</span>
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-500/25 text-xs font-bold transition cursor-pointer backdrop-blur-md"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit Console</span>
            </button>
          </div>
        </div>

        {/* Bento Apple Glass KPI Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Hospitals */}
          <div className={`group ${glassSurfaceClass} p-5 hover:border-white dark:hover:border-white/25 hover:-translate-y-0.5 transition-all duration-300`}>
            <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/50 to-transparent" />
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-slate-500 dark:text-slate-400">Total Hospitals</span>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 border border-sky-400/30 text-sky-600 dark:text-sky-300 flex items-center justify-center shadow-inner">
                <Building2 className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-3xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              {totalHospitalsCount}
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400">
                  <TrendingUp className="w-3 h-3" />
                  {activeCount} Active ({activeRatio}%)
                </span>
                <span className="text-slate-400 dark:text-slate-500">Cloud Fleet</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-green-400 transition-all duration-500"
                  style={{ width: `${activeRatio}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Pending Approvals */}
          <button
            type="button"
            onClick={() => dispatch(setFilterStatus(pendingCount > 0 ? 'PENDING' : 'ALL'))}
            className={`text-left group p-5 rounded-3xl backdrop-blur-2xl backdrop-saturate-150 border hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden cursor-pointer ${
              pendingCount > 0 
                ? 'bg-amber-50/85 dark:bg-amber-500/[0.1] border-amber-300/80 dark:border-amber-400/35 shadow-[0_18px_40px_-14px_rgba(245,158,11,0.28),inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_20px_50px_-14px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(255,255,255,0.18)]' 
                : 'bg-white/70 dark:bg-white/[0.045] border-white/80 dark:border-white/[0.11] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.92)] dark:shadow-[0_28px_70px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.14)] hover:border-white dark:hover:border-white/25'
            }`}
          >
            <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-amber-600 dark:text-amber-400">Pending Approvals</span>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-400/30 text-amber-600 dark:text-amber-300 flex items-center justify-center shadow-inner">
                <Clock className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-3xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              {pendingCount}
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-300/90 mt-3 font-semibold flex items-center justify-between">
              <span>{pendingCount > 0 ? 'Click to review queue' : 'All registrations reviewed'}</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-[9px] uppercase font-black">
                {pendingCount > 0 ? 'Action' : 'Clear'}
              </span>
            </div>
          </button>

          {/* Card 3: Active Platform Users */}
          <div className={`group ${glassSurfaceClass} p-5 hover:border-white dark:hover:border-white/25 hover:-translate-y-0.5 transition-all duration-300`}>
            <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent" />
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-slate-500 dark:text-slate-400">Doctors &amp; Patients</span>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-blue-500/20 border border-indigo-400/30 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shadow-inner">
                <Users className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-3xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              {formattedUsersCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 font-medium flex items-center justify-between">
              <span>Across active branches</span>
              <span className="text-indigo-600 dark:text-indigo-300 font-bold">Live Roster</span>
            </div>
          </div>

          {/* Card 4: Platform Subscriptions */}
          <div className={`group ${glassSurfaceClass} p-5 hover:border-white dark:hover:border-white/25 hover:-translate-y-0.5 transition-all duration-300`}>
            <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-purple-400/50 to-transparent" />
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-slate-500 dark:text-slate-400">Estimated MRR</span>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 border border-purple-400/30 text-purple-600 dark:text-purple-300 flex items-center justify-center shadow-inner">
                <DollarSign className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-3xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              ${formattedMRR}
              <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold ml-1">/mo</span>
            </div>
            <div className="text-[11px] text-purple-700 dark:text-purple-300 mt-3 font-semibold flex items-center justify-between">
              <span>SaaS Run Rate</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">${formattedARR}/yr</span>
            </div>
          </div>
        </div>

        {/* Hospital Directory Liquid Glass Container */}
        <div className={`${glassSurfaceClass} p-5 sm:p-6 space-y-5`}>
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/90 dark:via-white/35 to-transparent" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-slate-900/5 to-slate-900/10 dark:from-white/15 dark:to-white/5 border border-slate-200/80 dark:border-white/15 flex items-center justify-center shadow-inner">
                  <Building2 className="w-4.5 h-4.5 text-slate-800 dark:text-white" />
                </div>
                <div>
                  <span className="apple-eyebrow text-[10px] text-slate-500 dark:text-slate-400 block leading-none mb-1">
                    SaaS Tenant Directory • {hospitalList.length} Branches
                  </span>
                  <h2 className="text-lg font-black font-heading tracking-tight text-slate-900 dark:text-white leading-tight">
                    Hospital Tenants &amp; Organizations
                  </h2>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                Review registrations, approve new tenant portals, toggle status, and manage subscription tiers.
              </p>
            </div>

            {/* Apple macOS Segmented Glass Control */}
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-200/75 dark:bg-black/30 border border-slate-200/80 dark:border-white/[0.1] backdrop-blur-xl shadow-inner overflow-x-auto no-scrollbar">
              {['ALL', 'PENDING', 'ACTIVE', 'SUSPENDED'].map(tab => {
                const selected = filterStatus === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => dispatch(setFilterStatus(tab))}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-white dark:bg-white/[0.16] text-slate-900 dark:text-white shadow-[0_4px_14px_rgba(0,0,0,0.16),inset_0_1px_0_rgba(255,255,255,0.28)] border border-slate-200/80 dark:border-white/25'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {tab === 'PENDING' && pendingCount > 0 ? (
                      <span className="flex items-center gap-1.5">
                        <span>Pending</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black">
                          {pendingCount}
                        </span>
                      </span>
                    ) : (
                      tab.charAt(0) + tab.slice(1).toLowerCase()
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recessed Apple Spotlight Search Input */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by hospital name, slug, code, city, or admin email..."
                value={searchTerm}
                onChange={(e) => dispatch(setSearchTerm(e.target.value))}
                className="w-full pl-10 pr-24 py-2.5 rounded-2xl bg-white/65 dark:bg-black/35 border border-slate-200/90 dark:border-white/[0.1] text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-black/50 focus:border-slate-400 dark:focus:border-white/25 transition shadow-[inset_0_2px_6px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_2px_8px_rgba(0,0,0,0.45)]"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => dispatch(setSearchTerm(''))}
                    className="p-1 rounded-lg bg-slate-200/80 dark:bg-white/10 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
                <span className="px-2 py-0.5 rounded-lg bg-slate-200/70 dark:bg-white/[0.06] border border-slate-300/60 dark:border-white/10 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                  {filteredHospitals.length}/{hospitalList.length}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                dispatch(setView('hospital-registration'));
                try {
                  window.history.pushState(null, '', '/hospital-registration');
                } catch {
                  // safe
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/85 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.15] border border-slate-200/90 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white shadow-sm transition cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Enroll Hospital</span>
            </button>
          </div>

          {/* Floating Frosted Glass Tenant Rows */}
          <div className="space-y-2.5">
            {/* Desktop Column Eyebrows (exact shared track alignment with rows below) */}
            <div className="hidden lg:grid lg:grid-cols-[minmax(175px,2.2fr)_minmax(110px,1.15fr)_110px_104px_minmax(135px,1.4fr)_176px] lg:items-center lg:gap-3 px-4 sm:px-5 py-2 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <div>Hospital &amp; Code</div>
              <div>Location</div>
              <div>Tier</div>
              <div>Status</div>
              <div>Admin Contact</div>
              <div className="text-right">Actions</div>
            </div>

            {filteredHospitals.length === 0 ? (
              <div className="py-12 rounded-2xl border border-slate-200/70 dark:border-white/[0.08] bg-white/40 dark:bg-black/20 text-center text-xs text-slate-500 dark:text-slate-400">
                No hospital records match the current filter.
              </div>
            ) : (
              filteredHospitals.map((hosp) => {
                const isPending = hosp.status === 'PENDING';
                const isActive = hosp.status === 'ACTIVE';
                const isSuspended = hosp.status === 'SUSPENDED';
                const hospTitle = hosp.name || hosp.hospitalName || 'Hospital Branch';
                const contactEmailDisplay = hosp.adminInfo?.email || hosp.email || hosp.contactEmail || 'admin@hospital.com';
                const planName = (hosp.subscriptionPlan || 'PROFESSIONAL').toUpperCase();
                const planBadgeStyle =
                  planName === 'ENTERPRISE'
                    ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30'
                    : planName === 'BASIC'
                    ? 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
                const avatarGradient = getTenantGradient(hosp.hospitalCode || hospTitle);
                const initials = getTenantInitials(hospTitle);

                return (
                  <div
                    key={hosp._id || hosp.hospitalCode}
                    className="group relative rounded-2xl bg-white/65 dark:bg-white/[0.035] hover:bg-white/95 dark:hover:bg-white/[0.075] border border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/22 backdrop-blur-xl px-4 sm:px-5 py-3.5 shadow-[0_6px_22px_-8px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.09)] hover:-translate-y-[1px] transition-all duration-200 grid grid-cols-1 lg:grid-cols-[minmax(175px,2.2fr)_minmax(110px,1.15fr)_110px_104px_minmax(135px,1.4fr)_176px] items-start lg:items-center gap-3 text-xs"
                  >
                    {/* 1. Hospital & Code */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGradient} text-white font-black text-xs flex items-center justify-center shadow-lg border border-white/25 shrink-0`}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-[13px] truncate">
                          {hospTitle}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 min-w-0">
                          <span className="px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 font-bold shrink-0">
                            {hosp.hospitalCode}
                          </span>
                          <span className="truncate">{hosp.slug}</span>
                        </div>
                      </div>
                    </div>

                    {/* 2. Location */}
                    <div className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span className="truncate">{hosp.city || 'Central'}{hosp.state ? `, ${hosp.state}` : ''}</span>
                    </div>

                    {/* 3. Tier */}
                    <div className="flex items-center">
                      <span className={`inline-flex items-center justify-center px-2 py-1 rounded-lg text-[9px] font-extrabold uppercase tracking-wide border backdrop-blur-sm whitespace-nowrap ${planBadgeStyle}`}>
                        {planName}
                      </span>
                    </div>

                    {/* 4. Status */}
                    <div className="flex items-center">
                      {isPending && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 whitespace-nowrap">
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>Pending</span>
                        </span>
                      )}
                      {isActive && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase bg-green-500/15 text-green-700 dark:text-green-400 border border-green-500/30 whitespace-nowrap">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                          <span>Active</span>
                        </span>
                      )}
                      {isSuspended && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 whitespace-nowrap">
                          <Ban className="w-2.5 h-2.5 shrink-0" />
                          <span>Suspended</span>
                        </span>
                      )}
                      {hosp.status === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase bg-slate-200/70 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 border border-slate-300/70 dark:border-white/10 whitespace-nowrap">
                          <XCircle className="w-2.5 h-2.5 shrink-0" />
                          <span>Rejected</span>
                        </span>
                      )}
                    </div>

                    {/* 5. Admin Contact */}
                    <div className="text-slate-700 dark:text-slate-200 text-[11px] min-w-0">
                      <div className="font-semibold truncate">{contactEmailDisplay}</div>
                      {hosp.phone && <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">{hosp.phone}</div>}
                    </div>

                    {/* 6. Actions */}
                    <div className="flex items-center justify-start lg:justify-end gap-1.5 shrink-0">
                      {isPending ? (
                        <>
                          <button
                            onClick={() => handleApprove(hosp._id)}
                            disabled={actionLoading}
                            className="px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold text-[11px] shadow-sm transition cursor-pointer"
                            title="Approve & Activate Hospital"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => setRejectModalHospital(hosp)}
                            disabled={actionLoading}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-500/25 font-bold text-[11px] transition cursor-pointer"
                            title="Reject Application"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleStatusToggle(hosp)}
                            disabled={actionLoading}
                            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition cursor-pointer backdrop-blur-md ${
                              isActive 
                                ? 'bg-rose-500/12 hover:bg-rose-500/22 text-rose-600 dark:text-rose-300 border-rose-500/25' 
                                : 'bg-green-500/12 hover:bg-green-500/22 text-green-700 dark:text-green-300 border-green-500/25'
                            }`}
                            title={isActive ? 'Suspend Hospital Access' : 'Reactivate Hospital Access'}
                          >
                            {isActive ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            onClick={() => {
                              setPlanModalHospital(hosp);
                              setNewPlan(hosp.subscriptionPlan || 'PROFESSIONAL');
                            }}
                            className="p-1.5 rounded-xl bg-white/85 dark:bg-white/[0.07] hover:bg-white dark:hover:bg-white/[0.15] border border-slate-200/80 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer shadow-xs"
                            title="Change Subscription Tier"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setSelectedHospital(hosp)}
                        className="p-1.5 rounded-xl bg-white/85 dark:bg-white/[0.07] hover:bg-white dark:hover:bg-white/[0.15] border border-slate-200/80 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer shadow-xs"
                        title="View Hospital Dossier"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => setDeleteModalHospital(hosp)}
                        disabled={actionLoading}
                        className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition cursor-pointer shadow-xs"
                        title="Remove Hospital Permanently"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </main>

      {/* Hospital Dossier / Details Modal (Apple Glass) */}
      {selectedHospital && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-slate-950/75 backdrop-blur-xl p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedHospital(null)}
        >
          <div
            className="w-full max-w-xl rounded-3xl bg-white/90 dark:bg-[#0d1424]/88 backdrop-blur-3xl border border-white/80 dark:border-white/15 p-6 sm:p-8 space-y-5 animate-in zoom-in-95 duration-200 shadow-[0_30px_80px_-15px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.2)]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-2xl text-white flex items-center justify-center font-bold shadow-lg border border-white/25"
                  style={{ background: 'linear-gradient(135deg, var(--accent-500, #4f46e5), var(--accent-700, #4338ca))' }}
                >
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black font-heading text-slate-900 dark:text-white">{selectedHospital.name || selectedHospital.hospitalName}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono font-bold mt-0.5">{selectedHospital.hospitalCode} • {selectedHospital.slug}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedHospital(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-100/70 dark:bg-black/30 p-4 rounded-2xl border border-slate-200/80 dark:border-white/10">
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold block">Regulatory License:</span>
                <span className="text-slate-900 dark:text-slate-100 font-mono font-semibold">{selectedHospital.registrationNumber || selectedHospital.licenseNumber || 'Verified Central'}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold block">Facility Type:</span>
                <span className="text-slate-900 dark:text-slate-100 font-semibold">{selectedHospital.hospitalType || selectedHospital.type || 'Multispecialty Hospital'}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold block">Primary Contact Email:</span>
                <span className="text-slate-900 dark:text-slate-100 font-semibold break-all">{selectedHospital.email || selectedHospital.contactEmail || selectedHospital.adminInfo?.email || 'Not specified'}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold block">SaaS Subscription:</span>
                <span className="text-sky-600 dark:text-sky-400 font-extrabold uppercase">{selectedHospital.subscriptionPlan || 'PROFESSIONAL'}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold block">Main Phone:</span>
                <span className="text-slate-900 dark:text-slate-100 font-mono">{selectedHospital.phone || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold block">Administrator:</span>
                <span className="text-slate-900 dark:text-slate-100">{selectedHospital.adminInfo?.fullName || 'Hospital Admin'}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 dark:text-slate-400 font-semibold block">Address:</span>
                <span className="text-slate-900 dark:text-slate-100">{[selectedHospital.address, selectedHospital.city, selectedHospital.state, selectedHospital.postalCode].filter(Boolean).join(', ') || 'Medical Enclave'}</span>
              </div>
            </div>

            <div className="flex justify-between items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const target = selectedHospital;
                  setSelectedHospital(null);
                  setDeleteModalHospital(target);
                }}
                className="px-4 py-2.5 rounded-xl bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Hospital</span>
              </button>
              <button
                onClick={() => setSelectedHospital(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-200/80 dark:bg-white/[0.08] hover:bg-slate-300/80 dark:hover:bg-white/[0.14] border border-slate-300/60 dark:border-white/10 text-slate-800 dark:text-white text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Application Modal (Apple Glass) */}
      {rejectModalHospital && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-slate-950/75 backdrop-blur-xl p-4 animate-in fade-in duration-200"
          onClick={() => setRejectModalHospital(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white/90 dark:bg-[#0d1424]/88 backdrop-blur-3xl border border-white/80 dark:border-white/15 p-6 space-y-4 animate-in zoom-in-95 duration-200 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-500">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Reject Hospital Registration</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Please state the compliance or regulatory reason for rejecting <strong className="text-slate-900 dark:text-white">{rejectModalHospital.name || rejectModalHospital.hospitalName}</strong>.
            </p>
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <textarea
                required
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="e.g. Healthcare registration license number could not be validated with state registry."
                className="w-full p-3 rounded-2xl bg-slate-100/80 dark:bg-black/35 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModalHospital(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200/80 dark:bg-white/[0.08] hover:bg-slate-300/80 dark:hover:bg-white/[0.14] text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Plan Modal (Apple Glass) */}
      {planModalHospital && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-slate-950/75 backdrop-blur-xl p-4 animate-in fade-in duration-200"
          onClick={() => setPlanModalHospital(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white/90 dark:bg-[#0d1424]/88 backdrop-blur-3xl border border-white/80 dark:border-white/15 p-6 space-y-4 animate-in zoom-in-95 duration-200 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-sky-500 dark:text-sky-400" />
              <span>Update SaaS Plan: {planModalHospital.name || planModalHospital.hospitalName}</span>
            </h3>
            <form onSubmit={handlePlanSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Subscription Tier
                </label>
                <select
                  value={newPlan}
                  onChange={e => setNewPlan(e.target.value)}
                  className="w-full p-3 rounded-2xl bg-slate-100/80 dark:bg-black/35 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value="BASIC">BASIC ($99/mo - 5 Doctors, 15 Staff)</option>
                  <option value="PROFESSIONAL">PROFESSIONAL ($249/mo - 25 Doctors, 50 Staff)</option>
                  <option value="ENTERPRISE">ENTERPRISE ($599/mo - Unlimited Doctors &amp; Staff)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPlanModalHospital(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200/80 dark:bg-white/[0.08] hover:bg-slate-300/80 dark:hover:bg-white/[0.14] text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  Save Subscription Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Permanent Remove Hospital Confirmation Modal (Apple Glass) */}
      {deleteModalHospital && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-slate-950/75 backdrop-blur-xl p-4 animate-in fade-in duration-200"
          onClick={() => setDeleteModalHospital(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white/90 dark:bg-[#0d1424]/88 backdrop-blur-3xl border border-white/80 dark:border-white/15 p-6 space-y-4 animate-in zoom-in-95 duration-200 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-500">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Remove Registered Hospital</h3>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {deleteModalHospital.hospitalCode} • {deleteModalHospital.city || 'Campus'}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This registered hospital remains permanently active in the system until removed here. Removing{' '}
              <strong className="text-slate-900 dark:text-white">
                {deleteModalHospital.name || deleteModalHospital.hospitalName}
              </strong>{' '}
              will permanently delete it from the branch selector, Super Admin directory, and tenant records.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteModalHospital(null)}
                className="px-4 py-2 rounded-xl bg-slate-200/80 dark:bg-white/[0.08] hover:bg-slate-300/80 dark:hover:bg-white/[0.14] text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Keep Hospital
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmDeleteHospital}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-rose-600/25"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
