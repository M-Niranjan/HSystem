import React, { useState, useEffect, useCallback, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { cachedGet, invalidateCache } from '../utils/requestCache';
import {
  ScanLine,
  CreditCard,
  Users,
  Package,
  HeartPulse,
  Building2,
  ShieldCheck,
  LifeBuoy,
  Download,
  RefreshCw,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Search,
  Printer,
  Pill
} from 'lucide-react';
import { triggerToast } from '../store/slices/medicareSlice';
import { getApiUrl } from '../utils/api';
import { exportRecordsToCsv } from '../utils/exportCsv';
import BoundedSelect from './BoundedSelect';
import MetricCard from './MetricCard';
import { DataTableSkeleton } from './ErrorPages';
import { MotionCrossfade, VirtualizedList } from './MotionPrimitives';

const API_URL = getApiUrl();

const authCfg = (token, hospitalId) => ({
  headers: {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(hospitalId ? { 'x-hospital-id': hospitalId } : {})
  }
});

/**
 * Shared SaaS Clinical & Operational Modules:
 * Radiology | Billing & Insurance | HR Management | Inventory | Nursing Care | Pharmacy Dispense | Departments | Audit | Support
 */
function SaaSModulesPanel({
  mode,
  hospitalId: explicitHospitalId,
  readOnlyPatient = false,
  subView = '',
  modalityFilter = '',
  sectionTitle = ''
}) {
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);
  const { pharmacyMeds } = useSelector((state) => state.data);
  const hospId = explicitHospitalId || user?.hospitalId || 'hosp_default_1';

  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [data, setData] = useState([]);
  const [billingSummary, setBillingSummary] = useState(null);

  // Forms per module
  const [radForm, setRadForm] = useState({ patientName: '', modality: 'X-Ray', bodyPart: '', clinicalNotes: '', fees: '140' });
  const [reportDraft, setReportDraft] = useState({ id: null, findings: '', impression: '' });
  const [billForm, setBillForm] = useState({ patientName: '', category: 'Consultation', label: '', amount: '', paymentMethod: 'Cash', insuranceProvider: '' });
  const [hrForm, setHrForm] = useState({ employeeName: '', department: 'Clinical Ops', recordType: 'Leave', leaveType: 'Annual Leave', baseSalary: '4500', notes: '' });
  const [invForm, setInvForm] = useState({ sku: '', name: '', category: 'Medical Supplies', quantity: '25', reorderLevel: '15', unit: 'Boxes', supplier: 'Medline Supply', unitCost: '20', location: 'Central Store' });
  const [nurseForm, setNurseForm] = useState({ patientName: '', wardBed: 'ICU-Bed-01', bp: '120/80', heartRate: '76', temperature: '98.6 F', spo2: '98', medicationGiven: '', careTask: '', handoverNote: '' });
  const [deptForm, setDeptForm] = useState({ name: '', head: '', description: '' });
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'Technical', priority: 'Medium', description: '' });
  const [dispenseForm, setDispenseForm] = useState({ medicineId: '', patientName: 'Alice Miller', quantity: '1' });

  const loadModuleData = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    try {
      const cfg = authCfg(token, hospId);
      const cacheKey = `saas:${hospId}:${mode}`;
      const payload = await cachedGet(
        cacheKey,
        async () => {
          if (mode === 'radiology') {
            const res = await axios.get(`${API_URL}/saas/radiology`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          if (mode === 'billing') {
            const res = await axios.get(`${API_URL}/saas/billing`, cfg);
            return {
              items: Array.isArray(res.data?.invoices) ? res.data.invoices : [],
              summary: res.data?.summary || null
            };
          }
          if (mode === 'hr') {
            const res = await axios.get(`${API_URL}/saas/hr`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          if (mode === 'inventory') {
            const res = await axios.get(`${API_URL}/saas/inventory`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          if (mode === 'nursing') {
            const res = await axios.get(`${API_URL}/saas/nursing`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          if (mode === 'pharmacy-dispense') {
            const res = await axios.get(`${API_URL}/saas/pharmacy/prescriptions`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          if (mode === 'departments') {
            const res = await axios.get(`${API_URL}/saas/departments?hospitalId=${hospId}`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          if (mode === 'audit') {
            const res = await axios.get(`${API_URL}/saas/audit-logs`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          if (mode === 'support') {
            const res = await axios.get(`${API_URL}/saas/tickets`, cfg);
            return { items: Array.isArray(res.data) ? res.data : [], summary: null };
          }
          return { items: [], summary: null };
        },
        { ttlMs: 12000, force: forceRefresh === true }
      );
      setData(payload.items);
      if (mode === 'billing') {
        setBillingSummary(payload.summary);
      }
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [mode, token, hospId]);

  const reloadFresh = () => {
    invalidateCache(`saas:${hospId}`);
    return loadModuleData(true);
  };

  useEffect(() => {
    setSearch('');
    if (mode === 'radiology') {
      if (subView === 'requests') setStatusFilter('Requested');
      else if (subView === 'appointments') setStatusFilter('Scheduled');
      else if (subView === 'reports') setStatusFilter('Verified');
      else setStatusFilter('ALL');
      if (modalityFilter) {
        setRadForm((prev) => ({ ...prev, modality: modalityFilter }));
      }
    } else if (mode === 'billing') {
      if (subView === 'refunds') setStatusFilter('Refunded');
      else setStatusFilter('ALL');
    } else if (mode === 'hr') {
      const hrTypeMap = {
        attendance: 'Attendance',
        shifts: 'Shift',
        leave: 'Leave',
        payroll: 'Payroll',
        recruitment: 'Leave',
        performance: 'Leave'
      };
      if (hrTypeMap[subView]) {
        setHrForm((prev) => ({ ...prev, recordType: hrTypeMap[subView] }));
      }
      setStatusFilter('ALL');
    } else {
      setStatusFilter('ALL');
    }
    loadModuleData(false);
  }, [loadModuleData, mode, subView, modalityFilter]);

  const query = search.trim().toLowerCase();

  // Realistic Shimmer Skeleton during first-time empty load without flickering on background refreshes
  if (loading && data.length === 0) {
    return (
      <MotionCrossfade stateKey={`skeleton:${mode}`}>
        <div className="max-w-7xl mx-auto">
          <DataTableSkeleton rows={5} />
        </div>
      </MotionCrossfade>
    );
  }

  // --- RADIOLOGY VIEW ---
  if (mode === 'radiology') {
    const filtered = data.filter((o) => {
      if (modalityFilter && String(o.modality || '').toLowerCase() !== modalityFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (!query) return true;
      return `${o.patientName} ${o.modality} ${o.bodyPart} ${o.doctorName}`.toLowerCase().includes(query);
    });

    const handleCreateOrder = async (e) => {
      e.preventDefault();
      try {
        await axios.post(`${API_URL}/saas/radiology`, radForm, authCfg(token, hospId));
        dispatch(triggerToast(`Radiology ${radForm.modality} order submitted.`, 'success'));
        setRadForm({ patientName: '', modality: 'X-Ray', bodyPart: '', clinicalNotes: '', fees: '140' });
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Failed to submit radiology order', 'error'));
      }
    };

    const handleVerifyReport = async (e) => {
      e.preventDefault();
      try {
        await axios.put(
          `${API_URL}/saas/radiology/${reportDraft.id}`,
          { status: 'Verified', findings: reportDraft.findings, impression: reportDraft.impression },
          authCfg(token, hospId)
        );
        dispatch(triggerToast('Imaging report verified and billed to patient.', 'success'));
        setReportDraft({ id: null, findings: '', impression: '' });
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Verification failed', 'error'));
      }
    };

    return (
      <div className="max-w-7xl mx-auto space-y-6 text-left">
        {(sectionTitle || modalityFilter) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-xs">
            <span className="font-extrabold text-sky-700 dark:text-sky-300">
              {sectionTitle || `${modalityFilter} Imaging Procedures`}
            </span>
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Showing {filtered.length} matching imaging record(s)
            </span>
          </div>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <MetricCard title="Total Scans" value={data.length} icon={ScanLine} color="bg-sky-500/10 text-sky-500 border-sky-500/20" />
          <MetricCard title="Pending Requests" value={data.filter((d) => d.status === 'Requested').length} icon={AlertTriangle} color="bg-amber-500/10 text-amber-500 border-amber-500/20" />
          <MetricCard title="Verified Reports" value={data.filter((d) => d.status === 'Verified').length} icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-500 border-emerald-500/20" />
          <MetricCard title="Modalities Active" value="X-Ray • CT • MRI • US" icon={Building2} color="bg-indigo-500/10 text-indigo-500 border-indigo-500/20" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient, modality, scan..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs"
              />
            </div>
            <div className="w-40">
              <BoundedSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'Requested', label: 'Requested' },
                  { value: 'Scheduled', label: 'Scheduled' },
                  { value: 'Verified', label: 'Verified' }
                ]}
                triggerClassName="py-2"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={reloadFresh} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={() =>
                exportRecordsToCsv(
                  'radiology-reports.csv',
                  [
                    { label: 'Patient', key: 'patientName' },
                    { label: 'Modality', key: 'modality' },
                    { label: 'Region', key: 'bodyPart' },
                    { label: 'Status', key: 'status' },
                    { label: 'Impression', key: 'impression' }
                  ],
                  filtered
                )
              }
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${readOnlyPatient ? '' : 'lg:grid-cols-12'} gap-6`}>
          {!readOnlyPatient && (
            <form onSubmit={handleCreateOrder} className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3.5 h-fit">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-500" /> Schedule / Request Imaging
              </h3>
              <input
                required
                value={radForm.patientName}
                onChange={(e) => setRadForm({ ...radForm, patientName: e.target.value })}
                placeholder="Patient Full Name *"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <BoundedSelect
                value={radForm.modality}
                onChange={(m) => setRadForm({ ...radForm, modality: m })}
                options={[
                  { value: 'X-Ray', label: 'Digital X-Ray' },
                  { value: 'CT Scan', label: 'CT Scan' },
                  { value: 'MRI', label: '3T MRI Scan' },
                  { value: 'Ultrasound', label: 'Ultrasound / Doppler' }
                ]}
              />
              <input
                required
                value={radForm.bodyPart}
                onChange={(e) => setRadForm({ ...radForm, bodyPart: e.target.value })}
                placeholder="Body Part / Protocol (e.g. Chest PA)"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="number"
                value={radForm.fees}
                onChange={(e) => setRadForm({ ...radForm, fees: e.target.value })}
                placeholder="Imaging Fee ($)"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <textarea
                rows={2}
                value={radForm.clinicalNotes}
                onChange={(e) => setRadForm({ ...radForm, clinicalNotes: e.target.value })}
                placeholder="Clinical indication..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer">
                Submit Imaging Order
              </button>
            </form>
          )}

          <div className={`${readOnlyPatient ? '' : 'lg:col-span-8'} space-y-3`}>
            {filtered.length === 0 ? (
              <div className="p-8 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-400">
                No radiology imaging records found for this filter.
              </div>
            ) : (
              filtered.map((order) => (
                <div key={order._id || order.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300">
                        {order.modality}
                      </span>
                      <h4 className="font-bold text-sm mt-1">
                        {order.patientName} — {order.bodyPart}
                      </h4>
                      <p className="text-[11px] text-slate-500">Ordered by {order.doctorName || 'Clinician'} • {order.scheduledDate || 'Scheduled'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${order.status === 'Verified' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                        {order.status}
                      </span>
                      {!readOnlyPatient && order.status !== 'Verified' && (
                        <button
                          type="button"
                          onClick={() => setReportDraft({ id: order._id || order.id, findings: '', impression: '' })}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Verify Report
                        </button>
                      )}
                    </div>
                  </div>
                  {order.findings && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs space-y-1">
                      <p><strong>Findings:</strong> {order.findings}</p>
                      <p><strong>Impression:</strong> {order.impression}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {reportDraft.id && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <form onSubmit={handleVerifyReport} className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 p-6 space-y-4">
              <h3 className="font-bold text-base">Verify & Release Imaging Report</h3>
              <textarea
                required
                rows={3}
                value={reportDraft.findings}
                onChange={(e) => setReportDraft({ ...reportDraft, findings: e.target.value })}
                placeholder="Radiological observations & measurements..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                required
                value={reportDraft.impression}
                onChange={(e) => setReportDraft({ ...reportDraft, impression: e.target.value })}
                placeholder="Diagnostic Impression *"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReportDraft({ id: null, findings: '', impression: '' })} className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Verify & Release</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // --- BILLING & INSURANCE VIEW ---
  if (mode === 'billing') {
    const filtered = data.filter((inv) => {
      if (statusFilter !== 'ALL' && inv.paymentStatus !== statusFilter) return false;
      if (!query) return true;
      return `${inv.invoiceNumber} ${inv.patientName} ${inv.category}`.toLowerCase().includes(query);
    });

    const handleCreateBill = async (e) => {
      e.preventDefault();
      try {
        await axios.post(`${API_URL}/saas/billing`, billForm, authCfg(token, hospId));
        dispatch(triggerToast('Invoice created cleanly.', 'success'));
        setBillForm({ patientName: '', category: 'Consultation', label: '', amount: '', paymentMethod: 'Cash', insuranceProvider: '' });
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Failed to create invoice', 'error'));
      }
    };

    const handlePay = async (inv) => {
      try {
        await axios.put(`${API_URL}/saas/billing/${inv._id || inv.id}/pay`, { paymentMethod: 'Card' }, authCfg(token, hospId));
        dispatch(triggerToast(`Invoice ${inv.invoiceNumber} settled.`, 'success'));
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Payment failed', 'error'));
      }
    };

    const handleRefund = async (inv) => {
      if (!window.confirm(`Confirm refund of $${inv.paidAmount} for invoice ${inv.invoiceNumber}?`)) return;
      try {
        await axios.post(`${API_URL}/saas/billing/${inv._id || inv.id}/refund`, { reason: 'Authorized billing refund' }, authCfg(token, hospId));
        dispatch(triggerToast(`Refund processed for ${inv.invoiceNumber}.`, 'info'));
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Refund failed', 'error'));
      }
    };

    const handleClaim = async (inv, claimStatus) => {
      try {
        await axios.put(`${API_URL}/saas/billing/${inv._id || inv.id}/claim`, { claimStatus }, authCfg(token, hospId));
        dispatch(triggerToast(`Insurance claim marked ${claimStatus}.`, 'success'));
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Claim update failed', 'error'));
      }
    };

    return (
      <div className="max-w-7xl mx-auto space-y-6 text-left">
        {sectionTitle && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
            <span className="font-extrabold text-emerald-700 dark:text-emerald-300">{sectionTitle}</span>
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Showing {filtered.length} invoice(s)
            </span>
          </div>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <MetricCard title="Net Collected" value={`$${billingSummary?.netRevenue ?? 0}`} icon={CreditCard} color="bg-emerald-500/10 text-emerald-500 border-emerald-500/20" />
          <MetricCard title="Pending Receivables" value={`$${billingSummary?.pendingReceivables ?? 0}`} icon={AlertTriangle} color="bg-amber-500/10 text-amber-500 border-amber-500/20" />
          <MetricCard title="Refunds Issued" value={`$${billingSummary?.totalRefunded ?? 0}`} icon={RefreshCw} color="bg-rose-500/10 text-rose-500 border-rose-500/20" />
          <MetricCard title="Insurance Claims" value={billingSummary?.insuranceClaimsPending ?? 0} icon={ShieldCheck} color="bg-sky-500/10 text-sky-500 border-sky-500/20" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice #, patient..." className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs" />
            </div>
            <div className="w-40">
              <BoundedSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'ALL', label: 'All Invoices' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Paid', label: 'Paid' },
                  { value: 'Refunded', label: 'Refunded' }
                ]}
                triggerClassName="py-2"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={() =>
                exportRecordsToCsv(
                  'financial-invoices.csv',
                  [
                    { label: 'Invoice #', key: 'invoiceNumber' },
                    { label: 'Patient', key: 'patientName' },
                    { label: 'Category', key: 'category' },
                    { label: 'Total ($)', key: 'totalAmount' },
                    { label: 'Status', key: 'paymentStatus' },
                    { label: 'Insurance', key: 'insuranceClaimStatus' }
                  ],
                  filtered
                )
              }
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${readOnlyPatient ? '' : 'lg:grid-cols-12'} gap-6`}>
          {!readOnlyPatient && (
            <form onSubmit={handleCreateBill} className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3 h-fit">
              <h3 className="font-bold text-sm">Generate New Invoice</h3>
              <input required value={billForm.patientName} onChange={(e) => setBillForm({ ...billForm, patientName: e.target.value })} placeholder="Patient Full Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
              <BoundedSelect
                value={billForm.category}
                onChange={(c) => setBillForm({ ...billForm, category: c })}
                options={[
                  { value: 'Consultation', label: 'Consultation' },
                  { value: 'Admission', label: 'Admission & Ward' },
                  { value: 'Pharmacy', label: 'Pharmacy' },
                  { value: 'Laboratory', label: 'Laboratory' },
                  { value: 'Radiology', label: 'Radiology' }
                ]}
              />
              <input required value={billForm.label} onChange={(e) => setBillForm({ ...billForm, label: e.target.value })} placeholder="Line Item Description *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
              <input required type="number" min="1" value={billForm.amount} onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })} placeholder="Amount ($) *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
              <input value={billForm.insuranceProvider} onChange={(e) => setBillForm({ ...billForm, insuranceProvider: e.target.value, paymentMethod: e.target.value ? 'Insurance' : 'Cash' })} placeholder="Insurance Provider (Optional)" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer">
                Create Invoice
              </button>
            </form>
          )}

          <div className={`${readOnlyPatient ? '' : 'lg:col-span-8'} bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-white/10 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Invoice</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {filtered.map((inv) => (
                    <tr key={inv._id || inv.id}>
                      <td className="py-3 px-4">
                        <p className="font-bold">{inv.invoiceNumber}</p>
                        <p className="text-[10px] text-slate-400">{inv.category}</p>
                      </td>
                      <td className="py-3 px-4 font-semibold">{inv.patientName}</td>
                      <td className="py-3 px-4 font-extrabold">${inv.totalAmount}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${inv.paymentStatus === 'Paid' ? 'bg-emerald-500/15 text-emerald-500' : inv.paymentStatus === 'Refunded' ? 'bg-rose-500/15 text-rose-500' : 'bg-amber-500/15 text-amber-500'}`}>
                          {inv.paymentStatus}
                        </span>
                        {inv.insuranceClaimStatus && inv.insuranceClaimStatus !== 'None' && (
                          <p className="text-[10px] text-sky-500 font-bold mt-1">Claim: {inv.insuranceClaimStatus}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {inv.paymentStatus === 'Pending' && (
                          <button type="button" onClick={() => handlePay(inv)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer">
                            {readOnlyPatient ? 'Pay Now' : 'Settle Paid'}
                          </button>
                        )}
                        {!readOnlyPatient && inv.paymentStatus === 'Paid' && (
                          <button type="button" onClick={() => handleRefund(inv)} className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[10px] font-bold cursor-pointer">
                            Refund
                          </button>
                        )}
                        {!readOnlyPatient && inv.insuranceClaimStatus === 'Submitted' && (
                          <button type="button" onClick={() => handleClaim(inv, 'Approved')} className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[10px] font-bold cursor-pointer">
                            Approve Claim
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-400">No invoices found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- HR MANAGEMENT VIEW ---
  if (mode === 'hr') {
    const handleCreateHR = async (e) => {
      e.preventDefault();
      try {
        await axios.post(`${API_URL}/saas/hr`, hrForm, authCfg(token, hospId));
        dispatch(triggerToast(`HR ${hrForm.recordType} record saved.`, 'success'));
        setHrForm({ ...hrForm, employeeName: '', notes: '' });
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Failed to save HR record', 'error'));
      }
    };

    const handleHRStatus = async (rec, nextStatus) => {
      try {
        await axios.put(`${API_URL}/saas/hr/${rec._id || rec.id}/status`, { status: nextStatus }, authCfg(token, hospId));
        dispatch(triggerToast(`Updated ${rec.employeeName} -> ${nextStatus}`, 'success'));
        reloadFresh();
      } catch {
        dispatch(triggerToast('Failed to update status', 'error'));
      }
    };

    return (
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
        <form onSubmit={handleCreateHR} className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3 h-fit">
          <h3 className="font-bold text-sm flex items-center gap-2"><Users className="w-4 h-4 text-emerald-500" /> HR Attendance, Leave &amp; Payroll</h3>
          <BoundedSelect
            value={hrForm.recordType}
            onChange={(t) => setHrForm({ ...hrForm, recordType: t })}
            options={[
              { value: 'Leave', label: 'Leave Application' },
              { value: 'Shift', label: 'Shift Roster' },
              { value: 'Payroll', label: 'Monthly Payroll' },
              { value: 'Attendance', label: 'Daily Attendance' }
            ]}
          />
          <input required value={hrForm.employeeName} onChange={(e) => setHrForm({ ...hrForm, employeeName: e.target.value })} placeholder="Employee Full Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <input value={hrForm.department} onChange={(e) => setHrForm({ ...hrForm, department: e.target.value })} placeholder="Department" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          {hrForm.recordType === 'Payroll' && (
            <input type="number" value={hrForm.baseSalary} onChange={(e) => setHrForm({ ...hrForm, baseSalary: e.target.value })} placeholder="Net Pay ($)" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          )}
          <input value={hrForm.notes} onChange={(e) => setHrForm({ ...hrForm, notes: e.target.value })} placeholder="Remarks / Shift Slot" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs cursor-pointer">Save HR Entry</button>
        </form>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Workforce Attendance, Leave &amp; Payroll ({data.length})</h3>
            <button type="button" onClick={() => exportRecordsToCsv('hr-records.csv', [{ label: 'Employee', key: 'employeeName' }, { label: 'Type', key: 'recordType' }, { label: 'Dept', key: 'department' }, { label: 'Status', key: 'status' }], data)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
          <div className="space-y-2.5">
            {data.map((r) => (
              <div key={r._id || r.id} className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase text-emerald-500">{r.recordType} • {r.department}</span>
                  <h4 className="font-bold text-sm">{r.employeeName}</h4>
                  <p className="text-[11px] text-slate-400">{r.notes || r.shiftSlot}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">{r.status}</span>
                  {r.recordType === 'Leave' && r.status === 'Pending' && (
                    <>
                      <button type="button" onClick={() => handleHRStatus(r, 'Approved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer">Approve</button>
                      <button type="button" onClick={() => handleHRStatus(r, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[10px] font-bold cursor-pointer">Reject</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- INVENTORY VIEW ---
  if (mode === 'inventory') {
    const handleAddItem = async (e) => {
      e.preventDefault();
      try {
        await axios.post(`${API_URL}/saas/inventory`, invForm, authCfg(token, hospId));
        dispatch(triggerToast('Inventory supply added.', 'success'));
        setInvForm({ ...invForm, sku: '', name: '' });
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Failed to add inventory item', 'error'));
      }
    };

    const handleAdjust = async (item, delta) => {
      const nextQty = Number(item.quantity || 0) + delta;
      if (nextQty < 0) {
        dispatch(triggerToast('Inventory cannot drop below 0 units.', 'error'));
        return;
      }
      const targetId = item._id || item.id;
      const previousSnapshot = data;
      // Optimistic quantity + status reflection
      setData((prev) =>
        prev.map((row) =>
          (row._id || row.id) === targetId
            ? {
                ...row,
                quantity: nextQty,
                status: nextQty <= Number(row.reorderLevel || 10) ? 'Low Stock' : 'In Stock'
              }
            : row
        )
      );
      try {
        await axios.put(`${API_URL}/saas/inventory/${targetId}`, { quantity: nextQty }, authCfg(token, hospId));
        invalidateCache(`saas:${hospId}:inventory`);
      } catch (err) {
        setData(previousSnapshot);
        dispatch(triggerToast(err.response?.data?.message || 'Stock adjustment failed — changes rolled back.', 'error'));
      }
    };

    return (
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
        <form onSubmit={handleAddItem} className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3 h-fit">
          <h3 className="font-bold text-sm flex items-center gap-2"><Package className="w-4 h-4 text-amber-500" /> Add Medical Supply / Asset</h3>
          <input required value={invForm.sku} onChange={(e) => setInvForm({ ...invForm, sku: e.target.value })} placeholder="SKU Code (e.g. SUP-009) *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <input required value={invForm.name} onChange={(e) => setInvForm({ ...invForm, name: e.target.value })} placeholder="Item Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <BoundedSelect
            value={invForm.category}
            onChange={(c) => setInvForm({ ...invForm, category: c })}
            options={[
              { value: 'Medical Supplies', label: 'Medical Supplies' },
              { value: 'Equipment', label: 'Clinical Equipment' },
              { value: 'Surgical', label: 'Surgical Kits' },
              { value: 'PPE', label: 'PPE Gear' }
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min="0" value={invForm.quantity} onChange={(e) => setInvForm({ ...invForm, quantity: e.target.value })} placeholder="Qty" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            <input value={invForm.location} onChange={(e) => setInvForm({ ...invForm, location: e.target.value })} placeholder="Location" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs cursor-pointer">Register Supply Item</button>
        </form>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Hospital Supplies &amp; Biomedical Equipment ({data.length})</h3>
            <button type="button" onClick={() => exportRecordsToCsv('inventory-stock.csv', [{ label: 'SKU', key: 'sku' }, { label: 'Item', key: 'name' }, { label: 'Qty', key: 'quantity' }, { label: 'Status', key: 'status' }, { label: 'Location', key: 'location' }], data)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
          <div className="space-y-2.5">
            {data.map((item) => (
              <div key={item._id || item.id} className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-400">{item.sku} • {item.location}</span>
                  <h4 className="font-bold text-sm">{item.name}</h4>
                  <p className="text-[11px] text-slate-500">{item.category} • Supplier: {item.supplier}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${item.status === 'In Stock' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                    {item.quantity} {item.unit} ({item.status})
                  </span>
                  <button type="button" onClick={() => handleAdjust(item, -1)} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black cursor-pointer">-</button>
                  <button type="button" onClick={() => handleAdjust(item, 5)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+5</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- NURSING VITALS & HANDOVER VIEW ---
  if (mode === 'nursing') {
    const handleAddNurseLog = async (e) => {
      e.preventDefault();
      try {
        await axios.post(`${API_URL}/saas/nursing`, nurseForm, authCfg(token, hospId));
        dispatch(triggerToast('Patient vitals & care task recorded.', 'success'));
        setNurseForm({ ...nurseForm, patientName: '', medicationGiven: '', careTask: '', handoverNote: '' });
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Failed to log vitals', 'error'));
      }
    };

    const handleToggleTask = async (log) => {
      const targetId = log._id || log.id;
      const previousSnapshot = data;
      // Optimistic task toggle with automatic rollback on network failure
      setData((prev) =>
        prev.map((row) =>
          (row._id || row.id) === targetId ? { ...row, completed: !row.completed } : row
        )
      );
      try {
        await axios.put(`${API_URL}/saas/nursing/${targetId}/toggle`, {}, authCfg(token, hospId));
        invalidateCache(`saas:${hospId}:nursing`);
      } catch {
        setData(previousSnapshot);
        dispatch(triggerToast('Could not update task status — reverted.', 'error'));
      }
    };

    return (
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
        <form onSubmit={handleAddNurseLog} className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3 h-fit">
          <h3 className="font-bold text-sm flex items-center gap-2"><HeartPulse className="w-4 h-4 text-rose-500" /> Record Vitals &amp; Nursing Note</h3>
          <input required value={nurseForm.patientName} onChange={(e) => setNurseForm({ ...nurseForm, patientName: e.target.value })} placeholder="Patient Full Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input value={nurseForm.bp} onChange={(e) => setNurseForm({ ...nurseForm, bp: e.target.value })} placeholder="BP (120/80)" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            <input value={nurseForm.heartRate} onChange={(e) => setNurseForm({ ...nurseForm, heartRate: e.target.value })} placeholder="HR (bpm)" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            <input value={nurseForm.temperature} onChange={(e) => setNurseForm({ ...nurseForm, temperature: e.target.value })} placeholder="Temp (98.6 F)" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            <input value={nurseForm.spo2} onChange={(e) => setNurseForm({ ...nurseForm, spo2: e.target.value })} placeholder="SpO2 (%)" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          </div>
          <input value={nurseForm.medicationGiven} onChange={(e) => setNurseForm({ ...nurseForm, medicationGiven: e.target.value })} placeholder="Medication Administered" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <input value={nurseForm.careTask} onChange={(e) => setNurseForm({ ...nurseForm, careTask: e.target.value })} placeholder="Care Task / Handover Note" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs cursor-pointer">Save Clinical Log</button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          {data.map((log) => (
            <div key={log._id || log.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm">{log.patientName} <span className="text-[11px] font-normal text-slate-400">• {log.wardBed}</span></h4>
                  <p className="text-[11px] text-slate-500">By {log.nurseName}</p>
                </div>
                {log.careTask && (
                  <button
                    type="button"
                    onClick={() => handleToggleTask(log)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold cursor-pointer ${log.taskCompleted ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}
                  >
                    {log.taskCompleted ? '✓ Task Done' : 'Mark Care Task Done'}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">BP: {log.bp}</span>
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">HR: {log.heartRate} bpm</span>
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">Temp: {log.temperature}</span>
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">SpO2: {log.spo2}%</span>
              </div>
              {log.medicationGiven && <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Med Administered: {log.medicationGiven}</p>}
              {(log.handoverNote || log.careTask) && <p className="text-xs text-slate-500">{log.careTask} {log.handoverNote}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- CONNECTED PHARMACY PRESCRIPTION DISPENSE ---
  if (mode === 'pharmacy-dispense') {
    const handleDispense = async (e) => {
      e.preventDefault();
      try {
        const res = await axios.post(`${API_URL}/saas/pharmacy/dispense`, dispenseForm, authCfg(token, hospId));
        dispatch(triggerToast(`Dispensed cleanly & generated invoice ${res.data?.invoice?.invoiceNumber || ''}!`, 'success'));
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Dispense failed', 'error'));
      }
    };

    return (
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
        <form onSubmit={handleDispense} className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3 h-fit">
          <h3 className="font-bold text-sm flex items-center gap-2"><Pill className="w-4 h-4 text-purple-500" /> Dispense Medication &amp; Generate Bill</h3>
          <BoundedSelect
            value={dispenseForm.medicineId}
            onChange={(id) => setDispenseForm({ ...dispenseForm, medicineId: id })}
            options={
              (pharmacyMeds || []).length > 0
                ? pharmacyMeds.map((m) => ({
                    value: m._id || m.id,
                    label: `${m.name} (Stock: ${m.stockQuantity})`
                  }))
                : [{ value: '', label: 'Open Pharmacy Stock tab first to load medicines', disabled: true }]
            }
          />
          <input required value={dispenseForm.patientName} onChange={(e) => setDispenseForm({ ...dispenseForm, patientName: e.target.value })} placeholder="Patient Full Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <input required type="number" min="1" value={dispenseForm.quantity} onChange={(e) => setDispenseForm({ ...dispenseForm, quantity: e.target.value })} placeholder="Quantity to Dispense *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <button type="submit" disabled={!dispenseForm.medicineId} className="w-full py-2.5 rounded-xl bg-purple-600 disabled:opacity-50 text-white font-bold text-xs cursor-pointer">
            Verify &amp; Dispense Prescription
          </button>
        </form>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3">
          <h3 className="font-bold text-sm">Active Physician E-Prescriptions ({data.length})</h3>
          {data.map((p) => (
            <div key={p._id || p.id} className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm">{p.diagnosis}</h4>
                <span className="text-[10px] font-bold text-slate-400">{p.date}</span>
              </div>
              <p className="text-[11px] text-slate-500">Prescribed by {p.doctorName}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(p.medicines || []).map((m, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-300 text-[11px] font-semibold">
                    {m.name} {m.dosage} ({m.frequency})
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- DEPARTMENTS VIEW ---
  if (mode === 'departments') {
    const handleAddDept = async (e) => {
      e.preventDefault();
      try {
        await axios.post(`${API_URL}/saas/departments`, deptForm, authCfg(token, hospId));
        dispatch(triggerToast('Department registered cleanly.', 'success'));
        setDeptForm({ name: '', head: '', description: '' });
        reloadFresh();
      } catch (err) {
        dispatch(triggerToast(err.response?.data?.message || 'Failed to add department', 'error'));
      }
    };

    return (
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
        <form onSubmit={handleAddDept} className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3 h-fit">
          <h3 className="font-bold text-sm">Add Clinical Department</h3>
          <input required value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} placeholder="Department Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <input value={deptForm.head} onChange={(e) => setDeptForm({ ...deptForm, head: e.target.value })} placeholder="Department Head (e.g. Dr. Sharma)" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <textarea rows={2} value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} placeholder="Clinical scope..." className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs cursor-pointer">Create Department</button>
        </form>
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
          {data.map((d) => (
            <div key={d._id || d.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1.5">
              <h4 className="font-extrabold text-sm">{d.name}</h4>
              <p className="text-[11px] text-emerald-500 font-bold">Lead: {d.head || 'Assigned Physician'}</p>
              <p className="text-xs text-slate-500">{d.description}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- AUDIT LOGS VIEW ---
  if (mode === 'audit') {
    return (
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 text-left">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-500" /> Security &amp; Compliance Audit Trail</h3>
          <button type="button" onClick={() => exportRecordsToCsv('hospital-audit-logs.csv', [{ label: 'Time', key: 'createdAt' }, { label: 'Actor', key: 'actorEmail' }, { label: 'Module', key: 'module' }, { label: 'Action', key: 'action' }, { label: 'Target', key: 'target' }], data)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export Logs
          </button>
        </div>
        <VirtualizedList
          items={data}
          itemHeight={64}
          containerHeight={520}
          className="max-h-[520px] hide-scrollbar"
          renderItem={(log, i) => (
            <div key={log._id || log.id || i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-extrabold text-emerald-600 dark:text-emerald-400">[{log.module}]</span>{' '}
                <strong>{log.action}</strong> — {log.target}
                <p className="text-[10px] text-slate-400">Actor: {log.actorEmail} ({log.actorRole})</p>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">{log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}</span>
            </div>
          )}
        />
      </div>
    );
  }

  // --- SUPPORT TICKETS VIEW ---
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/saas/tickets`, ticketForm, authCfg(token, hospId));
      dispatch(triggerToast('Support ticket raised with SaaS Platform Support.', 'success'));
      setTicketForm({ subject: '', category: 'Technical', priority: 'Medium', description: '' });
      reloadFresh();
    } catch (err) {
      dispatch(triggerToast(err.response?.data?.message || 'Failed to submit ticket', 'error'));
    }
  };

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
      <form onSubmit={handleCreateTicket} className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-3 h-fit">
        <h3 className="font-bold text-sm flex items-center gap-2"><LifeBuoy className="w-4 h-4 text-sky-500" /> Raise Platform Support Ticket</h3>
        <input required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Ticket Subject *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
        <BoundedSelect
          value={ticketForm.priority}
          onChange={(p) => setTicketForm({ ...ticketForm, priority: p })}
          options={[
            { value: 'Low', label: 'Low Priority' },
            { value: 'Medium', label: 'Medium Priority' },
            { value: 'High', label: 'High Priority' },
            { value: 'Critical', label: 'Critical SLA' }
          ]}
        />
        <textarea required rows={3} value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} placeholder="Describe issue or request..." className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
        <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold text-xs cursor-pointer">Submit Ticket</button>
      </form>
      <div className="lg:col-span-8 space-y-3">
        {data.map((t) => (
          <div key={t._id || t.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">{t.subject}</h4>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-500">{t.status}</span>
            </div>
            <p className="text-xs text-slate-500">{t.description}</p>
            {t.resolutionNote && <p className="text-[11px] text-emerald-500 font-semibold">Platform Reply: {t.resolutionNote}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(SaaSModulesPanel);
