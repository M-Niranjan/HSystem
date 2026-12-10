import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { MODAL_SPRING_VARIANTS, EASE_CROSSFADE } from '../utils/motionSystem';
import { MotionStaggerGrid, MotionStaggerItem, SpotlightCard, IncrementalList } from '../components/MotionPrimitives';
import {
  fetchUnifiedPatientDashboardThunk,
  respondToConsentThunk,
  revokeConsentThunk,
  linkHospitalThunk,
  updateGlobalPatientProfileThunk
} from '../store/slices/dataSlice';
import {
  setView,
  setPatientDashboardTab,
  triggerToast,
  fetchPublicHospitalsThunk,
  fetchDoctorsThunk,
  bookMedicareAppointmentThunk
} from '../store/slices/medicareSlice';
import { pushAppHistory } from '../utils/router';
import { addNotification } from '../utils/notifications';
import BoundedSelect from '../components/BoundedSelect';
import DashboardShell from '../components/DashboardShell';
import UnifiedSettingsPanel from '../components/UnifiedSettingsPanel';
import {
  Building2,
  Calendar,
  FileText,
  Pill,
  FlaskConical,
  ShieldCheck,
  AlertCircle,
  CreditCard,
  Plus,
  Search,
  Filter,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
  MapPin,
  Lock,
  Share2,
  History,
  Sparkles,
  Eye,
  RefreshCw,
  AlertTriangle,
  ChevronRight,
  Shield,
  Stethoscope,
  Activity,
  Pencil,
  ScanLine,
  Lock as LockIcon
} from 'lucide-react';
import EditProfileModal from '../components/EditProfileModal';
import SaaSModulesPanel from '../components/SaaSModulesPanel';
import { buildPatientNavGroups } from '../config/navigationConfig';

