import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import {
  Users,
  Activity,
  ShieldCheck,
  LifeBuoy,
  Settings,
  DollarSign,
  Download,
  RefreshCw,
  Search,
  BarChart3,
  CheckCircle2,
  Server
} from 'lucide-react';
import { triggerToast } from '../store/slices/medicareSlice';
import { getApiUrl } from '../utils/api';
import { exportRecordsToCsv } from '../utils/exportCsv';
import MetricCard from './MetricCard';
import BoundedSelect from './BoundedSelect';

const API_URL = getApiUrl();

const authCfg = (token) => ({
  headers: token ? { Authorization: `Bearer ${token}` } : {}
});

export default function SuperAdminTabs({ activeSection, hospitals = [], dashboardStats }) {
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);

  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [health, setHealth] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [settings, setSettings] = useState({
    platformName: 'MediCare+ SaaS Cloud',
    maintenanceMode: false,
    allowPublicHospitalRegistration: true,
    enforceStrictTenantLock: true,
    sessionTimeoutMinutes: 60,
    defaultPlan: 'BASIC',
    supportEmail: 'platform@medicareplus.health'
  });

  const loadSection = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      if (activeSection === 'users') {
        const res = await axios.get(
          `${API_URL}/platform/users?role=${encodeURIComponent(userRoleFilter)}&search=${encodeURIComponent(userSearch)}`,
          authCfg(token)
        );
        setUsers(Array.isArray(res.data?.users) ? res.data.users : []);
      } else if (activeSection === 'health') {
        const res = await axios.get(`${API_URL}/platform/health`, authCfg(token));
        setHealth(res.data || null);
      } else if (activeSection === 'audit') {
        const res = await axios.get(`${API_URL}/platform/audit-logs`, authCfg(token));
        setAuditLogs(Array.isArray(res.data) ? res.data : []);
      } else if (activeSection === 'tickets') {
        const res = await axios.get(`${API_URL}/platform/tickets`, authCfg(token));
        setTickets(Array.isArray(res.data) ? res.data : []);
      } else if (activeSection === 'settings') {
        const res = await axios.get(`${API_URL}/platform/settings`, authCfg(token));
        if (res.data) setSettings(res.data);
      }
    } catch {
      // Fallback gracefully if platform backend offline
    } finally {
      setLoading(false);
    }
  }, [activeSection, token, userRoleFilter, userSearch]);

  useEffect(() => {
    loadSection();
  }, [loadSection]);

  // --- SUBSCRIPTION PLANS ---
  if (activeSection === 'plans') {
    const tiers = [
      { code: 'BASIC', price: '$99/mo', doctorsLimit: 10, staffLimit: 25, features: 'OPD Appointments, Pharmacy, Basic Lab & Tenant Portal' },
      { code: 'PROFESSIONAL', price: '$249/mo', doctorsLimit: 35, staffLimit: 100, features: 'All Basic + Radiology PACS, HR Payroll, Inventory & Insurance Billing' },
      { code: 'ENTERPRISE', price: '$599/mo', doctorsLimit: 150, staffLimit: 500, features: 'Unlimited Multi-Branch Analytics, Consent Sharing, Audit Trail & Dedicated SLA' }
    ];
    return (
      <div className="space-y-6 text-left">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tiers.map((tier) => {
            const count = hospitals.filter((h) => (h.subscriptionPlan || 'BASIC') === tier.code && h.status === 'ACTIVE').length;
            return (
              <div key={tier.code} className="p-6 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-sky-500/15 text-sky-600 dark:text-sky-300">
                    {tier.code}
                  </span>
                  <span className="text-lg font-black text-slate-900 dark:text-white">{tier.price}</span>
                </div>
                <p className="text-xs text-slate-500">{tier.features}</p>
                <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs font-bold">
                  <span>{count} Active Subscribers</span>
                  <span className="text-emerald-500">Up to {tier.doctorsLimit} Doctors</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // --- HOSPITAL SUBSCRIPTIONS ---
  if (activeSection === 'subscriptions') {
    return (
      <div className="p-5 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 space-y-3 text-left">
        <h3 className="font-bold text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Active Tenant Subscriptions ({hospitals.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
              <tr><th className="py-2.5 px-3">Hospital</th><th className="py-2.5 px-3">Code</th><th className="py-2.5 px-3">Plan Tier</th><th className="py-2.5 px-3">Tenant Status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {hospitals.map((h) => (
                <tr key={h._id || h.hospitalCode}>
                  <td className="py-2.5 px-3 font-bold">{h.hospitalName || h.name}</td>
                  <td className="py-2.5 px-3 font-mono">{h.hospitalCode}</td>
                  <td className="py-2.5 px-3 font-bold text-sky-500">{h.subscriptionPlan || 'BASIC'}</td>
                  <td className="py-2.5 px-3">{h.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // --- SAAS REVENUE & BILLING ---
  if (activeSection === 'revenue') {
    const planPrices = { BASIC: 99, PROFESSIONAL: 249, ENTERPRISE: 599 };
    const activeHospitals = hospitals.filter((h) => h.status === 'ACTIVE');
    const mrr = activeHospitals.reduce((sum, h) => sum + (planPrices[h.subscriptionPlan || 'BASIC'] || 99), 0);
    return (
      <div className="space-y-6 text-left">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard title="Monthly Recurring Revenue" value={`$${mrr.toLocaleString()}`} icon={DollarSign} color="bg-emerald-500/10 text-emerald-500 border-emerald-500/20" />
          <MetricCard title="Projected Annual ARR" value={`$${(mrr * 12).toLocaleString()}`} icon={BarChart3} color="bg-sky-500/10 text-sky-500 border-sky-500/20" />
          <MetricCard title="Billable Active Tenants" value={activeHospitals.length} icon={CheckCircle2} color="bg-indigo-500/10 text-indigo-500 border-indigo-500/20" />
          <MetricCard title="Collection Status" value="99.4% On-Time" icon={ShieldCheck} color="bg-teal-500/10 text-teal-500 border-teal-500/20" />
        </div>
        <div className="p-5 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm flex items-center gap-2"><DollarSign className="w-4 h-4 text-emerald-500" /> SaaS Tenant Billing Ledger</h3>
            <button
              type="button"
              onClick={() => exportRecordsToCsv('saas-revenue-ledger.csv', [{ label: 'Hospital', key: 'hospitalName' }, { label: 'Code', key: 'hospitalCode' }, { label: 'Plan', key: 'subscriptionPlan' }, { label: 'Status', key: 'status' }], hospitals)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
                <tr><th className="py-2.5 px-3">Hospital</th><th className="py-2.5 px-3">Tier</th><th className="py-2.5 px-3">Monthly Fee</th><th className="py-2.5 px-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {hospitals.map((h) => {
                  const tier = h.subscriptionPlan || 'BASIC';
                  return (
                    <tr key={h._id || h.hospitalCode}>
                      <td className="py-2.5 px-3 font-bold">{h.hospitalName || h.name}</td>
                      <td className="py-2.5 px-3 font-bold text-sky-500">{tier}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">${planPrices[tier] || 99}/mo</td>
                      <td className="py-2.5 px-3">{h.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // --- PLATFORM USERS ---
  if (activeSection === 'users') {
    const handleToggleUser = async (u) => {
      const nextStatus = u.status === 'active' ? 'suspended' : 'active';
      try {
        await axios.put(`${API_URL}/platform/users/${u._id || u.id}/status`, { status: nextStatus }, authCfg(token));
        dispatch(triggerToast(`${u.email} status -> ${nextStatus.toUpperCase()}`, 'success'));
        loadSection();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Status update failed', 'error'));
      }
    };

    return (
      <div className="bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search user name or email..." className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            </div>
            <div className="w-44">
              <BoundedSelect
                value={userRoleFilter}
                onChange={setUserRoleFilter}
                options={[
                  { value: 'ALL', label: 'All Roles' },
                  { value: 'HOSPITAL_ADMIN', label: 'Hospital Admins' },
                  { value: 'doctor', label: 'Doctors' },
                  { value: 'patient', label: 'Patients' },
                  { value: 'nurse', label: 'Nurses' },
                  { value: 'pharmacist', label: 'Pharmacists' }
                ]}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => exportRecordsToCsv('platform-users.csv', [{ label: 'Name', key: 'fullName' }, { label: 'Email', key: 'email' }, { label: 'Role', key: 'role' }, { label: 'Status', key: 'status' }], users)}
            className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Users
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-400">
              <tr><th className="py-2.5 px-3">User</th><th className="py-2.5 px-3">Role</th><th className="py-2.5 px-3">Hospital ID</th><th className="py-2.5 px-3">Status</th><th className="py-2.5 px-3 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {users.map((u) => (
                <tr key={u._id || u.id || u.email}>
                  <td className="py-2.5 px-3"><p className="font-bold">{u.fullName}</p><p className="text-[10px] text-slate-400">{u.email}</p></td>
                  <td className="py-2.5 px-3 uppercase font-bold text-[10px]">{u.role}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px]">{u.hospitalId || 'default'}</td>
                  <td className="py-2.5 px-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.status === 'active' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>{u.status || 'active'}</span></td>
                  <td className="py-2.5 px-3 text-right">
                    <button type="button" onClick={() => handleToggleUser(u)} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-[10px] font-bold cursor-pointer">
                      {u.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">No users loaded for current filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // --- GLOBAL ANALYTICS ---
  if (activeSection === 'analytics') {
    const activeCount = hospitals.filter((h) => h.status === 'ACTIVE').length;
    const pendingCount = hospitals.filter((h) => h.status === 'PENDING').length;
    const suspendedCount = hospitals.filter((h) => h.status === 'SUSPENDED').length;
    return (
      <div className="space-y-6 text-left">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard title="Active Campuses" value={activeCount} icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-500 border-emerald-500/20" />
          <MetricCard title="Pending Queue" value={pendingCount} icon={Activity} color="bg-amber-500/10 text-amber-500 border-amber-500/20" />
          <MetricCard title="Suspended" value={suspendedCount} icon={BarChart3} color="bg-rose-500/10 text-rose-500 border-rose-500/20" />
          <MetricCard title="Projected ARR" value={`$${(dashboardStats?.annualProjectedRevenue || 0).toLocaleString()}`} icon={DollarSign} color="bg-sky-500/10 text-sky-500 border-sky-500/20" />
        </div>
        <div className="p-6 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 space-y-4">
          <h3 className="font-bold text-sm">Multi-Tenant Fleet Utilization</h3>
          {['BASIC', 'PROFESSIONAL', 'ENTERPRISE'].map((plan) => {
            const count = hospitals.filter((h) => (h.subscriptionPlan || 'BASIC') === plan).length;
            const pct = hospitals.length ? Math.round((count / hospitals.length) * 100) : 0;
            return (
              <div key={plan} className="space-y-1.5 text-xs">
                <div className="flex justify-between font-bold"><span>{plan}</span><span>{count} hospitals ({pct}%)</span></div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-sky-500 rounded-full" style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // --- SYSTEM HEALTH ---
  if (activeSection === 'health') {
    return (
      <div className="space-y-6 text-left">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2"><Server className="w-5 h-5 text-emerald-500" /> Cloud Infrastructure &amp; Database Telemetry</h3>
          <button type="button" onClick={loadSection} className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Probe Health
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard title="Database Mode" value={health?.database?.connected ? 'MongoDB Online' : 'Sandbox Store'} icon={Server} color="bg-emerald-500/10 text-emerald-500 border-emerald-500/20" />
          <MetricCard title="API Uptime" value={`${health?.uptimeSeconds ?? 0}s`} icon={Activity} color="bg-sky-500/10 text-sky-500 border-sky-500/20" />
          <MetricCard title="Heap Memory" value={`${health?.memory?.heapUsedMB ?? 0} MB`} icon={BarChart3} color="bg-indigo-500/10 text-indigo-500 border-indigo-500/20" />
          <MetricCard title="Open Tickets" value={health?.counts?.openTickets ?? 0} icon={LifeBuoy} color="bg-amber-500/10 text-amber-500 border-amber-500/20" />
        </div>
      </div>
    );
  }

  // --- AUDIT LOGS ---
  if (activeSection === 'audit') {
    return (
      <div className="bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-500" /> Platform Audit Trail ({auditLogs.length})</h3>
          <button type="button" onClick={() => exportRecordsToCsv('platform-audit-logs.csv', [{ label: 'Time', key: 'createdAt' }, { label: 'Hospital', key: 'hospitalId' }, { label: 'Actor', key: 'actorEmail' }, { label: 'Action', key: 'action' }, { label: 'Target', key: 'target' }], auditLogs)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export Logs
          </button>
        </div>
        <div className="space-y-2 max-h-[520px] overflow-y-auto">
          {auditLogs.map((l, idx) => (
            <div key={l._id || l.id || idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-white/5 flex flex-wrap justify-between gap-2 text-xs">
              <div><strong>[{l.module}] {l.action}</strong> — {l.target}<p className="text-[10px] text-slate-400">{l.actorEmail} ({l.hospitalId})</p></div>
              <span className="text-[10px] font-mono text-slate-400">{l.createdAt ? new Date(l.createdAt).toLocaleString() : ''}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- SUPPORT TICKETS ---
  if (activeSection === 'tickets') {
    const handleTicketUpdate = async (t, status) => {
      try {
        await axios.put(
          `${API_URL}/platform/tickets/${t._id || t.id}`,
          { status, resolutionNote: status === 'Resolved' ? 'Resolved by Platform Engineering' : 'In investigation queue' },
          authCfg(token)
        );
        dispatch(triggerToast(`Ticket marked ${status}.`, 'success'));
        loadSection();
      } catch {
        dispatch(triggerToast('Failed to update support ticket', 'error'));
      }
    };

    return (
      <div className="space-y-3 text-left">
        {tickets.map((t) => (
          <div key={t._id || t.id} className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-sky-500">{t.hospitalName || t.hospitalId} • {t.priority}</span>
              <h4 className="font-bold text-sm">{t.subject}</h4>
              <p className="text-xs text-slate-500">{t.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">{t.status}</span>
              {t.status !== 'Resolved' && (
                <button type="button" onClick={() => handleTicketUpdate(t, 'Resolved')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  Resolve
                </button>
              )}
            </div>
          </div>
        ))}
        {tickets.length === 0 && <p className="p-8 text-center text-xs text-slate-400">No support tickets logged.</p>}
      </div>
    );
  }

  // --- PLATFORM SETTINGS ---
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API_URL}/platform/settings`, settings, authCfg(token));
      dispatch(triggerToast('Platform SaaS settings saved.', 'success'));
    } catch {
      dispatch(triggerToast('Failed to save platform settings', 'error'));
    }
  };

  return (
    <form onSubmit={handleSaveSettings} className="max-w-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-3xl p-6 space-y-4 text-left">
      <h3 className="font-bold text-base flex items-center gap-2"><Settings className="w-5 h-5 text-sky-500" /> Global SaaS Platform Configuration</h3>
      <div>
        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Platform Name</label>
        <input value={settings.platformName} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
      </div>
      <div>
        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Support Contact Email</label>
        <input value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
      </div>
      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
        <span className="text-xs font-bold">Allow Public Hospital Self-Registration</span>
        <input type="checkbox" checked={Boolean(settings.allowPublicHospitalRegistration)} onChange={(e) => setSettings({ ...settings, allowPublicHospitalRegistration: e.target.checked })} />
      </div>
      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
        <span className="text-xs font-bold">Strict Hospital Session Tenant Lock</span>
        <input type="checkbox" checked={Boolean(settings.enforceStrictTenantLock)} onChange={(e) => setSettings({ ...settings, enforceStrictTenantLock: e.target.checked })} />
      </div>
      <button type="submit" className="px-5 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer">Save Platform Settings</button>
    </form>
  );
}
