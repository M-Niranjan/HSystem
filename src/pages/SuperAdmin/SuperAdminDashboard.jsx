import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Shield, 
  Building2, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Users, 
  Search, 
  Filter, 
  MoreVertical, 
  ExternalLink, 
  RefreshCw, 
  LogOut, 
  Eye, 
  DollarSign, 
  Check, 
  Ban, 
  Sliders, 
  Layers, 
  Activity,
  FileCheck,
  ChevronRight,
  TrendingUp,
  MapPin,
  Mail,
  Phone,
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
  setFilterStatus,
  setSearchTerm
} from '../../store/slices/platformSlice';
import { logout, superAdminLoginThunk } from '../../store/slices/authSlice';
import { setView } from '../../store/slices/medicareSlice';
import '../Login.css';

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
      <div className="login-page-bg relative min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4">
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
    const nextStatus = hospital.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const msg = nextStatus === 'SUSPENDED' 
      ? `Are you sure you want to SUSPEND ${hospital.name}? All staff and doctor logins for this tenant will be blocked immediately.`
      : `Re-activate ${hospital.name}?`;
    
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 transition-colors">
      
      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6 text-left">
        
        {/* Top Executive Banner */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm dark:shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white font-black shadow-lg shadow-indigo-600/30 shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black font-heading tracking-tight text-slate-900 dark:text-white">MediCare+ SaaS Root Console</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  Super Admin
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Multi-Tenant Platform Governance, Cloud Licensing &amp; Global Audit</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end md:self-center">
            <button
              onClick={handleRefresh}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition cursor-pointer"
              title="Refresh Platform Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            
            <button
              onClick={() => dispatch(setView('patient-home'))}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Portal
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit Console
            </button>
          </div>
        </div>

        {/* KPI Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Hospitals */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-md relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-slate-500 dark:text-slate-400">Total Hospitals</span>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Building2 className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              {dashboardStats?.totalHospitals ?? hospitals?.length ?? 0}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
              <TrendingUp className="w-3 h-3" />
              <span>Multi-Tenant Network</span>
            </div>
          </div>

          {/* Card 2: Pending Approvals */}
          <div className={`p-5 rounded-2xl border shadow-sm dark:shadow-md relative overflow-hidden ${
            pendingCount > 0 
              ? 'bg-amber-500/5 dark:bg-amber-950/20 border-amber-500/30 text-amber-700 dark:text-amber-200' 
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}>
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-amber-600 dark:text-amber-400">Pending Approvals</span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Clock className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              {pendingCount}
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400/80 mt-1 font-semibold">
              {pendingCount > 0 ? 'Urgent verification required' : 'All registrations reviewed'}
            </div>
          </div>

          {/* Card 3: Active Platform Users */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-md">
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-slate-500 dark:text-slate-400">Doctors &amp; Patients</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Users className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              {(dashboardStats?.totalDoctors || 0) + (dashboardStats?.totalPatients || 0) || '142+'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Active across all hospitals
            </div>
          </div>

          {/* Card 4: Platform Subscriptions */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-md">
            <div className="flex items-center justify-between">
              <span className="apple-eyebrow text-slate-500 dark:text-slate-400">Estimated MRR</span>
              <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <DollarSign className="w-4.5 h-4.5" />
              </div>
            </div>
            <div className="text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-3">
              ${dashboardStats?.estimatedMRR || '1,840'}
              <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">/mo</span>
            </div>
            <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 font-semibold">
              SaaS recurring revenue
            </div>
          </div>
        </div>

        {/* Hospital Directory Header & Controls */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-sm dark:shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Hospital Tenants &amp; Organizations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Review registrations, approve new tenant portals, toggle status, and manage subscription tiers.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {['ALL', 'PENDING', 'ACTIVE', 'SUSPENDED'].map(tab => (
                <button
                  key={tab}
                  onClick={() => dispatch(setFilterStatus(tab))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    filterStatus === tab 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-850'
                  }`}
                >
                  {tab === 'PENDING' && pendingCount > 0 ? (
                    <span className="flex items-center gap-1.5">
                      Pending
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black">
                        {pendingCount}
                      </span>
                    </span>
                  ) : (
                    tab.charAt(0) + tab.slice(1).toLowerCase()
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="Search by hospital name, slug, code, city, email..."
              value={searchTerm}
              onChange={(e) => dispatch(setSearchTerm(e.target.value))}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Hospitals Table */}
          <div className="overflow-x-auto hide-scrollbar rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 dark:text-slate-400 uppercase font-black tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Hospital &amp; Code</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Admin Contact</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {filteredHospitals.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-slate-400 dark:text-slate-500">
                      No hospital records match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredHospitals.map(hosp => {
                    const isPending = hosp.status === 'PENDING';
                    const isActive = hosp.status === 'ACTIVE';
                    const isSuspended = hosp.status === 'SUSPENDED';

                    return (
                      <tr key={hosp._id || hosp.hospitalCode} className="hover:bg-slate-50/80 dark:hover:bg-slate-850/40 transition">
                        {/* Hospital & Code */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white text-xs">{hosp.name || hosp.hospitalName}</div>
                              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <span>{hosp.hospitalCode}</span>
                                <span>•</span>
                                <span>{hosp.slug}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Location */}
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                            <span>{hosp.city || 'Central'}, {hosp.state || 'IN'}</span>
                          </div>
                        </td>

                        {/* Plan */}
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-slate-200 dark:border-slate-700">
                            {hosp.subscriptionPlan || 'PROFESSIONAL'}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {isPending && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20 dark:border-amber-500/30">
                              <Clock className="w-2.5 h-2.5" />
                              Pending Review
                            </span>
                          )}
                          {isActive && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 dark:border-emerald-500/30">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              Active
                            </span>
                          )}
                          {isSuspended && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-500/10 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/20 dark:border-rose-500/30">
                              <Ban className="w-2.5 h-2.5" />
                              Suspended
                            </span>
                          )}
                          {hosp.status === 'REJECTED' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              <XCircle className="w-2.5 h-2.5" />
                              Rejected
                            </span>
                          )}
                        </td>

                        {/* Admin Contact */}
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 text-[11px]">
                          <div>{hosp.contactEmail || hosp.adminEmail || 'admin@hospital.com'}</div>
                          {hosp.phone && <div className="text-[10px] text-slate-400 dark:text-slate-500">{hosp.phone}</div>}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isPending ? (
                              <>
                                <button
                                  onClick={() => handleApprove(hosp._id)}
                                  disabled={actionLoading}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shadow transition cursor-pointer"
                                  title="Approve & Activate Hospital"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => setRejectModalHospital(hosp)}
                                  disabled={actionLoading}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 font-bold text-[11px] transition cursor-pointer"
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
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                    isActive 
                                      ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/20 dark:border-rose-500/30' 
                                      : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-500/30'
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
                                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
                                  title="Change Subscription Tier"
                                >
                                  <Sliders className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}

                            <button
                              onClick={() => setSelectedHospital(hosp)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
                              title="View Hospital Dossier"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>

      {/* Hospital Dossier / Details Modal */}
      {selectedHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 animate-in zoom-in-95 duration-200 shadow-2xl">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-indigo-600/30">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">{selectedHospital.name || selectedHospital.hospitalName}</h3>
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 font-mono font-bold">{selectedHospital.hospitalCode} • {selectedHospital.slug}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedHospital(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div>
                <span className="text-slate-500 font-semibold block">Regulatory License:</span>
                <span className="text-slate-800 dark:text-slate-200 font-mono">{selectedHospital.licenseNumber || 'Verified Central'}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Facility Type:</span>
                <span className="text-slate-800 dark:text-slate-200">{selectedHospital.type || 'Multi-Specialty'}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Emergency 24x7:</span>
                <span className={selectedHospital.emergency24x7 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-500 dark:text-slate-400'}>
                  {selectedHospital.emergency24x7 ? 'Active 24/7' : 'Standard Hours'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">SaaS Subscription:</span>
                <span className="text-purple-600 dark:text-purple-400 font-bold uppercase">{selectedHospital.subscriptionPlan || 'PROFESSIONAL'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500 font-semibold block">Address:</span>
                <span className="text-slate-800 dark:text-slate-200">{selectedHospital.address || 'Medical Enclave'}, {selectedHospital.city}, {selectedHospital.state}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedHospital(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Application Modal */}
      {rejectModalHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-200 shadow-2xl">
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
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModalHospital(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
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

      {/* Change Plan Modal */}
      {planModalHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-200 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Update SaaS Plan: {planModalHospital.name || planModalHospital.hospitalName}
            </h3>
            <form onSubmit={handlePlanSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Subscription Tier
                </label>
                <select
                  value={newPlan}
                  onChange={e => setNewPlan(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  Save Subscription Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
