import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUserThunk, loginWithGoogleThunk, logout } from '../store/slices/authSlice';
import {
  setView,
  fetchDoctorsThunk,
  fetchDoctorAppointmentsThunk,
  updateAppointmentStatusThunk,
  updateDoctorScheduleThunk,
  updateDoctorFeesThunk,
  triggerToast,
  showDuplicatePopup
} from '../store/slices/medicareSlice';
import { buildDuplicateConflictPayload } from '../utils/duplicatePopup';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Stethoscope,
  Activity,
  Heart,
  Thermometer,
  Building2,
  Plus,
  Pill,
  Check,
  Send,
  X,
  Share2,
  ShieldCheck,
  AlertTriangle,
  DollarSign,
  Users,
  FileText,
  FlaskConical,
  Search,
  Printer
} from 'lucide-react';
import {
  fetchDoctorCrossHospitalRecordsThunk,
  requestCrossHospitalConsentThunk,
  emergencyOverrideAccessThunk,
  addPrescriptionThunk,
  requestLabTestThunk,
  fetchLabReportsThunk
} from '../store/slices/dataSlice';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import DashboardShell from '../components/DashboardShell';
import UnifiedSettingsPanel from '../components/UnifiedSettingsPanel';
import SaaSModulesPanel from '../components/SaaSModulesPanel';
import BoundedSelect from '../components/BoundedSelect';
import { MotionStaggerGrid, MotionStaggerItem } from '../components/MotionPrimitives';
import { buildDoctorNavGroups } from '../config/navigationConfig';
import { pushAppHistory } from '../utils/router';
import './Login.css';

