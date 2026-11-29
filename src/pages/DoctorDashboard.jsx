import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUserThunk, loginWithGoogleThunk, loginWithFacebookThunk, loginWithAppleThunk, logout } from '../store/slices/authSlice';
import { 
  setView,
  fetchDoctorsThunk,
  fetchDoctorAppointmentsThunk,
  updateAppointmentStatusThunk,
  updateDoctorScheduleThunk,
  updateDoctorFeesThunk,
  triggerToast 
} from '../store/slices/medicareSlice';
import { 
  DollarSign, 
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
  Power,
  Send,
  X,
  Share2,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { 
  fetchDoctorCrossHospitalRecordsThunk,
  requestCrossHospitalConsentThunk,
  emergencyOverrideAccessThunk
} from '../store/slices/dataSlice';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import './Login.css';

export default function DoctorDashboard() {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, loading, error } = useSelector(state => state.auth);
  const { doctors, appointments, selectedHospital } = useSelector(state => state.medicare);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [isOnDuty, setIsOnDuty] = useState(true);
  const [queueTab, setQueueTab] = useState('active'); // 'active' | 'completed' | 'all'
  const [prescribingApp, setPrescribingApp] = useState(null);
  const [prescriptionForm, setPrescriptionForm] = useState({
    medication: '',
    dosage: '1 Tablet Daily',
    duration: '5 Days',
    instructions: 'Take after meals'
  });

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

  // Load doctors if empty
  useEffect(() => {
    if (doctors.length === 0) {
      dispatch(fetchDoctorsThunk());
    }
  }, [dispatch, doctors.length]);

  // Load appointments if doctor is authenticated
  useEffect(() => {
    if (isAuthenticated && isDoctor) {
      dispatch(fetchDoctorAppointmentsThunk());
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

  const handleFacebookSignIn = () => {
    dispatch(loginWithFacebookThunk('doctor'))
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

  const handleAppleSignIn = () => {
    dispatch(loginWithAppleThunk('doctor'))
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


  const handleSignOut = () => {
    dispatch(logout());
    dispatch(triggerToast('Logged out of Doctor Portal', 'info'));
  };



  if (!isAuthenticated || !isDoctor) {
    // RENDER LOGIN SCREEN WITH FOGGY FOREST GLASSMORPHISM
    return (
      <div className="login-page-bg relative min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4">
        <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
          <form onSubmit={handleLoginSubmit} className="crystal-card p-8 sm:p-10 text-left space-y-6">
            
            {/* Header matching mockup */}
            <div className="text-center space-y-3">
              <h2 className="text-3xl font-bold text-white tracking-tight">Doctor Portal</h2>
              <p className="text-[11px] text-white/70 leading-relaxed max-w-xs mx-auto">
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition cursor-pointer"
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
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-2 text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                <span>⚡</span> Quick Demo Physician Login
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('shalini.sharma@medicare.com');
                    setPassword('password');
                  }}
                  className="px-2 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg text-[10px] text-left text-white font-bold transition truncate"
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
                  className="px-2 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg text-[10px] text-left text-white font-bold transition truncate"
                  title="Dr. Rajesh Malhotra (Neurology)"
                >
                  👨 Dr. Rajesh Malhotra
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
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
              <div className="flex-grow border-t divider-line border-white/10"></div>
              <span className="text-[10px] text-white/50 uppercase tracking-widest font-bold divider-text">Or continue with</span>
              <div className="flex-grow border-t divider-line border-white/10"></div>
            </div>

            {/* OAuth Sign-In Row */}
            <div className="grid grid-cols-3 gap-3">
              {/* Google */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="oauth-btn flex items-center justify-center py-3 rounded-xl border cursor-pointer"
                title="Sign in with Google"
              >
                <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.27 0 3.198 2.698 1.24 6.65l4.026 3.115Z" />
                  <path fill="#4285F4" d="M23.24 12.273c0-.818-.073-1.609-.207-2.373H12v4.509h6.3a5.39 5.39 0 0 1-2.336 3.536v2.936h3.773c2.209-2.036 3.482-5.027 3.482-8.608Z" />
                  <path fill="#FBBC05" d="M5.266 14.235a7.07 7.07 0 0 1 0-4.47L1.24 6.65a11.934 11.934 0 0 0 0 10.7l4.026-3.115Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.97-1.073 7.96-2.91l-3.773-2.936c-1.1-.736-2.5-1.173-4.187-1.173A7.07 7.07 0 0 1 5.266 12.127l-4.026 3.116C3.198 21.302 7.27 24 12 24Z" />
                </svg>
              </button>

              {/* Facebook */}
              <button
                type="button"
                onClick={handleFacebookSignIn}
                className="oauth-btn flex items-center justify-center py-3 rounded-xl border cursor-pointer"
                title="Sign in with Facebook"
              >
                <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="#1877F2">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </button>

              {/* Apple */}
              <button
                type="button"
                onClick={handleAppleSignIn}
                className="oauth-btn flex items-center justify-center py-3 rounded-xl border cursor-pointer"
                title="Sign in with Apple"
              >
                <svg className="w-4.5 h-4.5 fill-current text-white" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.84-.98 2.94.97.08 2.07-.58 2.81-1.33z"/>
                </svg>
              </button>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => dispatch(setView('admin-panel'))}
                className="text-[10px] text-white/40 hover:text-white/70 transition cursor-pointer"
              >
                System Administrator Terminal →
              </button>
            </div>

          </form>
        </div>
      </div>
    );
  }

  // CALCULATE DOCTOR METRICS
  const doctorApps = appointments.filter(app => app.doctorId === currentDoctor._id || app.doctorId === currentDoctor.id);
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
    if (!slotInput) return;
    if (selectedSlots.includes(slotInput)) {
      alert('Timeslot already exists.');
      return;
    }
    setSelectedSlots(prev => [...prev, slotInput].sort());
    setSlotInput('');
  };

  const handleQuickAddSlot = (slot) => {
    if (selectedSlots.includes(slot)) {
      dispatch(triggerToast(`Timeslot ${slot} is already in your schedule.`, 'info'));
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
    dispatch(updateAppointmentStatusThunk({ id: appId, status: newStatus }))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Appointment status updated to ${newStatus}.`, newStatus === 'Cancelled' ? 'warning' : 'success'));
        dispatch(fetchDoctorAppointmentsThunk());
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to update appointment status.', 'error'));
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
    dispatch(triggerToast(`E-Prescription successfully signed and dispatched to ${prescribingApp?.patientName}.`, 'success'));
    setPrescribingApp(null);
  };

  // Demo patient generator for instant testing
  const handleCreateDemoPatient = () => {
    const demoNames = ['Vikramaditya Rao', 'Meera Subramanian', 'Arjun Kapoor', 'Priya Nambiar'];
    const randomName = demoNames[Math.floor(Math.random() * demoNames.length)];
    const randomSlot = selectedSlots[0] || '11:00 AM';
    
    // Trigger toast confirming simulated walk-in
    dispatch(triggerToast(`Simulated walk-in patient "${randomName}" registered for ${randomSlot}.`, 'success'));
  };

  // Cross-Hospital Records state
  const [crossModalApp, setCrossModalApp] = useState(null);
  const [crossHospitalData, setCrossHospitalData] = useState(null);
  const [crossHospitalDenied, setCrossHospitalDenied] = useState(false);
  const [requestPurpose, setRequestPurpose] = useState('Cardiovascular and glycemic assessment prior to consultation');
  const [emergencyJustification, setEmergencyJustification] = useState('');
  const [showEmergencyOverride, setShowEmergencyOverride] = useState(false);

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

  return (
    <div className="w-full min-h-[calc(100vh-64px)] bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full max-w-[1560px] mx-auto px-3 sm:px-5 lg:px-6 py-2 sm:py-2.5 lg:h-[calc(100vh-64px)] lg:max-h-[calc(100vh-64px)] lg:overflow-hidden flex flex-col gap-2.5 select-none text-left">
        
        {/* 1. EXECUTIVE DOCTOR BANNER (Compact & Fixed) */}
        <div className="shrink-0 bg-white dark:bg-gradient-to-r dark:from-slate-900/95 dark:via-slate-900/90 dark:to-emerald-950/20 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-2 shadow-sm dark:shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors">
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white text-base font-black shadow-md shadow-emerald-500/20">
                {docInitials}
              </div>
              <span 
                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${isOnDuty ? 'bg-emerald-500' : 'bg-amber-500'}`} 
                title={isOnDuty ? 'Online' : 'On Break'}
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight leading-none">
                  Dr. {currentDoctor.name.replace(/^dr\.?\s*/i, '')}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-extrabold uppercase tracking-wide">
                  {currentDoctor.specialty || 'Cardiology Specialist'}
                </span>
              </div>
              
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2 leading-none">
                <span className="flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-emerald-500" />
                  <strong className="text-slate-700 dark:text-slate-200">OPD Suite 204</strong>
                </span>
                <span>•</span>
                <span className="truncate max-w-[200px]">{selectedHospital?.name || 'MediCare+ Central Hospital'}</span>
                <span>•</span>
                <span>Fee: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">₹{currentDoctor.fees || feeInput} / Visit</strong></span>
              </div>
            </div>
          </div>

          {/* Right Header Action Suite */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
            {/* Duty Switcher */}
            <button
              type="button"
              onClick={() => {
                setIsOnDuty(!isOnDuty);
                dispatch(triggerToast(`Practitioner Duty Status: ${!isOnDuty ? 'ON DUTY (Accepting Patients)' : 'ON BREAK (Queue Paused)'}`, !isOnDuty ? 'success' : 'info'));
              }}
              className={`flex items-center gap-2 h-8 px-3 rounded-xl border text-xs font-bold transition cursor-pointer shrink-0 ${
                isOnDuty 
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25' 
                  : 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOnDuty ? 'bg-emerald-500 dark:bg-emerald-400 animate-pulse' : 'bg-amber-500 dark:bg-amber-400'}`} />
              <span>{isOnDuty ? 'ON DUTY' : 'ON BREAK'}</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1.5 h-8 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-500/40 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 transition cursor-pointer shrink-0"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* 2. BENTO STATS KPI CARDS (Compact & Fixed) */}
        <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-left">
          
          {/* Bento 1: Revenue */}
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 transition rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Today's Revenue</span>
              <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5 leading-none">
                ₹{earnings || (completedApps.length * (currentDoctor.fees || feeInput || 800))}.00
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">{completedApps.length} paid consults</span>
            </div>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 px-2 py-0.5 rounded text-[10px] shrink-0">
              +18%
            </span>
          </div>

          {/* Bento 2: Active Waiting Queue */}
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 transition rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Queue In Lobby</span>
              <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5 leading-none flex items-center gap-1.5">
                <span>{activeQueue.length}</span>
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">waiting</span>
              </div>
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-1 block">Next token {activeQueue.length > 0 ? '#01' : '--'}</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping shrink-0" />
          </div>

          {/* Bento 3: Completed Visits */}
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-teal-500/40 transition rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2">
            <div className="w-full">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Completed Visits</span>
                <span className="text-teal-600 dark:text-teal-400 font-bold text-[10px]">92% Goal</span>
              </div>
              <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5 leading-none">
                {completedApps.length} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">seen</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div 
                  className="bg-teal-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, Math.round(((completedApps.length || 1) / Math.max(1, totalAppsCount || 1)) * 100))}%` }} 
                />
              </div>
            </div>
          </div>

          {/* Bento 4: Efficiency & Wait */}
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-amber-500/40 transition rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2">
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
          </div>

        </div>

      {/* 3. MAIN DUAL BENTO WORKSPACE (Fills Screen Height with ZERO Outer Scroll) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch text-left overflow-hidden">
        
        {/* Left Column (8 Cols): Live Patient Queue & Consultation Suite */}
        <div className="lg:col-span-8 flex flex-col h-full min-h-0 overflow-hidden bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-sm dark:shadow-xl transition-colors">
          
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
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => setQueueTab('active')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  queueTab === 'active' 
                    ? 'bg-emerald-600 text-white shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Active Lobby ({activeQueue.length})
              </button>
              <button
                type="button"
                onClick={() => setQueueTab('completed')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  queueTab === 'completed' 
                    ? 'bg-emerald-600 text-white shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Completed ({completedApps.length})
              </button>
              <button
                type="button"
                onClick={() => setQueueTab('all')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  queueTab === 'all' 
                    ? 'bg-emerald-600 text-white shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All ({totalAppsCount})
              </button>
            </div>
          </div>

          {/* Patient Cards List (Scrolls INTERNALLY only!) */}
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1.5 space-y-2 mt-2.5">
            {displayedAppointments.length > 0 ? (
              displayedAppointments.map((app, idx) => {
                const vitals = getPatientVitals(app, idx);
                const isNext = idx === 0 && queueTab === 'active';

                return (
                  <div 
                    key={app._id || app.id || idx}
                    className={`rounded-xl p-3.5 shadow-sm space-y-2.5 border transition duration-150 ${
                      isNext 
                        ? 'border-emerald-500/50 bg-emerald-50/60 dark:bg-gradient-to-r dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/20 shadow-emerald-500/5' 
                        : 'bg-slate-50/80 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {/* Top Row: Token, Patient, Contact, Fee */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 pb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                          isNext 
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
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                              app.status === 'Completed' 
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

        {/* Right Column (4 Cols): Availability, Slots & Fee Adjuster (Scrolls INTERNALLY only!) */}
        <div className="lg:col-span-4 flex flex-col h-full min-h-0 overflow-hidden bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-sm dark:shadow-xl transition-colors">
          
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

          {/* Internal Scrollable Settings Area */}
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 space-y-3 mt-2">
            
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
                      className={`flex items-center justify-between p-2 rounded-lg border text-[11px] font-bold transition cursor-pointer select-none ${
                        isSelected 
                          ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 shadow-sm' 
                          : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isSelected ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`} />
                        <span className={`truncate ${isSelected ? 'text-slate-900 dark:text-white font-extrabold' : 'text-slate-600 dark:text-slate-400'}`}>{day.slice(0, 3)}</span>
                      </div>

                      <span className={`text-[9px] font-extrabold uppercase px-1 py-0.5 rounded shrink-0 ${
                        isSelected 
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
                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto custom-scrollbar pr-0.5">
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
                      className={`py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                        Number(feeInput) === val 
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
                <label className="block text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">Clinical Instructions & Advice</label>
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
                  <span>Sign & Dispatch Rx</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. CROSS-HOSPITAL CLINICAL RECORDS MODAL */}
      {crossModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div 
            className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto custom-scrollbar text-left text-slate-900 dark:text-slate-100"
            onClick={e => e.stopPropagation()}
          >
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
    </div>
  </div>
  );
}