export default function UnifiedPatientDashboard({ initialTab = 'overview', theme, setTheme }) {
  const dispatch = useDispatch();
  const { unifiedDashboard, globalProfile, loading } = useSelector(state => state.data);
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const { patientDashboardTab, publicHospitals, selectedHospital, doctors } = useSelector(state => state.medicare);

  const [activeTab, setActiveTab] = useState(patientDashboardTab || initialTab);
  const [doctorFilter, setDoctorFilter] = useState('');
  const [bookingForm, setBookingForm] = useState(() => ({
    doctorId: '',
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    slot: '10:00 AM',
    notes: ''
  }));
  const [bookingBusy, setBookingBusy] = useState(false);
  const [selectedHospitalFilter, setSelectedHospitalFilter] = useState(() => {
    try {
      return sessionStorage.getItem('medicare_patient_hosp_filter') || 'ALL';
    } catch {
      return 'ALL';
    }
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    try {
      return sessionStorage.getItem('medicare_patient_search') || '';
    } catch {
      return '';
    }
  });
  const [activeModal, setActiveModal] = useState(null); // 'prescription' | 'labReport' | 'emergencyCard' | 'linkHospital' | 'consentModal'
  const [selectedDoc, setSelectedDoc] = useState(null);

  useEffect(() => {
    try {
      sessionStorage.setItem('medicare_patient_hosp_filter', selectedHospitalFilter);
      sessionStorage.setItem('medicare_patient_search', searchQuery);
    } catch {
      // Ignore storage restrictions
    }
  }, [selectedHospitalFilter, searchQuery]);

  // Sync activeTab whenever patientDashboardTab changes in Redux (e.g. from Footer or Drawer links)
  useEffect(() => {
    if (patientDashboardTab) {
      setActiveTab(patientDashboardTab);
    }
  }, [patientDashboardTab]);

  // Link Hospital Form State
  const [linkForm, setLinkForm] = useState({
    hospitalId: '',
    verificationType: 'ABHA Health ID',
    verificationValue: ''
  });

  // Consent Response State
  const [selectedConsent, setSelectedConsent] = useState(null);
  const [consentPermittedCategories, setConsentPermittedCategories] = useState(['medical_history', 'prescriptions', 'lab_reports']);
  const [consentExpiryDays, setConsentExpiryDays] = useState(30);

  useEffect(() => {
    if (!Array.isArray(publicHospitals) || publicHospitals.length === 0) {
      dispatch(fetchPublicHospitalsThunk());
    }
  }, [dispatch, publicHospitals]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchUnifiedPatientDashboardThunk());
      if (!Array.isArray(doctors) || doctors.length === 0) {
        dispatch(fetchDoctorsThunk());
      }
    }
  }, [dispatch, isAuthenticated, doctors]);

  const handleSelectPatientTab = (tabId) => {
    setActiveTab(tabId);
    dispatch(setPatientDashboardTab(tabId));
    pushAppHistory('patient-dashboard', tabId);
  };

  const handleInlineBookSubmit = async (e) => {
    e.preventDefault();
    const chosenDoc = (doctors || []).find((d) => String(d._id || d.id) === String(bookingForm.doctorId)) || doctors?.[0];
    if (!chosenDoc) {
      dispatch(triggerToast('Please select a doctor to schedule your appointment.', 'error'));
      return;
    }
    setBookingBusy(true);
    try {
      await dispatch(
        bookMedicareAppointmentThunk({
          type: 'Doctor',
          doctorId: chosenDoc._id || chosenDoc.id,
          doctorName: chosenDoc.name,
          patientId: user?.id || user?._id,
          patientName: user?.fullName || 'Patient',
          patientEmail: user?.email || '',
          hospitalId: chosenDoc.hospitalId || selectedHospital?._id || user?.hospitalId || 'hosp_default_1',
          date: bookingForm.date,
          slot: bookingForm.slot,
          fees: Number(chosenDoc.fees || 150),
          notes: bookingForm.notes || 'Booked from Patient Portal'
        })
      ).unwrap();
      dispatch(triggerToast(`Appointment booked with ${chosenDoc.name} on ${bookingForm.date}!`, 'success'));
      setBookingForm((b) => ({ ...b, notes: '' }));
      handleSelectPatientTab('appointments');
    } catch (err) {
      dispatch(triggerToast(typeof err === 'string' ? err : 'Unable to complete booking.', 'error'));
    } finally {
      setBookingBusy(false);
    }
  };

  const handleRefresh = () => {
    dispatch(fetchUnifiedPatientDashboardThunk())
      .unwrap()
      .then(() => dispatch(triggerToast('Unified records synchronized across all linked hospitals.', 'success')))
      .catch((err) => dispatch(triggerToast(err || 'Failed to refresh records', 'error')));
  };

  const handleApproveConsent = (consent) => {
    dispatch(respondToConsentThunk({
      id: consent._id || consent.id,
      consentStatus: 'APPROVED',
      permittedRecordCategories: consentPermittedCategories,
      expiresInDays: consentExpiryDays
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast('Cross-hospital access consent granted.', 'success'));
        addNotification({
          title: 'Consent Access Approved',
          message: `${consent?.requestingDoctorName || 'Clinical team'} granted cross-hospital record access for ${consentExpiryDays} days.`,
          type: 'success',
          channel: 'Privacy & Consent'
        });
        setActiveModal(null);
      })
      .catch((err) => dispatch(triggerToast(err || 'Failed to respond', 'error')));
  };

  const handleRejectConsent = (consentId) => {
    dispatch(respondToConsentThunk({
      id: consentId,
      consentStatus: 'REJECTED',
      rejectionReason: 'Patient declined access request'
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast('Access consent request declined.', 'info'));
        addNotification({
          title: 'Consent Request Declined',
          message: 'You declined an incoming cross-hospital record access request.',
          type: 'info',
          channel: 'Privacy & Consent'
        });
        setActiveModal(null);
      })
      .catch((err) => dispatch(triggerToast(err || 'Failed to decline', 'error')));
  };

  const handleRevokeConsent = (consentId) => {
    if (window.confirm('Are you sure you want to revoke this doctor’s access immediately?')) {
      dispatch(revokeConsentThunk(consentId))
        .unwrap()
        .then(() => {
          dispatch(triggerToast('Consent revoked. Future access strictly blocked.', 'warning'));
          addNotification({
            title: 'Consent Access Revoked',
            message: 'Doctor access to your health records has been immediately revoked.',
            type: 'warning',
            channel: 'Privacy & Consent'
          });
        })
        .catch((err) => dispatch(triggerToast(err || 'Failed to revoke', 'error')));
    }
  };

  const handleLinkHospitalSubmit = (e) => {
    e.preventDefault();
    if (!linkForm.hospitalId || !linkForm.verificationValue) {
      alert('Please select hospital and provide identity verification credentials.');
      return;
    }
    dispatch(linkHospitalThunk(linkForm))
      .unwrap()
      .then((res) => {
        dispatch(triggerToast(res.message || 'Hospital successfully linked!', 'success'));
        setActiveModal(null);
        setLinkForm({ hospitalId: '', verificationType: 'ABHA Health ID', verificationValue: '' });
      })
      .catch((err) => dispatch(triggerToast(err || 'Linking failed', 'error')));
  };

  // Safe Fallback Data merged cleanly with live profile edits
  const fallbackOverview = {
    globalPatientId: user?.globalPatientId || 'MED-PAT-0001',
    fullName: user?.fullName || 'Rahul Sharma',
    dateOfBirth: '1990-04-12',
    age: 36,
    gender: 'Male',
    bloodGroup: 'B+',
    allergies: ['Penicillin', 'Sulfa Antibiotics', 'Dust Mites'],
    medicalConditions: ['Type 2 Diabetes', 'Hypertension (Stage 1)'],
    emergencyContact: { name: 'Sunita Sharma', relationship: 'Spouse', phone: '+91 98765 43210' },
    identification: { type: 'ABHA', number: '91-4521-8890-1234', verified: true },
    currentMedications: [
      { name: 'Tab. Metformin 500mg', dosage: '500mg', frequency: 'Twice daily after meals', prescribingDoctor: 'Dr. Sunita Kulkarni', hospitalName: 'City Care Hospital', startDate: '2026-01-15' },
      { name: 'Tab. Telmisartan 40mg', dosage: '40mg', frequency: 'Once daily in morning', prescribingDoctor: 'Dr. Shalini Sharma', hospitalName: 'MediCare+ Central Hospital', startDate: '2026-02-10' }
    ],
    totalLinkedHospitals: 3,
    lastConsultationDate: '2026-05-28'
  };

  const mergedBase = {
    ...fallbackOverview,
    ...(globalProfile || {}),
    ...(unifiedDashboard?.overview || {})
  };

  const resolvedDob = user?.dateOfBirth || mergedBase.dateOfBirth || fallbackOverview.dateOfBirth;
  const computeAgeFromDob = (dobStr) => {
    if (!dobStr) return null;
    const d = new Date(dobStr);
    if (Number.isNaN(d.getTime())) return null;
    const now = new Date();
    let years = now.getFullYear() - d.getFullYear();
    const mDiff = now.getMonth() - d.getMonth();
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < d.getDate())) years -= 1;
    return years >= 0 && years <= 130 ? years : null;
  };

  const resolvedAge =
    user?.age !== undefined && user?.age !== null && user?.age !== ''
      ? Number(user.age)
      : mergedBase.age !== undefined && mergedBase.age !== null && mergedBase.age !== ''
        ? Number(mergedBase.age)
        : (computeAgeFromDob(resolvedDob) ?? 36);

  const overview = {
    ...mergedBase,
    ...(user?.globalPatientId ? { globalPatientId: user.globalPatientId } : {}),
    ...(user?.fullName ? { fullName: user.fullName } : {}),
    ...(user?.profilePhoto ? { profilePhoto: user.profilePhoto } : {}),
    ...(user?.bloodGroup ? { bloodGroup: user.bloodGroup } : {}),
    dateOfBirth: resolvedDob,
    age: resolvedAge,
    ...(user?.profileUpdatedAt && user?.gender ? { gender: user.gender } : {}),
    ...(user?.emergencyContact ? { emergencyContact: user.emergencyContact } : {})
  };

  const linkedHospitals = unifiedDashboard?.linkedHospitals || [];
  const medicalRecords = unifiedDashboard?.medicalRecords || [];
  const prescriptions = unifiedDashboard?.prescriptions || [];
  const labReports = unifiedDashboard?.labReports || [];
  const activeMedications = unifiedDashboard?.medications?.active || overview.currentMedications || [];
  const historicalMedications = unifiedDashboard?.medications?.historical || [];
  const vaccinations = unifiedDashboard?.vaccinations || [];
  const admissions = unifiedDashboard?.admissions || [];
  const appointments = unifiedDashboard?.appointments || [];
  const payments = unifiedDashboard?.payments || [];
  const consents = unifiedDashboard?.consents || [];
  const accessLogs = unifiedDashboard?.accessLogs || [];

  // Filter helper
  const filterByHosp = (item) => {
    if (selectedHospitalFilter === 'ALL') return true;
    const itemHosp = item.hospitalName || item.hospitalId || '';
    return itemHosp.toLowerCase().includes(selectedHospitalFilter.toLowerCase());
  };

  const pendingConsents = consents.filter(c => c.consentStatus === 'PENDING');
  const activeConsents = consents.filter(c => c.consentStatus === 'APPROVED' && new Date(c.expiresAt) > new Date());

  const patientNavGroups = buildPatientNavGroups({
    appointmentsCount: appointments.length,
    recordsCount: medicalRecords.length,
    prescriptionsCount: prescriptions.length,
    diagnosticsCount: labReports.length,
    paymentsCount: payments.length
  });

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-[calc(100dvh-80px)] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white/95 dark:bg-[#0b1120]/90 border border-slate-200 dark:border-white/15 p-8 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <LockIcon className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Patient Sign In Required</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Please sign in with your Patient account to view your authorized medical history, prescriptions, reports, and bills.
          </p>
          <button
            type="button"
            onClick={() => dispatch(setView('login'))}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
          >
            Go to Patient Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      workspaceTitle="Patient Health Portal"
      roleLabel="Patient"
      hospitalName={selectedHospital?.name || selectedHospital?.hospitalName || 'MediCare+ Connected Network'}
      hospitalCode={overview.globalPatientId || 'MED-PAT'}
      navGroups={patientNavGroups}
      activeTab={activeTab}
      onSelectTab={handleSelectPatientTab}
      accent="emerald"
      theme={theme}
      setTheme={setTheme}
      headerActions={
        <button
          type="button"
          onClick={handleRefresh}
          className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
          title="Synchronize Records"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      }
    >
      <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 text-left select-none">

        {/* 1. TOP GLOBAL PATIENT HEADER BANNER (Apple Glassmorphism) */}
        <div
          className="bg-white/80 dark:bg-[#0b1120]/75 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 rounded-3xl p-4 sm:p-6 relative overflow-hidden transition-colors"
          style={{
            boxShadow:
              '0 20px 50px -15px var(--accent-tint, rgba(16, 185, 129, 0.16)), 0 18px 40px -15px rgba(15, 23, 42, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.18)'
          }}
        >
          {/* Subtle Ambient Glass Orbs & Specular Top Rim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-12 w-72 h-72 rounded-full blur-3xl opacity-20 dark:opacity-25"
            style={{ background: 'var(--accent-500, #10b981)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 w-56 h-56 rounded-full blur-3xl opacity-15 dark:opacity-20 bg-emerald-400"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 dark:via-white/30 to-transparent"
          />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 relative z-10">

            {/* Identity & Avatar */}
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-15 sm:h-15 rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white text-lg sm:text-2xl font-black shadow-lg shadow-emerald-500/25 ring-1 ring-white/25 shrink-0">
                {user?.profilePhoto || user?.photoURL || overview?.profilePhoto ? (
                  <img
                    src={user?.profilePhoto || user?.photoURL || overview?.profilePhoto}
                    alt={user?.fullName || overview.fullName || 'Patient'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (user?.fullName || overview.fullName) ? (user?.fullName || overview.fullName)[0].toUpperCase() : 'P'
                )}
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-2xl font-black font-heading tracking-tight text-slate-900 dark:text-white truncate">{user?.fullName || overview.fullName}</h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 dark:bg-emerald-500/15 backdrop-blur-md border border-emerald-500/25 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-300 apple-mono text-[11px] font-bold flex items-center gap-1 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{overview.globalPatientId}</span>
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span><strong className="text-slate-800 dark:text-slate-200">{overview.age ?? 36} Yrs</strong> ({overview.gender})</span>
                  <span aria-hidden="true">•</span>
                  <span>Blood: <strong className="text-rose-600 dark:text-rose-400 font-bold">{overview.bloodGroup}</strong></span>
                  <button
                    type="button"
                    onClick={() => setActiveModal('editProfile')}
                    className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/[0.05] hover:bg-emerald-500/15 dark:bg-white/[0.07] dark:hover:bg-emerald-500/20 border border-slate-200/80 dark:border-white/15 text-[10px] font-bold text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-300 transition cursor-pointer"
                    title="Edit Age, Blood Group & Profile"
                  >
                    <Pencil className="w-2.5 h-2.5" />
                    <span>Edit Profile</span>
                  </button>
                </p>
              </div>
            </div>

            {/* Quick Action Buttons — balanced single row on mobile & desktop */}
            <div className="flex items-center gap-2 sm:gap-2.5 pt-1 lg:pt-0 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => setActiveModal('emergencyCard')}
                className="flex-1 sm:flex-initial justify-center px-3 sm:px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 backdrop-blur-md border border-rose-300/70 dark:border-rose-400/30 text-rose-700 dark:text-rose-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                <span>Emergency<span className="hidden xs:inline"> Card</span></span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('linkHospital')}
                className="flex-1 sm:flex-initial justify-center px-3 sm:px-3.5 py-2 rounded-xl bg-slate-900/[0.04] hover:bg-slate-900/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] backdrop-blur-md border border-slate-200/80 dark:border-white/15 text-slate-800 dark:text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span><span className="sm:hidden">Link Hospital</span><span className="hidden sm:inline">Link Another Hospital</span></span>
              </button>

              <button
                type="button"
                onClick={handleRefresh}
                className="p-2 rounded-xl bg-slate-900/[0.04] hover:bg-slate-900/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] backdrop-blur-md border border-slate-200/80 dark:border-white/15 text-slate-600 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition cursor-pointer shadow-sm shrink-0"
                title="Synchronize Records"
                aria-label="Synchronize Records"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

          </div>

          {/* Pending Consent Warning Banner if any */}
          {pendingConsents.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs text-amber-900 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 p-2.5 rounded-xl border border-amber-200 dark:border-amber-500/20">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  <strong>{pendingConsents.length} Access Request(s) Pending:</strong> A doctor has requested permission to review your past records.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('consents')}
                className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition cursor-pointer shrink-0 self-end sm:self-auto"
              >
                Review & Respond →
              </button>
            </div>
          )}
        </div>

        {/* 2. HOSPITAL SCOPE FILTER FOR CLINICAL RECORDS */}
        {activeTab !== 'settings' && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-bold text-slate-800 dark:text-slate-200">Unified Network View</span>
              <span>•</span>
              <button type="button" onClick={() => handleSelectPatientTab('hospitals')} className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer">
                {linkedHospitals.length || 3} Linked Hospitals
              </button>
              <span>•</span>
              <button type="button" onClick={() => handleSelectPatientTab('consents')} className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                {activeConsents.length} Active Consents
              </button>
            </div>
            <div className="shrink-0 w-full sm:w-60 max-w-full">
              <BoundedSelect
                ariaLabel="Filter by Linked Hospital"
                value={selectedHospitalFilter}
                leadingIcon={<Filter className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />}
                options={[
                  { value: 'ALL', label: `All Linked Hospitals (${linkedHospitals.length || 3})` },
                  ...linkedHospitals.map((h) => ({
                    value: h.hospitalName,
                    label: h.hospitalName
                  }))
                ]}
                onChange={setSelectedHospitalFilter}
                accent="emerald"
                triggerClassName="py-1.5"
              />
            </div>
          </div>
        )}

        {/* 3. ACTIVE TAB CONTENT RENDERING */}
        <div key={activeTab} className="tab-stage-enter space-y-6">

          {/* --- TAB A: MY HEALTH OVERVIEW --- */}
          {activeTab === 'overview' && (
            <div className="space-y-6">

              {/* Top 4 Key Metric Cards */}
              <MotionStaggerGrid onceKey="patient:kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">

                <MotionStaggerItem>
                  <SpotlightCard
                    onClick={() => setActiveTab('hospitals')}
                    className="h-full text-left bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 rounded-2xl p-3.5 sm:p-4 shadow-sm dark:shadow-lg space-y-1.5 sm:space-y-2 transition-colors min-w-0 cursor-pointer depth-layer-1"
                  >
                    <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400 apple-eyebrow">
                      <span className="truncate">Linked Hospitals</span>
                      <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </div>
                    <div className="text-base sm:text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white leading-tight">{linkedHospitals.length || 3} Network Centers</div>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">Manage linked hospitals →</p>
                  </SpotlightCard>
                </MotionStaggerItem>

                <MotionStaggerItem>
                  <SpotlightCard className="h-full bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-sm dark:shadow-lg space-y-1.5 sm:space-y-2 transition-colors min-w-0 depth-layer-1">
                    <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400 apple-eyebrow">
                      <span className="truncate">Active Medications</span>
                      <Pill className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    </div>
                    <div className="text-base sm:text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white leading-tight">{activeMedications.length} Active Prescriptions</div>
                    <p className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-bold truncate">Synchronized across doctors</p>
                  </SpotlightCard>
                </MotionStaggerItem>

                <MotionStaggerItem>
                  <SpotlightCard className="h-full bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-sm dark:shadow-lg space-y-1.5 sm:space-y-2 transition-colors min-w-0 depth-layer-1">
                    <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400 apple-eyebrow">
                      <span className="truncate">Recent Consultations</span>
                      <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    </div>
                    <div className="text-base sm:text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white leading-tight">{medicalRecords.length} Consultations</div>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">Last visit: {overview.lastConsultationDate}</p>
                  </SpotlightCard>
                </MotionStaggerItem>

                <MotionStaggerItem>
                  <SpotlightCard
                    onClick={() => setActiveTab('consents')}
                    className="h-full text-left bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 rounded-2xl p-3.5 sm:p-4 shadow-sm dark:shadow-lg space-y-1.5 sm:space-y-2 transition-colors min-w-0 cursor-pointer depth-layer-1"
                  >
                    <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400 apple-eyebrow">
                      <span className="truncate">Privacy &amp; Sharing</span>
                      <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    </div>
                    <div className="text-base sm:text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white leading-tight">{activeConsents.length} Active Consents</div>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">Manage consents &amp; privacy →</p>
                  </SpotlightCard>
                </MotionStaggerItem>

              </MotionStaggerGrid>

              {/* Profile Grid: Vitals, Allergies, Conditions & Emergency Contact */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Critical Clinical Alerts & Allergies */}
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm dark:shadow-lg transition-colors">
                  <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">Allergies & Critical Warnings</h3>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Known Drug & Environmental Allergies:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(overview.allergies || []).map((item, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-3 h-3 text-rose-500 dark:text-rose-400" />
                          <span>{item}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Existing Chronic Conditions:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(overview.medicalConditions || []).map((cond, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold">
                          {cond}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Active Current Medications */}
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm dark:shadow-lg transition-colors">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm">Active Medications</h3>
                    </div>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-200 dark:border-transparent">Current</span>
                  </div>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto hide-scrollbar pr-1">
                    {activeMedications.map((med, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 space-y-1">
                        <div className="flex items-center justify-between">
                          <strong className="text-xs text-slate-900 dark:text-white font-bold">{med.name}</strong>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">{med.dosage}</span>
                        </div>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{med.frequency}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Prescribed by {med.prescribingDoctor} • {med.hospitalName}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Emergency Contact & Identity Verification Card */}
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm dark:shadow-lg transition-colors">
                  <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
                    <Phone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">Emergency Contact & Verification</h3>
                  </div>

                  <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 space-y-1.5">
                    <p className="text-[11px] text-indigo-800 dark:text-indigo-300 uppercase font-black tracking-wider">Designated Emergency Contact</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{overview.emergencyContact?.name} ({overview.emergencyContact?.relationship})</p>
                    <p className="text-xs font-mono text-indigo-700 dark:text-indigo-200">{overview.emergencyContact?.phone}</p>
                  </div>

                  <div className="space-y-2 pt-1 text-xs">
                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <span>Identity Standard:</span>
                      <strong className="text-slate-900 dark:text-white">ABHA / Ayushman Bharat Digital</strong>
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <span>Verification Status:</span>
                      <strong className="text-emerald-600 dark:text-emerald-400">Verified Identity ✓</strong>
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <span>Multi-Hospital Scoping:</span>
                      <strong className="text-slate-700 dark:text-slate-200">Active (DPDP Act Compliant)</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal('emergencyCard')}
                    className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border border-slate-300 dark:border-slate-700"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Complete Emergency Card</span>
                  </button>
                </div>

              </div>

            </div>
          )}

          {/* --- TAB B: MY HOSPITALS --- */}
          {activeTab === 'hospitals' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Registered Healthcare Networks</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Hospitals where you are verified and maintain medical records.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal('linkHospital')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Link Another Hospital</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {linkedHospitals.filter(filterByHosp).map((hosp) => (
                  <div key={hosp._id || hosp.hospitalId} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm dark:shadow-xl hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                          <Building2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{hosp.hospitalName}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{hosp.location}</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-transparent">
                        {hosp.membershipStatus || 'ACTIVE'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-950/50 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Hospital MRN:</span>
                        <strong className="text-slate-900 dark:text-white font-mono">{hosp.registrationNumber}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Total Visits:</span>
                        <strong className="text-emerald-600 dark:text-emerald-400">{hosp.appointmentCount || 1} Appointments</strong>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-slate-200 dark:border-slate-800/60 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Registered: {String(hosp.registrationDate).split('T')[0]}</span>
                        <span>Last Visit: {String(hosp.lastVisitDate).split('T')[0]}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedHospitalFilter(hosp.hospitalName);
                          setActiveTab('medical-records');
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold transition cursor-pointer text-center border border-slate-300 dark:border-slate-700"
                      >
                        View Treatment History
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch(setView('patient-portal'))}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-600/20 hover:bg-emerald-100 dark:hover:bg-emerald-600/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition cursor-pointer border border-emerald-200 dark:border-transparent"
                      >
                        Book Visit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- TAB C: MEDICAL HISTORY --- */}
          {activeTab === 'medical-records' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Cross-Hospital Medical History</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Complete diagnoses, clinical notes, and physician consultations across all hospitals.</p>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder="Filter by diagnosis, doctor..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 w-56"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {medicalRecords
                  .filter(filterByHosp)
                  .filter(r => !searchQuery || JSON.stringify(r).toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((rec) => (
                    <div key={rec._id || rec.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm dark:shadow-xl transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                            <Stethoscope className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm">{rec.diagnosis}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{rec.department} • {rec.doctorName} ({rec.hospitalName})</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold border border-slate-200 dark:border-slate-700">
                            {rec.recordDate}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                            {rec.recordCategory || 'Clinical Consult'}
                          </span>
                        </div>
                      </div>

                      {/* Vitals row */}
                      {rec.vitals && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 text-xs">
                          <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Blood Pressure:</span> <strong className="text-slate-900 dark:text-white">{rec.vitals.bp}</strong></div>
                          <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Heart Rate:</span> <strong className="text-emerald-600 dark:text-emerald-400">{rec.vitals.hr}</strong></div>
                          <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">SpO2:</span> <strong className="text-teal-600 dark:text-teal-400">{rec.vitals.spo2}</strong></div>
                          <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Temperature:</span> <strong className="text-slate-900 dark:text-white">{rec.vitals.temp}</strong></div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="space-y-1">
                          <strong className="text-slate-700 dark:text-slate-300 block uppercase text-[10px] tracking-wider">Presenting Symptoms:</strong>
                          <div className="flex flex-wrap gap-1">
                            {(rec.symptoms || []).map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] border border-slate-200 dark:border-slate-700">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <strong className="text-slate-700 dark:text-slate-300 block uppercase text-[10px] tracking-wider">Clinical Treatment & Plan:</strong>
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{rec.treatment}</p>
                        </div>
                      </div>

                      {rec.clinicalNotes && (
                        <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800/60 text-xs space-y-1">
                          <strong className="text-slate-500 dark:text-slate-400 block uppercase text-[10px] tracking-wider">Physician Notes & Observations:</strong>
                          <p className="text-slate-600 dark:text-slate-300">{rec.clinicalNotes}</p>
                        </div>
                      )}

                      {rec.followUpInstructions && (
                        <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <strong>Follow-up Instructions:</strong>
                          <span>{rec.followUpInstructions}</span>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* --- TAB D: PRESCRIPTIONS --- */}
          {activeTab === 'prescriptions' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Unified Prescriptions</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Digital authorized prescriptions issued across all your linked healthcare providers.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {prescriptions.filter(filterByHosp).map((pres) => (
                  <div key={pres._id || pres.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm dark:shadow-xl transition-colors">
                    <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{pres.diagnosis}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{pres.doctorName} • {pres.hospitalName}</p>
                      </div>
                      <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-200 dark:border-transparent">
                        {pres.date}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Prescribed Medicines:</span>
                      <div className="space-y-1.5">
                        {(pres.medicines || []).map((med, idx) => (
                          <div key={idx} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                            <div>
                              <strong className="text-slate-900 dark:text-white block">{med.name}</strong>
                              <span className="text-slate-500 dark:text-slate-400 text-[11px]">{med.dosage} • {med.frequency}</span>
                            </div>
                            <span className="text-[11px] text-teal-600 dark:text-teal-400 font-bold">{med.duration}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {pres.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-950/40 p-2 rounded-lg border border-slate-200 dark:border-slate-800/60">
                        Note: {pres.notes}
                      </p>
                    )}

                    <div className="pt-2 flex justify-between items-center border-t border-slate-200 dark:border-slate-800/80">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">Digital Rx Authorized ✓</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDoc(pres);
                          setActiveModal('prescription');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Rx PDF</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- FIND DOCTORS (INSIDE AUTHENTICATED PATIENT WORKSPACE) --- */}
          {activeTab === 'find-doctors' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Find Doctors Across Network Hospitals</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Browse verified specialists and book slots directly without leaving your health dashboard.</p>
                </div>
                <input
                  type="search"
                  value={doctorFilter}
                  onChange={(e) => setDoctorFilter(e.target.value)}
                  placeholder="Search by doctor name or specialty..."
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs w-full sm:w-64"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(doctors || [])
                  .filter((d) => !doctorFilter.trim() || `${d.name} ${d.specialty}`.toLowerCase().includes(doctorFilter.trim().toLowerCase()))
                  .map((doc) => (
                    <div key={doc._id || doc.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{doc.name}</h4>
                          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{doc.specialty}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 text-xs font-black">
                          ₹{doc.fees || 150}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Days: {(doc.availableDays || ['Mon', 'Wed', 'Fri']).join(', ')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setBookingForm((b) => ({
                            ...b,
                            doctorId: doc._id || doc.id,
                            slot: doc.availableSlots?.[0] || '10:00 AM'
                          }));
                          handleSelectPatientTab('book-appointment');
                        }}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
                      >
                        Book Appointment
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* --- BOOK APPOINTMENT (INSIDE AUTHENTICATED PATIENT WORKSPACE) --- */}
          {activeTab === 'book-appointment' && (
            <form onSubmit={handleInlineBookSubmit} className="max-w-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Book Doctor Consultation</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Schedule an appointment with any verified network specialist.</p>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Specialist Doctor *</label>
                  <select
                    required
                    value={bookingForm.doctorId || doctors?.[0]?._id || doctors?.[0]?.id || ''}
                    onChange={(e) => setBookingForm((b) => ({ ...b, doctorId: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {(doctors || []).map((doc) => (
                      <option key={doc._id || doc.id} value={doc._id || doc.id}>
                        {doc.name} — {doc.specialty} (₹{doc.fees || 150})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Preferred Date *</label>
                    <input
                      type="date"
                      required
                      value={bookingForm.date}
                      onChange={(e) => setBookingForm((b) => ({ ...b, date: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Time Slot *</label>
                    <select
                      value={bookingForm.slot}
                      onChange={(e) => setBookingForm((b) => ({ ...b, slot: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      {['09:00 AM', '10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM', '05:30 PM'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Consultation Reason / Symptoms</label>
                  <textarea
                    rows={3}
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm((b) => ({ ...b, notes: e.target.value }))}
                    placeholder="Describe symptoms or follow-up reason..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={bookingBusy}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                {bookingBusy ? 'Confirming Appointment...' : 'Confirm Appointment'}
              </button>
            </form>
          )}

          {/* --- TAB E: DIAGNOSTIC REPORTS (LAB + RADIOLOGY) --- */}
          {(activeTab === 'diagnostic-reports' || activeTab === 'lab-reports') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">My Diagnostic Reports (Laboratory &amp; Radiology)</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Authorized pathology, biochemistry, and imaging reports for your patient account.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {labReports.filter(filterByHosp).map((lab) => (
                  <div key={lab._id || lab.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3.5 shadow-sm dark:shadow-xl transition-colors">
                    <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{lab.testName}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{lab.category} • {lab.hospitalName || 'MediCare Laboratory'}</p>
                      </div>
                      <span className="text-xs text-slate-600 dark:text-slate-300 font-mono">{lab.date}</span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-1.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 dark:text-slate-400">Observed Result:</span>
                        <strong className={`font-mono font-bold ${lab.isAbnormal ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {lab.results} {lab.isAbnormal && '⚠️'}
                        </strong>
                      </div>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                        <span>Reference Range:</span>
                        <span>{lab.referenceRange || 'Standard Normal Range'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                        {lab.verifiedStatus || 'Verified & Certified ✓'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDoc(lab);
                          setActiveModal('labReport');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-300 dark:border-slate-700"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Download Report</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- TAB F: MEDICATION HISTORY --- */}
          {activeTab === 'medications' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Medication Chronology</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Comparison of ongoing active treatments and past historical courses.</p>
              </div>

              {/* Current Active */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Currently Active Medications</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeMedications.map((med, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm dark:shadow-md transition-colors">
                      <div className="flex justify-between items-start">
                        <strong className="text-sm font-bold text-slate-900 dark:text-white">{med.name}</strong>
                        <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200 dark:border-transparent">Active</span>
                      </div>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{med.dosage} • {med.frequency}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Prescribed by {med.prescribingDoctor} • {med.hospitalName}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Past Historical */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <History className="w-4 h-4" />
                  <span>Past Historical Courses (Completed)</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {historicalMedications.map((med, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 space-y-1.5 opacity-90 transition-colors">
                      <div className="flex justify-between items-start">
                        <strong className="text-sm font-bold text-slate-800 dark:text-slate-200">{med.name}</strong>
                        <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px]">Completed</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{med.dosage} • {med.frequency} for {med.duration}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Issued: {med.prescriptionDate} by {med.prescribingDoctor} ({med.hospitalName})</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* --- TAB G: VACCINATIONS --- */}
          {activeTab === 'vaccinations' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Immunization & Vaccination Records</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Verified vaccination history across certified public and private centers.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vaccinations.filter(filterByHosp).map((vac) => (
                  <div key={vac._id || vac.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm dark:shadow-xl transition-colors">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{vac.vaccineName}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{vac.hospitalName}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-200 dark:border-transparent">
                        {vac.doseNumber}
                      </span>
                    </div>

                    <div className="text-xs space-y-1 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80">
                      <div className="flex justify-between text-slate-500 dark:text-slate-400">
                        <span>Administered Date:</span>
                        <strong className="text-slate-900 dark:text-white">{vac.vaccinationDate}</strong>
                      </div>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400">
                        <span>Administered By:</span>
                        <span className="text-slate-700 dark:text-slate-200">{vac.administeredBy}</span>
                      </div>
                      {vac.batchNumber && (
                        <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                          <span>Batch Number:</span>
                          <span className="font-mono text-slate-600 dark:text-slate-400">{vac.batchNumber}</span>
                        </div>
                      )}
                    </div>

                    {vac.nextScheduledDose && (
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                        Next Scheduled: {vac.nextScheduledDose}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- TAB H: ADMISSIONS & DISCHARGE --- */}
          {activeTab === 'admissions' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Inpatient Admission & Discharge History</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Hospitalization stays, room allocations, attending consultants, and discharge summaries.</p>
              </div>

              <div className="space-y-4">
                {admissions.filter(filterByHosp).map((adm) => (
                  <div key={adm._id || adm.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm dark:shadow-xl transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                      <div>
                        <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold block">{adm.admissionId}</span>
                        <h4 className="font-bold text-slate-900 dark:text-white text-base">{adm.diagnosis}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{adm.department} • {adm.hospitalName}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold shrink-0 border border-slate-200 dark:border-slate-700">
                        Status: {adm.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 text-xs">
                      <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Room & Bed:</span> <strong className="text-slate-900 dark:text-white">{adm.roomNumber} - {adm.bedNumber}</strong></div>
                      <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Admitted:</span> <strong className="text-slate-900 dark:text-white">{adm.admissionDate}</strong></div>
                      <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Discharged:</span> <strong className="text-slate-900 dark:text-white">{adm.dischargeDate || 'Active'}</strong></div>
                      <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Attending Doctor:</span> <strong className="text-emerald-600 dark:text-emerald-400">{adm.attendingDoctor}</strong></div>
                    </div>

                    <div className="space-y-1.5 text-xs bg-slate-50 dark:bg-slate-950/40 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800/60">
                      <strong className="text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">Official Clinical Discharge Summary:</strong>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{adm.dischargeSummary}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- TAB I: APPOINTMENTS --- */}
          {activeTab === 'appointments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Aggregated Appointment History</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">All outpatient consultations across all your registered hospitals.</p>
                </div>
              </div>

              <div className="space-y-3">
                {appointments.filter(filterByHosp).map((app) => (
                  <div key={app._id || app.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm dark:shadow-lg transition-colors">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold shrink-0">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.doctorName || app.serviceName}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{app.department || 'Clinical Consultation'} • {app.hospitalName || 'MediCare Central Hospital'}</p>
                        <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">{app.date} at {app.slot}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${app.status === 'Completed' ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700' :
                          app.status === 'Confirmed' ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-transparent' :
                            app.status === 'Cancelled' ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-transparent' : 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-transparent'
                        }`}>
                        {app.status}
                      </span>

                      <span className="px-2.5 py-1 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
                        ₹{app.fees} ({app.paymentStatus})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- TAB J: PAYMENT HISTORY --- */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Billing & Payment Statements</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Itemized invoices, consultation fees, and diagnostic charges separated by hospital.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {payments.filter(filterByHosp).map((pay) => (
                  <div key={pay._id || pay.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3.5 shadow-sm dark:shadow-xl transition-colors">
                    <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 block">{pay.invoiceNumber}</span>
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{pay.hospitalName}</h4>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-transparent">
                        {pay.paymentStatus} ✓
                      </span>
                    </div>

                    <div className="space-y-1 text-xs bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80">
                      <div className="flex justify-between text-slate-500 dark:text-slate-400">
                        <span>Consultation Fee:</span>
                        <span className="text-slate-900 dark:text-white font-mono">₹{pay.consultationFee}</span>
                      </div>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400">
                        <span>Laboratory & Diagnostics:</span>
                        <span className="text-slate-900 dark:text-white font-mono">₹{pay.laboratoryCharges}</span>
                      </div>
                      {pay.pharmacyCharges > 0 && (
                        <div className="flex justify-between text-slate-500 dark:text-slate-400">
                          <span>Pharmacy Medication:</span>
                          <span className="text-slate-900 dark:text-white font-mono">₹{pay.pharmacyCharges}</span>
                        </div>
                      )}
                      <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800/80 flex justify-between font-bold text-slate-900 dark:text-white text-sm">
                        <span>Total Paid:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-mono">₹{pay.totalAmount}</span>
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Method: {pay.paymentMethod}</span>
                      <span>Date: {pay.transactionDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* --- TAB K: EMERGENCY INFORMATION --- */}
          {activeTab === 'emergency' && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="p-6 rounded-3xl bg-gradient-to-br from-rose-50 dark:from-rose-950/40 via-white dark:via-slate-900 to-white dark:to-slate-900 border-2 border-rose-300 dark:border-rose-500/40 shadow-sm dark:shadow-2xl space-y-5 text-slate-900 dark:text-white transition-colors">

                <div className="flex items-center justify-between border-b border-rose-200 dark:border-rose-500/30 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">Digital Emergency Health ID</h2>
                      <p className="text-xs text-rose-700 dark:text-rose-300/80">For first responders, triage medics, and emergency clinical staff.</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black tracking-wider block">Blood Group</span>
                    <span className="text-3xl font-black text-rose-600 dark:text-rose-400">{overview.bloodGroup}</span>
                  </div>
                </div>

                {/* Patient details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-950/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                  <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Full Name:</span> <strong className="text-slate-900 dark:text-white">{overview.fullName}</strong></div>
                  <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Global Patient ID:</span> <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{overview.globalPatientId}</strong></div>
                  <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Date of Birth:</span> <strong className="text-slate-900 dark:text-white">{overview.dateOfBirth}</strong></div>
                  <div><span className="text-slate-500 dark:text-slate-400 text-[10px] block">Gender:</span> <strong className="text-slate-900 dark:text-white">{overview.gender}</strong></div>
                </div>

                {/* Critical Drug Allergies Warning */}
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold text-xs uppercase tracking-wider">
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span>CRITICAL CONTRAINDICATIONS & DRUG ALLERGIES:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(overview.allergies || []).map((allg, idx) => (
                      <span key={idx} className="px-3 py-1 rounded-lg bg-rose-100 dark:bg-rose-500/25 border border-rose-200 dark:border-rose-500/40 text-rose-800 dark:text-white font-bold text-xs">
                        ⚠️ {allg}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Emergency Contacts */}
                <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-800 dark:text-indigo-300 block">Next of Kin / Emergency Contact:</span>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{overview.emergencyContact?.name} ({overview.emergencyContact?.relationship})</p>
                  <p className="text-sm font-mono text-indigo-700 dark:text-indigo-300 font-bold">{overview.emergencyContact?.phone}</p>
                </div>

              </div>
            </div>
          )}

          {/* --- TAB L: SHARING & PRIVACY CENTER --- */}
          {activeTab === 'consents' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Cross-Hospital Consent & Sharing Center</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Patient-controlled medical record sharing. Grant, inspect, or revoke access permissions for doctors across hospitals.</p>
              </div>

              {/* Pending Requests */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>Pending Access Requests ({pendingConsents.length})</span>
                </h3>

                {pendingConsents.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                    No pending cross-hospital access requests at this time.
                  </div>
                ) : (
                  pendingConsents.map((c) => (
                    <div key={c._id || c.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-500/30 space-y-3 shadow-sm dark:shadow-xl transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{c.requestingDoctorName} ({c.requestingHospitalName})</h4>
                          <p className="text-xs text-amber-800 dark:text-amber-300/80">Requested access to records from: <strong>{c.sourceHospitalName}</strong></p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold text-xs shrink-0 border border-amber-200 dark:border-transparent">
                          Pending Your Approval
                        </span>
                      </div>

                      <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80">
                        <strong className="text-slate-900 dark:text-white">Clinical Justification / Purpose:</strong>
                        <p className="mt-1 text-slate-600 dark:text-slate-200">{c.purpose}</p>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedConsent(c);
                            setActiveModal('consentModal');
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer shadow-sm"
                        >
                          Approve Permission
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectConsent(c._id || c.id)}
                          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-rose-600 dark:text-rose-400 font-bold text-xs transition cursor-pointer border border-slate-300 dark:border-slate-700"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Active Consents */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Active Granted Consents ({activeConsents.length})</span>
                </h3>

                <div className="space-y-3">
                  {activeConsents.map((c) => (
                    <div key={c._id || c.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm dark:shadow-md transition-colors">
                      <div className="space-y-1">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{c.requestingDoctorName} • {c.requestingHospitalName}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Permitted: {(c.permittedRecordCategories || []).join(', ')}</p>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Valid until: {String(c.expiresAt).split('T')[0]}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRevokeConsent(c._id || c.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-bold text-xs transition cursor-pointer shrink-0"
                      >
                        Revoke Consent
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Access Audit Trail */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <History className="w-4 h-4" />
                  <span>Cross-Hospital Access Audit Log</span>
                </h3>

                <IncrementalList
                  items={accessLogs}
                  initialCount={10}
                  step={10}
                  className="space-y-2"
                  renderItem={(log) => (
                    <div key={log._id || log.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <strong className="text-slate-900 dark:text-white">{log.doctorName}</strong> ({log.hospitalName}) accessed{' '}
                        <strong className="text-emerald-600 dark:text-emerald-400">{log.recordCategory || 'Clinical History'}</strong>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Purpose: {log.accessPurpose}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.accessType === 'EMERGENCY_OVERRIDE' ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-transparent' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}>
                          {log.accessType}
                        </span>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">{String(log.accessedAt).replace('T', ' ').slice(0, 16)}</p>
                      </div>
                    </div>
                  )}
                />
              </div>

            </div>
          )}

          {/* Radiology Reports inside Diagnostic Reports tab */}
          {(activeTab === 'diagnostic-reports' || activeTab === 'radiology') && (
            <SaaSModulesPanel mode="radiology" hospitalId={selectedHospital?._id || user?.hospitalId} readOnlyPatient={true} />
          )}

          {/* Live Invoices & Online Settlement inside Bills & Payments */}
          {activeTab === 'payments' && (
            <SaaSModulesPanel mode="billing" hospitalId={selectedHospital?._id || user?.hospitalId} readOnlyPatient={true} />
          )}

          {/* Common & Role-Specific Patient Settings */}
          {activeTab === 'settings' && (
            <UnifiedSettingsPanel
              theme={theme}
              setTheme={setTheme}
              hospitalName={selectedHospital?.name || selectedHospital?.hospitalName || 'MediCare+ Connected Network'}
              hospitalCode={overview.globalPatientId || 'MED-PAT'}
            />
          )}

        </div>

      </div>

      {/* --- MODALS --- */}

      {/* 1. LINK ANOTHER HOSPITAL MODAL */}
      <AnimatePresence>
        {activeModal === 'linkHospital' && (
          <motion.div
            key="link-hospital-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_CROSSFADE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
          >
            <motion.div
              key="link-hospital-dialog"
              variants={MODAL_SPRING_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-md max-h-[90vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-2xl text-left text-slate-900 dark:text-slate-100 transition-colors"
            >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Link to Hospital Network</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><XCircle className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleLinkHospitalSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">Target Hospital Partner:</label>
                <BoundedSelect
                  ariaLabel="Target Hospital Partner"
                  value={linkForm.hospitalId}
                  options={[
                    { value: '', label: 'Select a registered hospital...' },
                    ...(Array.isArray(publicHospitals) && publicHospitals.length > 0
                      ? publicHospitals.map((h) => ({
                        value: h._id || h.id,
                        label: `${h.name || h.hospitalName}${h.city ? ` (${h.city})` : ''}`
                      }))
                      : [
                        { value: 'hosp_cch_2', label: 'City Care Hospital (Bengaluru)' },
                        { value: 'hosp_amh_3', label: 'Apollo Multispeciality Hospital (Chennai)' },
                        { value: 'hosp_default_1', label: 'MediCare+ Central Hospital (Metro City)' }
                      ])
                  ]}
                  onChange={(nextHospitalId) => setLinkForm({ ...linkForm, hospitalId: nextHospitalId })}
                  accent="emerald"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">Identity Verification Method:</label>
                <BoundedSelect
                  ariaLabel="Identity Verification Method"
                  value={linkForm.verificationType}
                  options={[
                    { value: 'ABHA Health ID', label: 'ABHA / Ayushman Bharat Digital ID' },
                    { value: 'Aadhaar OTP', label: 'Aadhaar Linked OTP' },
                    { value: 'Government Photo ID', label: 'National Passport / Driving License' },
                    { value: 'Mobile & DOB Verification', label: 'Registered Phone + Date of Birth' }
                  ]}
                  onChange={(nextType) => setLinkForm({ ...linkForm, verificationType: nextType })}
                  accent="emerald"
                  triggerClassName="font-medium"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">Verification Token / Number:</label>
                <input
                  type="text"
                  required
                  placeholder="Enter ABHA ID, OTP or ID Number"
                  value={linkForm.verificationValue}
                  onChange={(e) => setLinkForm({ ...linkForm, verificationValue: e.target.value })}
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-300">
                🔒 Verification connects your hospital registration directly to your permanent Global Patient ID (<strong>{overview.globalPatientId}</strong>) without creating duplicate profiles.
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-md cursor-pointer"
              >
                Verify & Link Hospital
              </button>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. CONSENT APPROVAL MODAL */}
      <AnimatePresence>
        {activeModal === 'consentModal' && selectedConsent && (
          <motion.div
            key="consent-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_CROSSFADE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
          >
            <motion.div
              key="consent-dialog"
              variants={MODAL_SPRING_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-2xl text-left text-slate-900 dark:text-slate-100 transition-colors"
            >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Authorize Record Sharing</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><XCircle className="w-5 h-5" /></button>
            </div>

            <div className="text-xs space-y-2">
              <p className="text-slate-600 dark:text-slate-300">
                You are granting <strong className="text-slate-900 dark:text-white">{selectedConsent.requestingDoctorName}</strong> at <strong className="text-slate-900 dark:text-white">{selectedConsent.requestingHospitalName}</strong> access to your medical history from <strong className="text-emerald-600 dark:text-emerald-400">{selectedConsent.sourceHospitalName}</strong>.
              </p>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">Stated Purpose:</strong> {selectedConsent.purpose}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Select Record Categories to Permit:</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {['medical_history', 'prescriptions', 'lab_reports', 'admissions'].map((cat) => {
                  const isChecked = consentPermittedCategories.includes(cat);
                  return (
                    <label key={cat} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setConsentPermittedCategories(consentPermittedCategories.filter(c => c !== cat));
                          } else {
                            setConsentPermittedCategories([...consentPermittedCategories, cat]);
                          }
                        }}
                      />
                      <span className="capitalize text-slate-800 dark:text-slate-200">{cat.replace('_', ' ')}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Access Expiry Period:</label>
              <BoundedSelect
                ariaLabel="Access Expiry Period"
                value={consentExpiryDays}
                options={[
                  { value: 7, label: '7 Days (Temporary consult)' },
                  { value: 30, label: '30 Days (Standard course)' },
                  { value: 90, label: '90 Days (Extended review)' }
                ]}
                onChange={(val) => setConsentExpiryDays(Number(val))}
                accent="emerald"
                triggerClassName="py-2 font-medium"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleApproveConsent(selectedConsent)}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer shadow-sm"
              >
                Confirm & Grant Access
              </button>
              <button
                type="button"
                onClick={() => handleRejectConsent(selectedConsent._id || selectedConsent.id)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-rose-600 dark:text-rose-400 font-bold text-xs transition cursor-pointer border border-slate-300 dark:border-slate-700"
              >
                Decline
              </button>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. DOWNLOADABLE PRESCRIPTION VIEWER */}
      {activeModal === 'prescription' && selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-5 sm:p-6 space-y-4 shadow-2xl text-left border border-slate-200 dark:border-slate-800 transition-colors">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-black text-lg text-emerald-800 dark:text-emerald-400">MediCare+ Official E-Prescription</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedDoc.hospitalName}</p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-700 dark:hover:white cursor-pointer"><XCircle className="w-5 h-5" /></button>
            </div>

            <div className="text-xs space-y-1 bg-slate-50 dark:bg-slate-950/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <p>Patient Name: <strong className="text-slate-900 dark:text-white">{overview.fullName}</strong> ({overview.globalPatientId})</p>
              <p>Prescribing Physician: <strong className="text-slate-900 dark:text-white">{selectedDoc.doctorName}</strong></p>
              <p>Date of Issue: <strong className="text-slate-900 dark:text-white">{selectedDoc.date}</strong></p>
              <p>Diagnosis: <strong className="text-slate-900 dark:text-white">{selectedDoc.diagnosis}</strong></p>
            </div>

            <div className="space-y-2">
              <strong className="text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 block">Medications:</strong>
              <div
                className="overflow-x-auto hide-scrollbar no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-xl border border-slate-200 dark:border-slate-800"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 px-3">Medicine</th>
                      <th className="py-2 px-3">Dosage</th>
                      <th className="py-2 px-3">Schedule</th>
                      <th className="py-2 px-3">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {(selectedDoc.medicines || []).map((m, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-bold text-slate-900 dark:text-white">{m.name}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{m.dosage}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{m.frequency}</td>
                        <td className="py-2 px-3 text-teal-600 dark:text-teal-400 font-bold">{m.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">Digitally signed & verified with hospital cryptographic key</span>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  dispatch(triggerToast('Prescription document generated.', 'success'));
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. DOWNLOADABLE LAB REPORT VIEWER */}
      {activeModal === 'labReport' && selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-5 sm:p-6 space-y-4 shadow-2xl text-left border border-slate-200 dark:border-slate-800 transition-colors">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-black text-lg text-teal-800 dark:text-teal-400">Certified Diagnostic Laboratory Report</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedDoc.hospitalName || 'MediCare Diagnostics'}</p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><XCircle className="w-5 h-5" /></button>
            </div>

            <div className="text-xs space-y-1 bg-slate-50 dark:bg-slate-950/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <p>Patient: <strong className="text-slate-900 dark:text-white">{overview.fullName}</strong> ({overview.globalPatientId})</p>
              <p>Diagnostic Test: <strong className="text-slate-900 dark:text-white">{selectedDoc.testName}</strong></p>
              <p>Category: <strong className="text-slate-900 dark:text-white">{selectedDoc.category}</strong></p>
              <p>Verification Status: <strong className="text-emerald-600 dark:text-emerald-400">{selectedDoc.verifiedStatus || 'Verified ✓'}</strong></p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Test Observation:</span>
                <strong className="font-mono text-slate-900 dark:text-white text-sm">{selectedDoc.results}</strong>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Reference Range:</span>
                <span>{selectedDoc.referenceRange}</span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Pathologist verified & signed</span>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  dispatch(triggerToast('Laboratory report printed.', 'success'));
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. EMERGENCY CARD MODAL */}
      {activeModal === 'emergencyCard' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto hide-scrollbar rounded-3xl bg-white dark:bg-[#090e1a] border-2 border-rose-400 dark:border-rose-500/50 p-5 sm:p-6 space-y-4 shadow-2xl text-left text-slate-900 dark:text-slate-100 transition-colors">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500 dark:text-rose-400" />
                <h3 className="font-black text-slate-900 dark:text-white text-base uppercase">Emergency Medical Profile</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><XCircle className="w-5 h-5" /></button>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-rose-700 dark:text-rose-300 font-bold uppercase block">Blood Type</span>
                <span className="text-2xl font-black text-rose-600 dark:text-white">{overview.bloodGroup}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-rose-700 dark:text-rose-300 font-bold uppercase block">Global ID</span>
                <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">{overview.globalPatientId}</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-bold block uppercase text-[10px]">Critical Drug Allergies:</span>
              <div className="flex flex-wrap gap-1">
                {(overview.allergies || []).map((a, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold text-xs border border-rose-200 dark:border-transparent">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-bold block uppercase text-[10px]">Emergency Contact:</span>
              <p className="text-slate-900 dark:text-white font-bold">{overview.emergencyContact?.name} ({overview.emergencyContact?.relationship})</p>
              <p className="text-indigo-600 dark:text-indigo-400 font-mono font-bold text-sm">{overview.emergencyContact?.phone}</p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  window.print();
                  dispatch(triggerToast('Emergency card ready for printing', 'success'));
                }}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition cursor-pointer shadow-sm"
              >
                Print Emergency Health Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. EDIT PROFILE MODAL */}
      <EditProfileModal
        isOpen={activeModal === 'editProfile'}
        onClose={() => setActiveModal(null)}
      />

    </DashboardShell>
  );
}