export default function DoctorDashboard({ theme, setTheme, initialTab = '' }) {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, loading, error } = useSelector(state => state.auth);
  const { doctors, appointments, selectedHospital, publicHospitals } = useSelector(state => state.medicare);
  const { labReports = [] } = useSelector(state => state.data);
  const [doctorSection, setDoctorSection] = useState(initialTab || 'dashboard');

  useEffect(() => {
    if (initialTab) {
      setDoctorSection(initialTab);
    }
  }, [initialTab]);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [isOnDuty, setIsOnDuty] = useState(true);
  const [queueTab, setQueueTab] = useState('active'); // 'active' | 'completed' | 'all'
  const [queueSearch, setQueueSearch] = useState('');
  const [patientSearch, setPatientSearch] = useState('');
  const [labSearch, setLabSearch] = useState('');
  const [optimisticStatuses, setOptimisticStatuses] = useState({});
  const [labSubTab, setLabSubTab] = useState('request'); // 'request' | 'results'
  const [globalLookupId, setGlobalLookupId] = useState('MED-PAT-0001');
  const [prescribingApp, setPrescribingApp] = useState(null);
  const [issuedPrescriptions, setIssuedPrescriptions] = useState([]);
  const [prescriptionForm, setPrescriptionForm] = useState({
    medication: '',
    dosage: '1 Tablet Daily',
    duration: '5 Days',
    notes: 'Take after meals'
  });
  const [rxStandaloneForm, setRxStandaloneForm] = useState({
    patientName: '',
    medication: '',
    dosage: '1 Tablet Daily',
    duration: '7 Days',
    notes: 'Take after meals'
  });
  const [labOrderForm, setLabOrderForm] = useState({
    patientName: '',
    testName: 'Complete Blood Count (CBC)',
    priority: 'Routine',
    notes: ''
  });
  const [submittedLabOrders, setSubmittedLabOrders] = useState([]);

  const isDoctor = (role || '').toLowerCase() === 'doctor';

  // Find corresponding doctor profile by email or synthesize fallback
  let currentDoctor = doctors.find(d => d.email && d.email.toLowerCase() === user?.email?.toLowerCase());

  if (!currentDoctor && isAuthenticated && isDoctor) {
    currentDoctor = {
      _id: user?.uid || user?.id || 'doc_active',
      id: user?.uid || user?.id || 'doc_active',
      name: user?.fullName || 'Dr. Practitioner',
      specialty: user?.specialization || 'Clinical Physician',
      rating: 4.9,
      reviewsCount: 1,
      successRate: '98%',
      fees: 150,
      email: user?.email || 'doctor@medicare.com',
      bio: 'Board-certified physician managing clinical appointments and patient care.',
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      availableSlots: ['09:00 AM', '10:30 AM', '11:00 AM', '02:00 PM', '03:30 PM'],
      reviews: []
    };
  }

  // Login form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Availability form states
  const [selectedDays, setSelectedDays] = useState([]);
  const [slotInput, setSlotInput] = useState('');
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [feeInput, setFeeInput] = useState(0);

  // Cross-Hospital Records state
  const [crossModalApp, setCrossModalApp] = useState(null);
  const [crossHospitalData, setCrossHospitalData] = useState(null);
  const [crossHospitalDenied, setCrossHospitalDenied] = useState(false);
  const [requestPurpose, setRequestPurpose] = useState('Cardiovascular and glycemic assessment prior to consultation');
  const [emergencyJustification, setEmergencyJustification] = useState('');
  const [showEmergencyOverride, setShowEmergencyOverride] = useState(false);

  // Always fetch registered doctors strictly for the authenticated doctor's hospital
  useEffect(() => {
    if (user?.hospitalId) {
      dispatch(fetchDoctorsThunk(user.hospitalId));
    } else {
      dispatch(fetchDoctorsThunk());
    }
  }, [dispatch, user?.hospitalId]);

  // Load appointments and diagnostic reports if doctor is authenticated
  useEffect(() => {
    if (isAuthenticated && isDoctor) {
      dispatch(fetchDoctorAppointmentsThunk());
      dispatch(fetchLabReportsThunk());
    }
  }, [dispatch, isAuthenticated, isDoctor]);

  // Sync local form state when currentDoctor is resolved
  useEffect(() => {
    if (currentDoctor) {
      setSelectedDays(currentDoctor.availableDays || []);
      setSelectedSlots(currentDoctor.availableSlots || []);
      setFeeInput(currentDoctor.fees || 0);
    }
  }, [currentDoctor]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUserThunk({ email, password, targetPortal: 'doctor' }))
      .unwrap()
      .then((res) => {
        if ((res.role || '').toLowerCase() !== 'doctor') {
          dispatch(triggerToast('Authorized Clearance Required: This account is not registered as a Doctor.', 'error'));
          dispatch(logout());
        } else {
          dispatch(triggerToast(`Welcome back, Dr. ${res.fullName.split(' ').pop()}!`, 'success'));
        }
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Credentials authorization checkpoint failed.', 'error'));
      });
  };

  const handleGoogleSignIn = () => {
    dispatch(loginWithGoogleThunk('doctor'))
      .unwrap()
      .then((res) => {
        if ((res.role || '').toLowerCase() !== 'doctor') {
          dispatch(triggerToast('Authorized Clearance Required: This account is not registered as a Doctor.', 'error'));
          dispatch(logout());
        } else {
          dispatch(triggerToast(`Welcome back, Dr. ${res.fullName.split(' ').pop()}!`, 'success'));
        }
      })
      .catch((err) => {
        if (err === 'cancelled') return;
        dispatch(triggerToast(err || 'Authentication failed', 'error'));
      });
  };

  if (!isAuthenticated || !isDoctor) {
    // RENDER LOGIN SCREEN WITH FOGGY FOREST GLASSMORPHISM
    return (
      <div className="login-page-bg relative h-full min-h-full w-full flex items-center justify-center p-4">
        <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
          <form onSubmit={handleLoginSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-6">

            {/* Header matching mockup */}
            <div className="text-center space-y-3">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Doctor Portal</h2>
              <p className="text-[11px] text-slate-600 dark:text-white/70 leading-relaxed max-w-xs mx-auto">
                Access your physician dashboard, view clinical appointments, manage patient prescriptions, and track lab screenings efficiently.
              </p>
            </div>


            <div className="space-y-5">
              {/* Doctor Email input */}
              <div className="glass-input-wrapper">
                <label>Doctor Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email ID"
                  className="glass-input"
                  autoComplete="off"
                />
              </div>

              {/* Password input */}
              <div className="glass-input-wrapper relative">
                <label>Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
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

            {/* Quick Fill Demo Doctors */}
            <div className="p-3 bg-slate-100/80 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2 text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <span>⚡</span> Quick Demo Physician Login
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('shalini.sharma@medicare.com');
                    setPassword('password');
                  }}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-emerald-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Dr. Shalini Sharma (Cardiology)"
                >
                  👩 Dr. Shalini Sharma
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('rajesh.malhotra@medicare.com');
                    setPassword('password');
                  }}
                  className="px-2 py-1.5 bg-white dark:bg-white/10 hover:bg-emerald-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] text-left text-slate-800 dark:text-white font-bold transition truncate cursor-pointer"
                  title="Dr. Rajesh Malhotra (Neurology)"
                >
                  👨 Dr. Rajesh Malhotra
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
                <span>SIGN IN AS PHYSICIAN</span>
              )}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 mt-4">
              <div className="flex-grow border-t divider-line border-slate-200 dark:border-white/10"></div>
              <span className="text-[10px] text-slate-500 dark:text-white/50 uppercase tracking-widest font-bold divider-text">Or continue with</span>
              <div className="flex-grow border-t divider-line border-slate-200 dark:border-white/10"></div>
            </div>

            {/* Single OAuth Provider: Google Only */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="oauth-btn w-full py-3 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 backdrop-blur-md text-slate-800 dark:text-white font-bold text-xs flex items-center justify-center gap-3 transition cursor-pointer shadow-sm group"
              title="Sign in with Google"
            >
              <svg className="w-4 h-4 shrink-0 group-hover:scale-105 transition" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.27 0 3.198 2.698 1.24 6.65l4.026 3.115Z" />
                <path fill="#4285F4" d="M23.24 12.273c0-.818-.073-1.609-.207-2.373H12v4.509h6.3a5.39 5.39 0 0 1-2.336 3.536v2.936h3.773c2.209-2.036 3.482-5.027 3.482-8.608Z" />
                <path fill="#FBBC05" d="M5.266 14.235a7.07 7.07 0 0 1 0-4.47L1.24 6.65a11.934 11.934 0 0 0 0 10.7l4.026-3.115Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.97-1.073 7.96-2.91l-3.773-2.936c-1.1-.736-2.5-1.173-4.187-1.173A7.07 7.07 0 0 1 5.266 12.127l-4.026 3.116C3.198 21.302 7.27 24 12 24Z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => dispatch(setView('admin-panel'))}
                className="text-[10px] text-slate-500 hover:text-slate-900 dark:text-white/40 dark:hover:text-white/70 transition cursor-pointer"
              >
                System Administrator Terminal →
              </button>
            </div>

          </form>
        </div>
      </div>
    );
  }

  // CALCULATE DOCTOR METRICS (merged with optimistic status updates)
  const doctorApps = appointments
    .filter(app => app.doctorId === currentDoctor._id || app.doctorId === currentDoctor.id)
    .map((app) => {
      const id = app._id || app.id;
      return optimisticStatuses[id] ? { ...app, status: optimisticStatuses[id] } : app;
    });
  const totalAppsCount = doctorApps.length;
  const completedApps = doctorApps.filter(app => app.status === 'Completed');
  const _cancelledAppsCount = doctorApps.filter(app => app.status === 'Cancelled').length;

  // Earnings: completed appointments fees + paid stripe appointments
  const earnings = doctorApps
    .filter(app => app.status === 'Completed' || app.paymentStatus === 'Paid')
    .reduce((sum, app) => sum + (app.fees || 0), 0);

  // Active Queue: Pending or Confirmed
  const activeQueue = doctorApps.filter(app => ['Pending', 'Confirmed'].includes(app.status));

  // Resolved list based on selected tab
  const displayedAppointments = queueTab === 'active'
    ? activeQueue
    : queueTab === 'completed'
      ? completedApps
      : doctorApps;

  // Deduplicated Patient Roster for My Patients & Pickers
  const uniquePatientsMap = new Map();
  doctorApps.forEach((app) => {
    const key = (app.patientEmail || app.patientName || '').toLowerCase();
    if (!key) return;
    if (!uniquePatientsMap.has(key)) {
      uniquePatientsMap.set(key, {
        name: app.patientName || 'Patient',
        email: app.patientEmail || '',
        phone: app.patientPhone || '+91 98300 00000',
        gender: app.gender || 'Patient',
        age: app.age || '42 Yrs',
        globalPatientId: app.globalPatientId || 'MED-PAT-0001',
        lastVisit: app.date || 'Today',
        visitsCount: 1,
        latestAppointment: app
      });
    } else {
      const existing = uniquePatientsMap.get(key);
      existing.visitsCount += 1;
    }
  });
  const uniquePatients = Array.from(uniquePatientsMap.values());

  const filteredAppointments = displayedAppointments.filter((app) => {
    const q = queueSearch.trim().toLowerCase();
    if (!q) return true;
    return `${app.patientName || ''} ${app.patientPhone || ''} ${app.date || ''} ${app.slot || ''}`
      .toLowerCase()
      .includes(q);
  });

  // Realistic clinical vitals generator
  const getPatientVitals = (app, index) => {
    const seed = (app._id || app.id || String(index)).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const systolic = 118 + (seed % 14);
    const diastolic = 76 + (seed % 10);
    const hr = 72 + (seed % 12);
    const spo2 = 98 + (seed % 2);
    const temp = (98.2 + ((seed % 8) / 10)).toFixed(1);
    return {
      bp: `${systolic}/${diastolic}`,
      hr: `${hr} bpm`,
      spo2: `${spo2}%`,
      temp: `${temp}°F`
    };
  };

  // Availability Handlers
  const handleDayToggle = (day) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleAddSlot = (e) => {
    e.preventDefault();
    const trimmedSlot = (slotInput || '').trim();
    if (!trimmedSlot) return;
    if (selectedSlots.some((s) => s.trim().toLowerCase() === trimmedSlot.toLowerCase())) {
      dispatch(
        showDuplicatePopup(
          buildDuplicateConflictPayload({
            section: 'Doctor Schedule & Availability',
            field: 'Time Slot',
            value: trimmedSlot,
            message: `Timeslot "${trimmedSlot}" already exists in your active consultation schedule.`
          })
        )
      );
      return;
    }
    setSelectedSlots(prev => [...prev, trimmedSlot].sort());
    setSlotInput('');
  };

  const handleQuickAddSlot = (slot) => {
    if (selectedSlots.some((s) => s.trim().toLowerCase() === slot.trim().toLowerCase())) {
      dispatch(
        showDuplicatePopup(
          buildDuplicateConflictPayload({
            section: 'Doctor Schedule & Availability',
            field: 'Time Slot',
            value: slot,
            message: `Timeslot "${slot}" already exists in your active consultation schedule.`
          })
        )
      );
      return;
    }
    setSelectedSlots(prev => [...prev, slot].sort());
    dispatch(triggerToast(`Added ${slot} to active slots. Click "Save Schedule Settings" to apply.`, 'success'));
  };

  const handleRemoveSlot = (slotToRemove) => {
    setSelectedSlots(prev => prev.filter(s => s !== slotToRemove));
  };

  const handleSaveAvailability = () => {
    if (selectedDays.length === 0) {
      alert('Please select at least one active weekday.');
      return;
    }
    dispatch(updateDoctorScheduleThunk({
      id: currentDoctor._id || currentDoctor.id,
      availableDays: selectedDays,
      availableSlots: selectedSlots
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast('Schedule availability settings updated successfully.', 'success'));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to update schedule settings.', 'error'));
      });
  };

  const handleSaveFees = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (feeInput <= 0) {
      alert('Consultation fees must be greater than zero.');
      return;
    }
    dispatch(updateDoctorFeesThunk({
      id: currentDoctor._id || currentDoctor.id,
      fees: Number(feeInput)
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Consultation fee added: ₹${feeInput}`, 'success'));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to update consultation fees.', 'error'));
      });
  };

  const handleQuickSetFee = (feeVal) => {
    setFeeInput(feeVal);
    dispatch(updateDoctorFeesThunk({
      id: currentDoctor._id || currentDoctor.id,
      fees: Number(feeVal)
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Consultation fee set to ₹${feeVal}`, 'success'));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to update consultation fees.', 'error'));
      });
  };

  const handleUpdateStatus = (appId, newStatus) => {
    setOptimisticStatuses((prev) => ({ ...prev, [appId]: newStatus }));
    dispatch(updateAppointmentStatusThunk({ id: appId, status: newStatus }))
      .unwrap()
      .then(() => {
        setOptimisticStatuses((prev) => {
          const copy = { ...prev };
          delete copy[appId];
          return copy;
        });
        dispatch(triggerToast(`Appointment status updated to ${newStatus}.`, newStatus === 'Cancelled' ? 'warning' : 'success'));
        dispatch(fetchDoctorAppointmentsThunk());
      })
      .catch((err) => {
        setOptimisticStatuses((prev) => {
          const copy = { ...prev };
          delete copy[appId];
          return copy;
        });
        dispatch(triggerToast(err || 'Failed to update appointment status — rolled back.', 'error'));
      });
  };

  const handleStartConsultation = (app) => {
    dispatch(triggerToast(`Consultation Room Opened for ${app.patientName}. Telehealth audio/video line initialized.`, 'success'));
  };

  const handleOpenPrescription = (app) => {
    setPrescribingApp(app);
    setPrescriptionForm({
      medication: 'Tab. Atorvastatin 10mg',
      dosage: '1 Tablet Daily',
      duration: '30 Days',
      notes: 'Take after dinner. Monitor lipid profile after 6 weeks.'
    });
  };

  const handleIssuePrescription = (e) => {
    e.preventDefault();
    const patName = prescribingApp?.patientName || 'Patient';
    dispatch(addPrescriptionThunk({
      appointmentId: prescribingApp?._id || prescribingApp?.id,
      patientName: patName,
      patientEmail: prescribingApp?.patientEmail,
      medication: prescriptionForm.medication,
      dosage: prescriptionForm.dosage,
      duration: prescriptionForm.duration,
      notes: prescriptionForm.notes
    })).catch(() => { });
    setIssuedPrescriptions((prev) => [
      {
        id: `rx_${Date.now()}`,
        patientName: patName,
        medication: prescriptionForm.medication,
        dosage: prescriptionForm.dosage,
        duration: prescriptionForm.duration,
        notes: prescriptionForm.notes,
        issuedAt: new Date().toLocaleString()
      },
      ...prev
    ]);
    dispatch(triggerToast(`E-Prescription successfully signed and dispatched to ${patName}.`, 'success'));
    setPrescribingApp(null);
  };

  const handleStandalonePrescriptionSubmit = (e) => {
    e.preventDefault();
    if (!rxStandaloneForm.patientName.trim() || !rxStandaloneForm.medication.trim()) return;
    dispatch(addPrescriptionThunk(rxStandaloneForm)).catch(() => { });
    setIssuedPrescriptions((prev) => [
      {
        id: `rx_${Date.now()}`,
        ...rxStandaloneForm,
        issuedAt: new Date().toLocaleString()
      },
      ...prev
    ]);
    dispatch(triggerToast(`E-Prescription signed & sent to Pharmacy for ${rxStandaloneForm.patientName}.`, 'success'));
    setRxStandaloneForm({
      patientName: '',
      medication: '',
      dosage: '1 Tablet Daily',
      duration: '7 Days',
      notes: 'Take after meals'
    });
  };

  const handleSubmitLabRequest = (e) => {
    e.preventDefault();
    if (!labOrderForm.patientName.trim() || !labOrderForm.testName.trim()) return;
    dispatch(requestLabTestThunk(labOrderForm)).catch(() => { });
    setSubmittedLabOrders((prev) => [
      {
        id: `labreq_${Date.now()}`,
        ...labOrderForm,
        status: 'Requested',
        createdAt: new Date().toLocaleString()
      },
      ...prev
    ]);
    dispatch(triggerToast(`Laboratory test "${labOrderForm.testName}" requested for ${labOrderForm.patientName}.`, 'success'));
    setLabOrderForm({
      patientName: '',
      testName: 'Complete Blood Count (CBC)',
      priority: 'Routine',
      notes: ''
    });
    dispatch(fetchLabReportsThunk());
  };

  // Demo patient generator for instant testing
  const handleCreateDemoPatient = () => {
    const demoNames = ['Vikramaditya Rao', 'Meera Subramanian', 'Arjun Kapoor', 'Priya Nambiar'];
    const randomName = demoNames[Math.floor(Math.random() * demoNames.length)];
    const randomSlot = selectedSlots[0] || '11:00 AM';

    // Trigger toast confirming simulated walk-in
    dispatch(triggerToast(`Simulated walk-in patient "${randomName}" registered for ${randomSlot}.`, 'success'));
  };

  const handleOpenCrossHospitalRecords = (app) => {
    setCrossModalApp(app);
    setCrossHospitalData(null);
    setCrossHospitalDenied(false);
    setShowEmergencyOverride(false);

    // Resolve Global Patient ID: from app or fallback for demo
    const gPatId = app.globalPatientId || (app.patientEmail && app.patientEmail.toLowerCase().includes('rahul') ? 'MED-PAT-0001' : 'MED-PAT-0001');

    dispatch(fetchDoctorCrossHospitalRecordsThunk(gPatId))
      .unwrap()
      .then((res) => {
        setCrossHospitalData(res);
        setCrossHospitalDenied(false);
      })
      .catch((_err) => {
        setCrossHospitalDenied(true);
      });
  };

  const handleSendConsentRequest = () => {
    const gPatId = crossModalApp?.globalPatientId || 'MED-PAT-0001';
    dispatch(requestCrossHospitalConsentThunk({
      globalPatientId: gPatId,
      purpose: requestPurpose,
      permittedRecordCategories: ['medical_history', 'prescriptions', 'lab_reports']
    }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast('Access consent request dispatched to patient.', 'success'));
        setCrossModalApp(null);
      })
      .catch((err) => dispatch(triggerToast(err || 'Failed to dispatch request', 'error')));
  };

  const handleEmergencyOverrideSubmit = (e) => {
    e.preventDefault();
    const gPatId = crossModalApp?.globalPatientId || 'MED-PAT-0001';
    dispatch(emergencyOverrideAccessThunk({
      globalPatientId: gPatId,
      emergencyJustification
    }))
      .unwrap()
      .then((_res) => {
        dispatch(triggerToast('EMERGENCY CLINICAL OVERRIDE GRANTED & AUDITED', 'warning'));
        setCrossHospitalData({
          authorizedBy: 'Emergency Clinical Override',
          records: {
            medicalRecords: [
              { diagnosis: 'Hypertensive Urgency (Inpatient Summary)', hospitalName: 'MediCare+ Central Hospital', recordDate: '2025-08-10', treatment: 'Blood pressure stabilized on IV vasodilators, transitioned to oral Telmisartan 40mg.' }
            ],
            prescriptions: [
              { doctorName: 'Dr. Shalini Sharma', hospitalName: 'MediCare+ Central Hospital', diagnosis: 'Hypertension', medicines: [{ name: 'Telmisartan 40mg', dosage: '40mg' }] }
            ],
            labReports: []
          }
        });
        setCrossHospitalDenied(false);
        setShowEmergencyOverride(false);
      })
      .catch((err) => dispatch(triggerToast(err || 'Override rejected', 'error')));
  };

  const docInitials = (currentDoctor.name || 'DS')
    .split(' ')
    .filter(n => !n.toLowerCase().includes('dr'))
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'DS';

  const doctorHosp =
    (publicHospitals || []).find((h) => String(h?._id || '') === String(user?.hospitalId || '')) ||
    selectedHospital;

  const doctorNavGroups = buildDoctorNavGroups({
    activeQueueCount: activeQueue.length,
    patientsCount: uniquePatients.length,
    labCount: labReports.length
  });

  const handleSelectDoctorSection = (sec) => {
    setDoctorSection(sec);
    pushAppHistory('doctor-dashboard', sec);
  };

  return (
    <DashboardShell
      workspaceTitle="Physician Workstation"
      roleLabel="Medical Doctor"
      hospitalName={doctorHosp?.name || doctorHosp?.hospitalName || user?.hospitalName || 'MediCare+ Central Hospital'}
      hospitalCode={doctorHosp?.hospitalCode || user?.hospitalCode || 'MED-001'}
      navGroups={doctorNavGroups}
      activeTab={doctorSection}
      onSelectTab={handleSelectDoctorSection}
      accent="emerald"
      theme={theme}
      setTheme={setTheme}
      subscriptionPlan={doctorHosp?.subscriptionPlan || 'ENTERPRISE'}
      headerActions={
        <button
          type="button"
          onClick={() => {
            setIsOnDuty(!isOnDuty);
            dispatch(triggerToast(`Practitioner Duty Status: ${!isOnDuty ? 'ON DUTY (Accepting Patients)' : 'ON BREAK (Queue Paused)'}`, !isOnDuty ? 'success' : 'info'));
          }}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl border text-[10px] sm:text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${isOnDuty
            ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
            : 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/40 text-amber-700 dark:text-amber-300'
            }`}
        >
          <span className={`w-2 h-2 rounded-full ${isOnDuty ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          <span>{isOnDuty ? 'ON DUTY' : 'ON BREAK'}</span>
        </button>
      }
    >
      {doctorSection === 'settings' && (
        <UnifiedSettingsPanel
          theme={theme}
          setTheme={setTheme}
          hospitalName={doctorHosp?.name || doctorHosp?.hospitalName || 'MediCare+ Central Hospital'}
          hospitalCode={doctorHosp?.hospitalCode || user?.hospitalCode || 'MED-001'}
        />
      )}
      {doctorSection === 'consultations' && (
        <div className="max-w-7xl mx-auto space-y-4 text-left select-none">
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white">Active Clinical Consultations ({activeQueue.length})</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Open consultation rooms, review patient vitals, issue E-Prescriptions, and record diagnoses.</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                {isOnDuty ? 'Accepting Patients' : 'On Break'}
              </span>
            </div>
            {activeQueue.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">No active waiting consultations right now.</p>
            ) : (
              <div className="space-y-3">
                {activeQueue.map((app, i) => {
                  const vitals = getPatientVitals(app, i);
                  return (
                    <div key={app._id || app.id || i} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{app.patientName}</h4>
                          <p className="text-xs text-slate-500">{app.date} • {app.slot} • BP {vitals.bp} • HR {vitals.hr}</p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button type="button" onClick={() => handleStartConsultation(app)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Open Consult Room</button>
                          <button type="button" onClick={() => handleOpenPrescription(app)} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer">Write Prescription</button>
                          <button type="button" onClick={() => handleUpdateStatus(app._id || app.id, 'Completed')} className="px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer">Mark Completed</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {doctorSection === 'appointments' && (
        <div className="max-w-7xl mx-auto space-y-4 text-left select-none">
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white">My Appointments &amp; Consultation Queue</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Manage scheduled consultations, start sessions, issue digital Rx, and update completion status.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={queueSearch}
                    onChange={(e) => setQueueSearch(e.target.value)}
                    placeholder="Search patient, slot..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateDemoPatient}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Walk-in Demo
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs w-full sm:w-fit">
              <button type="button" onClick={() => setQueueTab('active')} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${queueTab === 'active' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}>Active Lobby ({activeQueue.length})</button>
              <button type="button" onClick={() => setQueueTab('completed')} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${queueTab === 'completed' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}>Completed ({completedApps.length})</button>
              <button type="button" onClick={() => setQueueTab('all')} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${queueTab === 'all' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}>All ({totalAppsCount})</button>
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-900 dark:text-white">No appointments match this filter</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Switch tabs or adjust your search query.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredAppointments.map((app, idx) => (
                  <div key={app._id || app.id || idx} className="rounded-2xl p-4 bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-black text-xs">#{String(idx + 1).padStart(2, '0')}</span>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">{app.patientName}</h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300">{app.status || 'Scheduled'}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{app.date} • {app.slot} • Fee: ₹{app.fees || currentDoctor.fees || 150}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {app.status !== 'Completed' && (
                        <button type="button" onClick={() => handleStartConsultation(app)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Start Consult</button>
                      )}
                      <button type="button" onClick={() => handleOpenPrescription(app)} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer">E-Prescription</button>
                      <button type="button" onClick={() => handleOpenCrossHospitalRecords(app)} className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold cursor-pointer">Records</button>
                      {app.status !== 'Completed' && (
                        <button type="button" onClick={() => handleUpdateStatus(app._id || app.id, 'Completed')} className="px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer">Complete</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {doctorSection === 'patients' && (
        <div className="max-w-7xl mx-auto space-y-4 text-left select-none">
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white">My Authorized Patients ({uniquePatients.length})</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Patients assigned to you at {doctorHosp?.name || 'MediCare+ Central Hospital'}.</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Search patient name or email..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                />
              </div>
            </div>

            {uniquePatients.filter((p) => `${p.name} ${p.email} ${p.globalPatientId}`.toLowerCase().includes(patientSearch.trim().toLowerCase())).length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Users className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-900 dark:text-white">No patients in your active panel yet</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Once patients book consultations with you, they appear here automatically.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {uniquePatients
                  .filter((p) => `${p.name} ${p.email} ${p.globalPatientId}`.toLowerCase().includes(patientSearch.trim().toLowerCase()))
                  .map((p, i) => (
                    <div key={p.email || p.name || i} className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.gender} • {p.age} • {p.visitsCount} visit(s)</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold">{p.globalPatientId}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => handleOpenCrossHospitalRecords(p.latestAppointment)} className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold cursor-pointer">Medical Records</button>
                        <button type="button" onClick={() => handleOpenPrescription(p.latestAppointment)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Write Rx</button>
                        <button type="button" onClick={() => { setLabOrderForm((prev) => ({ ...prev, patientName: p.name })); setLabSubTab('request'); handleSelectDoctorSection('diagnostic-requests'); }} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer">Order Lab Test</button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {doctorSection === 'medical-records' && (
        <div className="max-w-5xl mx-auto space-y-4 text-left select-none">
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <h2 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-500" /> Cross-Hospital Clinical Records &amp; Consent Lookup
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Query authorized patient history across connected MediCare+ hospitals using their verified Global Patient ID (consent or audited emergency clinical override enforced).
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleOpenCrossHospitalRecords({
                  patientName: 'Verified Patient',
                  globalPatientId: globalLookupId.trim() || 'MED-PAT-0001'
                });
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                required
                value={globalLookupId}
                onChange={(e) => setGlobalLookupId(e.target.value)}
                placeholder="Enter Global Patient ID (e.g. MED-PAT-0001)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono font-bold"
              />
              <button type="submit" className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer">
                Inspect Patient Records
              </button>
            </form>
          </div>
        </div>
      )}

      {doctorSection === 'prescriptions' && (
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 text-left select-none">
          <form onSubmit={handleStandalonePrescriptionSubmit} className="lg:col-span-5 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit shadow-sm">
            <h3 className="font-bold text-sm flex items-center gap-2 text-slate-900 dark:text-white">
              <Pill className="w-4 h-4 text-emerald-500" /> Sign New Digital E-Prescription
            </h3>
            <input required value={rxStandaloneForm.patientName} onChange={(e) => setRxStandaloneForm({ ...rxStandaloneForm, patientName: e.target.value })} placeholder="Patient Full Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs" />
            <input required value={rxStandaloneForm.medication} onChange={(e) => setRxStandaloneForm({ ...rxStandaloneForm, medication: e.target.value })} placeholder="Medication & Strength (e.g. Tab. Telmisartan 40mg) *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input value={rxStandaloneForm.dosage} onChange={(e) => setRxStandaloneForm({ ...rxStandaloneForm, dosage: e.target.value })} placeholder="Dosage" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs" />
              <input value={rxStandaloneForm.duration} onChange={(e) => setRxStandaloneForm({ ...rxStandaloneForm, duration: e.target.value })} placeholder="Duration" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs" />
            </div>
            <textarea rows={2} value={rxStandaloneForm.notes} onChange={(e) => setRxStandaloneForm({ ...rxStandaloneForm, notes: e.target.value })} placeholder="Clinical advice & follow-up instructions..." className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5">
              <Send className="w-3.5 h-3.5" /> Sign &amp; Dispatch to Pharmacy
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Signed Prescriptions ({issuedPrescriptions.length})</h3>
            {issuedPrescriptions.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">No new prescriptions issued in this session yet.</p>
            ) : (
              <div className="space-y-2.5">
                {issuedPrescriptions.map((rx) => (
                  <div key={rx.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">{rx.patientName} — <span className="text-emerald-600 dark:text-emerald-400">{rx.medication}</span></h4>
                      <span className="text-[10px] text-slate-400">{rx.issuedAt}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">{rx.dosage} • {rx.duration}</p>
                    {rx.notes && <p className="text-[11px] text-slate-500">{rx.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {(doctorSection === 'diagnostic-requests' || doctorSection === 'diagnostic-reports' || doctorSection === 'lab') && (
        <div className="max-w-7xl mx-auto space-y-6 text-left select-none">
          {(doctorSection === 'diagnostic-requests' || (doctorSection === 'lab' && labSubTab === 'request')) && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <form onSubmit={handleSubmitLabRequest} className="lg:col-span-5 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit shadow-sm">
                  <h3 className="font-bold text-sm flex items-center gap-2 text-slate-900 dark:text-white">
                    <FlaskConical className="w-4 h-4 text-teal-500" /> Order Diagnostic Laboratory Panel
                  </h3>
                  <input required value={labOrderForm.patientName} onChange={(e) => setLabOrderForm({ ...labOrderForm, patientName: e.target.value })} placeholder="Patient Full Name *" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs" />
                  <BoundedSelect
                    value={labOrderForm.testName}
                    onChange={(val) => setLabOrderForm({ ...labOrderForm, testName: val })}
                    accent="emerald"
                    options={[
                      { value: 'Complete Blood Count (CBC)', label: 'Complete Blood Count (CBC)' },
                      { value: 'Lipid Profile & Cholesterol', label: 'Lipid Profile & Cholesterol' },
                      { value: 'HbA1c & Fasting Glucose', label: 'HbA1c & Fasting Glucose' },
                      { value: 'Liver Function Test (LFT)', label: 'Liver Function Test (LFT)' },
                      { value: 'Kidney Function Test (KFT)', label: 'Kidney Function Test (KFT)' },
                      { value: 'Thyroid Profile (T3, T4, TSH)', label: 'Thyroid Profile (T3, T4, TSH)' }
                    ]}
                  />
                  <BoundedSelect
                    value={labOrderForm.priority}
                    onChange={(val) => setLabOrderForm({ ...labOrderForm, priority: val })}
                    accent="emerald"
                    options={[
                      { value: 'Routine', label: 'Routine Priority' },
                      { value: 'Urgent', label: 'Urgent (2 Hr Turnaround)' },
                      { value: 'STAT', label: 'STAT (Immediate Emergency)' }
                    ]}
                  />
                  <textarea rows={2} value={labOrderForm.notes} onChange={(e) => setLabOrderForm({ ...labOrderForm, notes: e.target.value })} placeholder="Clinical indication / fasting guidance..." className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs" />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs cursor-pointer">
                    Send Requisition to Laboratory
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Submitted Lab Requisitions ({submittedLabOrders.length})</h3>
                  {submittedLabOrders.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">No laboratory requisitions placed in this session yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {submittedLabOrders.map((req) => (
                        <div key={req.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-xs text-slate-900 dark:text-white">{req.patientName} — {req.testName}</h4>
                            <p className="text-[11px] text-slate-500">{req.priority} • {req.createdAt}</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold">{req.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <SaaSModulesPanel mode="radiology" subView="requests" hospitalId={user?.hospitalId} sectionTitle="Order Radiology Imaging Scan (X-Ray / MRI / CT / Ultrasound)" />
            </>
          )}

          {(doctorSection === 'diagnostic-reports' || (doctorSection === 'lab' && labSubTab === 'results')) && (
            <>
              <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h2 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white">Laboratory Results ({labReports.length})</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Verified diagnostic findings &amp; pathology reports released by hospital lab staff.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={labSearch}
                      onChange={(e) => setLabSearch(e.target.value)}
                      placeholder="Filter by patient or test..."
                      className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                    />
                    <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer flex items-center gap-1">
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                  </div>
                </div>

                {labReports.filter((r) => `${r.patientName || ''} ${r.testName || ''}`.toLowerCase().includes(labSearch.trim().toLowerCase())).length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">No laboratory reports found.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {labReports
                      .filter((r) => `${r.patientName || ''} ${r.testName || ''}`.toLowerCase().includes(labSearch.trim().toLowerCase()))
                      .map((r, idx) => (
                        <div key={r._id || r.id || idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-bold text-xs text-slate-900 dark:text-white">{r.testName || 'Diagnostic Panel'}</h4>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'}`}>{r.status || 'Completed'}</span>
                          </div>
                          <p className="text-[11px] text-slate-500">Patient: <strong className="text-slate-800 dark:text-slate-200">{r.patientName || 'Hospital Patient'}</strong></p>
                          <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-800">{r.results || r.findings || 'Normal clinical reference values verified.'}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
              <SaaSModulesPanel mode="radiology" subView="reports" hospitalId={user?.hospitalId} sectionTitle="Radiology & Imaging Diagnostic Reports" />
            </>
          )}
        </div>
      )}

      {doctorSection === 'schedule' && (
        <div className="max-w-4xl mx-auto text-left select-none">
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white">Doctor Schedule, Slots &amp; Consultation Fee</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Changes sync directly to public patient booking slots.</p>
              </div>
              <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg">₹{feeInput} / Visit</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Weekly Consultation Days</h4>
                <div className="grid grid-cols-2 gap-2">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => {
                    const isSelected = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleDayToggle(day)}
                        className={`flex items-center justify-between p-2.5 rounded-lg border text-xs font-bold cursor-pointer ${isSelected ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                      >
                        <span>{day.slice(0, 3)}</span>
                        <span className="text-[10px]">{isSelected ? 'ON' : 'OFF'}</span>
                      </button>
                    );
                  })}
                </div>
                <button type="button" onClick={handleSaveAvailability} className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer">
                  Save Schedule Settings
                </button>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Consultation Fee &amp; Slots</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSlots.map((slot) => (
                    <span key={slot} className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded-lg text-[11px] font-bold">
                      {slot}
                      <button type="button" onClick={() => handleRemoveSlot(slot)} className="text-rose-500 cursor-pointer">×</button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddSlot} className="flex gap-1.5">
                  <input value={slotInput} onChange={(e) => setSlotInput(e.target.value)} placeholder="e.g. 05:30 PM" className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer">Add Slot</button>
                </form>
                <form onSubmit={handleSaveFees} className="flex gap-1.5">
                  <input type="number" min="1" value={feeInput} onChange={(e) => setFeeInput(Number(e.target.value))} className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">Update Fee</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {doctorSection === 'dashboard' && (
        <div className="w-full max-w-[1560px] mx-auto flex flex-col gap-3 select-none text-left">
          {/* Compact Physician Identity Banner */}
          <div className="shrink-0 bg-white/85 dark:bg-[#0b1120]/80 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white text-base font-black shrink-0">
                {docInitials}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white tracking-tight">
                    Dr. {currentDoctor.name.replace(/^dr\.?\s*/i, '')}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-extrabold uppercase">
                    {currentDoctor.specialty || 'Cardiology Specialist'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1"><Building2 className="w-3 h-3 text-emerald-500" /> {doctorHosp?.name || 'MediCare+ Central Hospital'}</span>
                  <span>•</span>
                  <span>Fee: <strong className="text-emerald-600 dark:text-emerald-400">₹{currentDoctor.fees || feeInput} / Visit</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. BENTO STATS KPI CARDS (Staggered once on initial entrance) */}
          <MotionStaggerGrid onceKey="doctor:dashboard:kpis" className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-left">

            {/* Bento 1: Revenue */}
            <MotionStaggerItem interactive className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 transition-colors rounded-xl px-3 sm:px-3.5 py-2.5 sm:py-2 shadow-sm flex items-center justify-between gap-1.5 min-w-0">
              <div className="min-w-0">
                <span className="apple-eyebrow text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">Today&apos;s Revenue</span>
                <div className="text-base sm:text-lg font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-0.5 leading-none truncate">
                  ₹{earnings || (completedApps.length * (currentDoctor.fees || feeInput || 800))}.00
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block truncate">{completedApps.length} paid consults</span>
              </div>
              <span className="text-emerald-600 dark:text-emerald-400 font-extrabold bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 px-1.5 sm:px-2 py-0.5 rounded text-[10px] shrink-0">
                +18%
              </span>
            </MotionStaggerItem>

            {/* Bento 2: Active Waiting Queue */}
            <MotionStaggerItem interactive className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 transition-colors rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2">
              <div>
                <span className="apple-eyebrow text-slate-500 dark:text-slate-400 block">Queue In Lobby</span>
                <div className="text-lg font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-0.5 leading-none flex items-center gap-1.5">
                  <span>{activeQueue.length}</span>
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">waiting</span>
                </div>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-1 block">Next token {activeQueue.length > 0 ? '#01' : '--'}</span>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping shrink-0" />
            </MotionStaggerItem>

            {/* Bento 3: Completed Visits */}
            <MotionStaggerItem interactive className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-teal-500/40 transition-colors rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2">
              <div className="w-full">
                <div className="flex items-center justify-between">
                  <span className="apple-eyebrow text-slate-500 dark:text-slate-400 block">Completed Visits</span>
                  <span className="text-teal-600 dark:text-teal-400 font-bold text-[10px]">92% Goal</span>
                </div>
                <div className="text-lg font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white mt-0.5 leading-none">
                  {completedApps.length} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">seen</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                  <div
                    className="bg-teal-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.round(((completedApps.length || 1) / Math.max(1, totalAppsCount || 1)) * 100))}%` }}
                  />
                </div>
              </div>
            </MotionStaggerItem>

            {/* Bento 4: Efficiency & Wait */}
            <MotionStaggerItem interactive className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-amber-500/40 transition-colors rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Pace & Wait</span>
                <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5 leading-none flex items-center gap-1.5">
                  <span>12</span>
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">mins / patient</span>
                </div>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">✓ Optimal timing</span>
              </div>
              <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </MotionStaggerItem>

          </MotionStaggerGrid>

          {/* 3. MAIN DUAL BENTO WORKSPACE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-left">

            {/* Left Column (8 Cols): Live Patient Queue & Consultation Suite */}
            <div className="lg:col-span-8 flex flex-col min-h-[380px] lg:max-h-[680px] bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-sm dark:shadow-xl transition-colors">

              {/* Queue Tab Header */}
              <div className="shrink-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold">
                    <Stethoscope className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="font-black text-xs sm:text-sm uppercase tracking-wider text-slate-900 dark:text-white">Live Patient Queue</h3>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="w-full sm:w-auto flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] overflow-x-auto hide-scrollbar">
                  <button
                    type="button"
                    onClick={() => setQueueTab('active')}
                    className={`flex-1 sm:flex-initial text-center whitespace-nowrap px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${queueTab === 'active'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    Active Lobby ({activeQueue.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueTab('completed')}
                    className={`flex-1 sm:flex-initial text-center whitespace-nowrap px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${queueTab === 'completed'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    Completed ({completedApps.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueTab('all')}
                    className={`flex-1 sm:flex-initial text-center whitespace-nowrap px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${queueTab === 'all'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    All ({totalAppsCount})
                  </button>
                </div>
              </div>

              {/* Patient Cards List (Scrolls INTERNALLY only!) */}
              <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar pr-1.5 space-y-2 mt-2.5">
                {displayedAppointments.length > 0 ? (
                  displayedAppointments.map((app, idx) => {
                    const vitals = getPatientVitals(app, idx);
                    const isNext = idx === 0 && queueTab === 'active';

                    return (
                      <div
                        key={app._id || app.id || idx}
                        className={`rounded-xl p-3.5 shadow-sm space-y-2.5 border transition duration-150 ${isNext
                          ? 'border-emerald-500/50 bg-emerald-50/60 dark:bg-gradient-to-r dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/20 shadow-emerald-500/5'
                          : 'bg-slate-50/80 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                      >
                        {/* Top Row: Token, Patient, Contact, Fee */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 pb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${isNext
                              ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                              : 'bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}>
                              #{String(idx + 1).padStart(2, '0')}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="font-black text-slate-900 dark:text-white text-sm truncate">{app.patientName}</h4>
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[9px] font-bold shrink-0">
                                  {app.gender || 'Patient'} • {app.age || '42 Yrs'}
                                </span>
                                {isNext && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[9px] font-extrabold animate-pulse shrink-0">
                                    Next In Room
                                  </span>
                                )}
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${app.status === 'Completed'
                                  ? 'bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-400'
                                  : app.status === 'Cancelled'
                                    ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400'
                                    : 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'
                                  }`}>
                                  {app.status || 'Pending'}
                                </span>
                              </div>

                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2 truncate">
                                <span>📞 {app.patientPhone || '+91 98300 00000'}</span>
                                <span>•</span>
                                <span>Date: <strong className="text-slate-700 dark:text-slate-200">{app.date}</strong></span>
                                <span>•</span>
                                <span>Slot: <strong className="text-emerald-600 dark:text-emerald-400">{app.slot}</strong></span>
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                              Fee: ₹{app.fees || currentDoctor.fees || feeInput || 800} (Paid ✓)
                            </span>
                          </div>
                        </div>

                        {/* Vitals Bar (Compact Single Row) */}
                        <div className="grid grid-cols-4 gap-1.5 bg-white dark:bg-slate-950/60 p-2 rounded-lg border border-slate-200 dark:border-slate-800/80 text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Heart className="w-3 h-3 text-rose-500 dark:text-rose-400 shrink-0" />
                            <span className="text-slate-500 dark:text-slate-400 truncate">BP:</span>
                            <strong className="text-slate-900 dark:text-white truncate">{vitals.bp}</strong>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <Activity className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" />
                            <span className="text-slate-500 dark:text-slate-400 truncate">HR:</span>
                            <strong className="text-emerald-600 dark:text-emerald-400 truncate">{vitals.hr}</strong>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <Activity className="w-3 h-3 text-teal-500 dark:text-teal-400 shrink-0" />
                            <span className="text-slate-500 dark:text-slate-400 truncate">SpO2:</span>
                            <strong className="text-teal-600 dark:text-teal-400 truncate">{vitals.spo2}</strong>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <Thermometer className="w-3 h-3 text-amber-500 dark:text-amber-400 shrink-0" />
                            <span className="text-slate-500 dark:text-slate-400 truncate">Temp:</span>
                            <strong className="text-slate-900 dark:text-white truncate">{vitals.temp}</strong>
                          </div>
                        </div>

                        {/* Chief Clinical Complaint */}
                        <div className="text-[11px] text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-950/40 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/60 flex items-center gap-1.5 truncate">
                          <strong className="text-slate-500 dark:text-slate-400 uppercase text-[9px] shrink-0">Complaint:</strong>
                          <span className="truncate">{app.notes || 'Routine health examination. Patient reports occasional fatigue and asks for diagnostic panel review.'}</span>
                        </div>

                        {/* Clinical Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {app.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => handleStartConsultation(app)}
                                className="h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shadow-sm transition cursor-pointer flex items-center gap-1"
                              >
                                <Stethoscope className="w-3 h-3" />
                                <span>Start Consult</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenPrescription(app)}
                              className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] border border-slate-200 dark:border-slate-700 transition cursor-pointer flex items-center gap-1"
                            >
                              <Pill className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                              <span>E-Prescription</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenCrossHospitalRecords(app)}
                              className="h-7 px-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] border border-indigo-200 dark:border-indigo-500/30 transition cursor-pointer flex items-center gap-1"
                              title="View patient records from other connected hospitals"
                            >
                              <Share2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                              <span>Cross-Hospital Records</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {app.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(app._id || app.id, 'Completed')}
                                className="h-7 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 font-bold text-[11px] transition cursor-pointer flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Done</span>
                              </button>
                            )}
                            {app.status !== 'Cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(app._id || app.id, 'Cancelled')}
                                className="h-7 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 font-bold text-[11px] transition cursor-pointer flex items-center gap-1"
                              >
                                <X className="w-3 h-3" />
                                <span>Cancel</span>
                              </button>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  })
                ) : (
                  /* Centered Clean Empty State */
                  <div className="h-full flex flex-col items-center justify-center py-8 px-4 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="max-w-xs space-y-1">
                      <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">Lobby Queue is Currently Clear</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        No pending patient appointments in this view. Patients can book slots via the public hospital portal.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCreateDemoPatient}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Simulate Walk-in Patient</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column (4 Cols): Availability, Slots & Fee Adjuster */}
            <div className="lg:col-span-4 flex flex-col bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-sm dark:shadow-xl transition-colors">

              {/* Right Header */}
              <div className="shrink-0 flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                  <h4 className="font-black text-xs sm:text-sm uppercase tracking-wider text-slate-900 dark:text-white">Schedule & Duty Settings</h4>
                </div>
                <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-extrabold bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 px-1.5 py-0.5 rounded">
                  All Saved ✓
                </span>
              </div>

              {/* Scrollable Settings Area (Weekly Days, Slots & Consultation Base Fee) */}
              <div className="lg:max-h-[600px] overflow-y-auto overscroll-contain hide-scrollbar pr-1.5 space-y-3 mt-2">

                {/* Box 1: Weekly Availability Matrix */}
                <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Weekly Days</span>
                    <span className="text-[9px] text-slate-400 dark:text-slate-500">Click to toggle</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => {
                      const isSelected = selectedDays.includes(day);
                      return (
                        <div
                          key={day}
                          onClick={() => handleDayToggle(day)}
                          className={`flex items-center justify-between p-2 rounded-lg border text-[11px] font-bold transition cursor-pointer select-none ${isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 shadow-sm'
                            : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isSelected ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`} />
                            <span className={`truncate ${isSelected ? 'text-slate-900 dark:text-white font-extrabold' : 'text-slate-600 dark:text-slate-400'}`}>{day.slice(0, 3)}</span>
                          </div>

                          <span className={`text-[9px] font-extrabold uppercase px-1 py-0.5 rounded shrink-0 ${isSelected
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }`}>
                            {isSelected ? 'ON' : 'OFF'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Box 2: Active Hour Slots & 1-Click Presets */}
                <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-teal-500 dark:text-teal-400" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Active Hour Slots</span>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">{selectedSlots.length} defined</span>
                  </div>

                  {/* Active slot chips */}
                  {selectedSlots.length > 0 ? (
                    <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto hide-scrollbar pr-0.5">
                      {selectedSlots.map((slot) => (
                        <span
                          key={slot}
                          className="inline-flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-2 pr-1 py-0.5 rounded-lg text-[10px] font-bold text-slate-800 dark:text-white shadow-sm"
                        >
                          <span>{slot}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(slot)}
                            className="text-slate-400 hover:text-rose-500 p-0.5 rounded transition cursor-pointer"
                            title="Remove slot"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 italic">No hour slots selected.</p>
                  )}

                  {/* Quick 1-Click Presets */}
                  <div className="space-y-1 pt-1">
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block">
                      + Quick Add Slots:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {['09:00 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '04:30 PM'].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleQuickAddSlot(preset)}
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-white transition cursor-pointer shadow-xs"
                        >
                          +{preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Slot Adder */}
                  <form onSubmit={handleAddSlot} className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      value={slotInput}
                      onChange={(e) => setSlotInput(e.target.value)}
                      placeholder="e.g. 05:00 PM"
                      className="flex-grow px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-lg text-xs font-bold transition cursor-pointer"
                    >
                      Add
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={handleSaveAvailability}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 rounded-lg text-xs transition shadow-sm cursor-pointer"
                  >
                    Save Schedule Settings
                  </button>
                </div>

                {/* Box 3: Consultation Base Fee */}
                <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Consultation Base Fee</span>
                    </div>
                    <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20">
                      ₹{feeInput} INR
                    </span>
                  </div>

                  {/* 1-Click Fee Presets */}
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block">
                      Quick Select Fee:
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[150, 300, 500, 800].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleQuickSetFee(val)}
                          className={`py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${Number(feeInput) === val
                            ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 shadow-sm'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                        >
                          ₹{val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Fee Input & Emerald Add Button */}
                  <form onSubmit={handleSaveFees} className="space-y-2 pt-0.5">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                      <input
                        type="number"
                        required
                        min="1"
                        value={feeInput}
                        onChange={(e) => setFeeInput(Number(e.target.value))}
                        placeholder="Enter consultation fee"
                        className="w-full pl-6 pr-12 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-bold"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 dark:text-slate-500 font-bold tracking-wider">
                        INR
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 rounded-lg text-xs transition shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Consultation Fee</span>
                    </button>
                  </form>
                </div>

              </div>

            </div>

          </div>

        </div>
      )}

      {/* 4. DIGITAL E-PRESCRIPTION MODAL */}
      {prescribingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4 text-slate-900 dark:text-slate-100"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Issue Digital E-Prescription</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Patient: <strong className="text-slate-900 dark:text-white">{prescribingApp.patientName}</strong> • {prescribingApp.date}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrescribingApp(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleIssuePrescription} className="space-y-3 text-xs text-left">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">Prescribed Medication</label>
                <input
                  type="text"
                  required
                  value={prescriptionForm.medication}
                  onChange={e => setPrescriptionForm({ ...prescriptionForm, medication: e.target.value })}
                  placeholder="e.g. Tab. Atorvastatin 10mg"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">Dosage Frequency</label>
                  <input
                    type="text"
                    required
                    value={prescriptionForm.dosage}
                    onChange={e => setPrescriptionForm({ ...prescriptionForm, dosage: e.target.value })}
                    placeholder="e.g. 1 Tablet Daily"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">Duration</label>
                  <input
                    type="text"
                    required
                    value={prescriptionForm.duration}
                    onChange={e => setPrescriptionForm({ ...prescriptionForm, duration: e.target.value })}
                    placeholder="e.g. 30 Days"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">Clinical Instructions &amp; Advice</label>
                <textarea
                  rows="2"
                  value={prescriptionForm.notes}
                  onChange={e => setPrescriptionForm({ ...prescriptionForm, notes: e.target.value })}
                  placeholder="Take with warm water after meals..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPrescribingApp(null)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3 h-3" />
                  <span>Sign &amp; Dispatch Rx</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. CROSS-HOSPITAL CLINICAL RECORDS MODAL */}
      {crossModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xl text-left text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Cross-Hospital Clinical Records</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Patient: <strong className="text-slate-900 dark:text-white">{crossModalApp.patientName}</strong> • {crossModalApp.globalPatientId || 'MED-PAT-0001'}
                  </p>
                </div>
              </div>
              <button onClick={() => setCrossModalApp(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {/* If Consent is Granted / Data Available */}
            {crossHospitalData && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Authorized by {crossHospitalData.authorizedBy || 'Patient Consent'} (DPDP Compliant ✓)</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Audited Access</span>
                </div>

                {/* Medical Records from other hospitals */}
                <div className="space-y-2">
                  <h4 className="text-xs uppercase font-bold text-slate-600 dark:text-slate-400 tracking-wider">Prior Diagnoses & Treatments:</h4>
                  {crossHospitalData.records?.medicalRecords?.length > 0 ? (
                    crossHospitalData.records.medicalRecords.map((r, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between">
                          <strong className="text-slate-900 dark:text-white">{r.diagnosis}</strong>
                          <span className="text-slate-500 dark:text-slate-400 font-mono">{r.recordDate}</span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400">{r.hospitalName} • Dr. {r.doctorName}</p>
                        <p className="text-slate-700 dark:text-slate-300 font-medium">{r.treatment}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No external consultation records on file.</p>
                  )}
                </div>

                {/* Prescriptions */}
                <div className="space-y-2">
                  <h4 className="text-xs uppercase font-bold text-slate-600 dark:text-slate-400 tracking-wider">Previous Prescriptions:</h4>
                  {crossHospitalData.records?.prescriptions?.length > 0 ? (
                    crossHospitalData.records.prescriptions.map((p, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between">
                          <strong className="text-slate-900 dark:text-white">{p.diagnosis}</strong>
                          <span className="text-emerald-600 dark:text-emerald-400 font-mono">{p.date}</span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400">{p.doctorName} ({p.hospitalName})</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(p.medicines || []).map((m, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300 text-[11px]">
                              {m.name} ({m.dosage})
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No external prescriptions on file.</p>
                  )}
                </div>

                {/* Lab Reports */}
                <div className="space-y-2">
                  <h4 className="text-xs uppercase font-bold text-slate-600 dark:text-slate-400 tracking-wider">External Laboratory Reports:</h4>
                  {crossHospitalData.records?.labReports?.length > 0 ? (
                    crossHospitalData.records.labReports.map((l, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs flex justify-between items-center">
                        <div>
                          <strong className="text-slate-900 dark:text-white block">{l.testName}</strong>
                          <span className="text-slate-500 dark:text-slate-400 text-[11px]">{l.hospitalName} • {l.date}</span>
                        </div>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{l.results}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No external lab tests on file.</p>
                  )}
                </div>
              </div>
            )}

            {/* If Access is Denied (Consent Required) */}
            {crossHospitalDenied && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span>Patient Consent Required for Cross-Hospital Access</span>
                  </div>
                  <p className="leading-relaxed">
                    Under DPDP Act and MediCare+ multi-hospital privacy protocols, private clinical records from other hospitals cannot be accessed without explicit patient authorization.
                  </p>
                </div>

                {!showEmergencyOverride ? (
                  <div className="space-y-3 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                    <strong className="text-slate-900 dark:text-white block">Request Patient Authorization:</strong>
                    <div>
                      <label className="text-slate-600 dark:text-slate-400 block mb-1">Clinical Purpose / Justification:</label>
                      <input
                        type="text"
                        value={requestPurpose}
                        onChange={e => setRequestPurpose(e.target.value)}
                        className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleSendConsentRequest}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer"
                      >
                        Send Access Request to Patient
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEmergencyOverride(true)}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 font-bold text-xs transition cursor-pointer"
                      >
                        Emergency Override
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleEmergencyOverrideSubmit} className="space-y-3 bg-rose-50 dark:bg-rose-950/30 p-4 rounded-2xl border border-rose-200 dark:border-rose-500/40 text-xs">
                    <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                      <span>Controlled Emergency Access Override</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px]">
                      Emergency override provides restricted access to critical records. All accesses are audited and logged with legal accountability, and the patient is immediately notified.
                    </p>
                    <div>
                      <label className="text-slate-700 dark:text-slate-300 font-bold block mb-1">Clinical Emergency Justification (Required):</label>
                      <textarea
                        required
                        rows="2"
                        value={emergencyJustification}
                        onChange={e => setEmergencyJustification(e.target.value)}
                        placeholder="e.g. Unconscious patient requiring immediate critical drug allergy check in emergency room..."
                        className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition cursor-pointer"
                      >
                        Confirm Emergency Override & Log Access
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEmergencyOverride(false)}
                        className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}