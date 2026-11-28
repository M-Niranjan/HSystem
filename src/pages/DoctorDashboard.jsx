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
import { DollarSign, Calendar, CheckCircle, XOctagon, User, Clock, Trash2, Edit2, ShieldAlert, KeyRound, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import './Login.css';

export default function DoctorDashboard() {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, loading, error } = useSelector(state => state.auth);
  const { doctors, appointments } = useSelector(state => state.medicare);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Find corresponding doctor profile by email or synthesize fallback
  let currentDoctor = doctors.find(d => d.email && d.email.toLowerCase() === user?.email?.toLowerCase());

  if (!currentDoctor && isAuthenticated && role === 'doctor') {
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
    if (isAuthenticated && role === 'doctor') {
      dispatch(fetchDoctorAppointmentsThunk());
    }
  }, [dispatch, isAuthenticated, role]);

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
        if (res.role !== 'doctor') {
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
        if (res.role !== 'doctor') {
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
        if (res.role !== 'doctor') {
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
        if (res.role !== 'doctor') {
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



  if (!isAuthenticated || role !== 'doctor') {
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
  const cancelledAppsCount = doctorApps.filter(app => app.status === 'Cancelled').length;
  
  // Earnings: completed appointments fees + paid stripe appointments
  const earnings = doctorApps
    .filter(app => app.status === 'Completed' || app.paymentStatus === 'Paid')
    .reduce((sum, app) => sum + (app.fees || 0), 0);

  // Active Queue: Pending or Confirmed
  const activeQueue = doctorApps.filter(app => ['Pending', 'Confirmed'].includes(app.status));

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
    e.preventDefault();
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
        dispatch(triggerToast(`Consultation fees adjusted to ₹${feeInput}`, 'success'));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to update consulting fees.', 'error'));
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left border-b border-slate-200 pb-5">
        <div>
          <span className="text-[10px] uppercase font-black tracking-widest text-teal-700">Practitioner Board</span>
          <h2 className="text-3xl font-extrabold text-slate-900">Dr. {currentDoctor.name.split(' ').pop()}'s Desk</h2>
          <p className="text-xs text-slate-500">
            Monitor appointments queue, adjust consult fees, and selectively toggle schedule parameters.
          </p>
        </div>

        <button
          onClick={handleSignOut}
          className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition"
        >
          Sign Out Portal
        </button>
      </div>

      {/* 1. METRIC ANALYTICS CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-left">
        
        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-teal-50 text-teal-700 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Earnings</p>
            <p className="text-xl font-extrabold text-slate-800">₹{earnings}.00</p>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Appointments</p>
            <p className="text-xl font-extrabold text-slate-800">{totalAppsCount}</p>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Completed</p>
            <p className="text-xl font-extrabold text-slate-800">{completedApps.length}</p>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-700 rounded-xl">
            <XOctagon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Cancelled</p>
            <p className="text-xl font-extrabold text-slate-800">{cancelledAppsCount}</p>
          </div>
        </div>

      </div>

      {/* 2. MAIN LAYOUT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start text-left">
        
        {/* Left 2 Columns: Live Queue Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Live Active Queue ({activeQueue.length})</h3>
            <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded font-extrabold">Active Bookings</span>
          </div>

          {activeQueue.length > 0 ? (
            <div className="space-y-4">
              {activeQueue.map(app => (
                <div 
                  key={app._id || app.id}
                  className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex flex-col md:flex-row justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center text-xs font-black">
                        {app.patientName ? app.patientName[0] : 'P'}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-800 text-sm">{app.patientName}</h4>
                        <p className="text-[10px] text-slate-400">{app.patientEmail} • {app.patientPhone}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-teal-600" />
                        <span>Date: <strong className="text-slate-700 font-semibold">{app.date}</strong></span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-teal-600" />
                        <span>Slot: <strong className="text-slate-700 font-semibold">{app.slot}</strong></span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <span>Fee: <strong className="text-slate-800 font-bold">₹{app.fees}</strong></span>
                      </p>
                    </div>

                    {app.notes && (
                      <p className="text-[11px] text-slate-400 leading-tight bg-white/50 p-2.5 rounded border border-white/20">
                        {app.notes}
                      </p>
                    )}
                  </div>

                  {/* Actions Dropdown / Buttons */}
                  <div className="flex md:flex-col justify-end items-end gap-2 shrink-0 self-end md:self-center">
                    <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 hidden md:block">Update State</span>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdateStatus(app._id || app.id, 'Completed')}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
                      >
                        Complete
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(app._id || app.id, 'Cancelled')}
                        className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 rounded-xl text-xs font-bold transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border border-dashed border-teal-500/25 rounded-2xl bg-white/70 backdrop-blur-md text-slate-400 space-y-1.5">
              <p className="font-bold text-sm">Queue is empty</p>
              <p className="text-xs">No active patient appointments registered for your profile.</p>
            </div>
          )}
        </div>

        {/* Right 1 Column: Availability Management & Fees Editor */}
        <div className="space-y-6">
          
          {/* Availability days selector */}
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Calendar className="w-5 h-5 text-teal-600" />
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Schedule Days</h3>
            </div>

            <div className="space-y-2">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => {
                const isSelected = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDayToggle(day)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition ${isSelected ? 'border-teal-600 bg-teal-50/20 text-teal-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    <span>{day}</span>
                    <input 
                      type="checkbox" 
                      checked={isSelected}
                      readOnly 
                      className="accent-teal-700 h-4 w-4 rounded" 
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Slots setup */}
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Clock className="w-5 h-5 text-teal-600" />
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Hour Slots</h3>
            </div>

            {/* Time Slot input */}
            <form onSubmit={handleAddSlot} className="flex gap-2">
              <input
                type="text"
                value={slotInput}
                onChange={(e) => setSlotInput(e.target.value)}
                placeholder="e.g. 11:30 AM"
                className="flex-grow px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold transition hover:bg-teal-700"
              >
                Add
              </button>
            </form>

            {/* Active slots chips */}
            {selectedSlots.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {selectedSlots.map((slot) => (
                  <span 
                    key={slot}
                    className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 pl-2.5 pr-1.5 py-1 rounded-lg text-xs font-bold text-slate-600"
                  >
                    {slot}
                    <button 
                      type="button" 
                      onClick={() => handleRemoveSlot(slot)}
                      className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 italic">No hour slots defined. Patients won't be able to book.</p>
            )}

            <button
              onClick={handleSaveAvailability}
              className="w-full bg-teal-700 hover:bg-teal-800 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-md"
            >
              Save Schedule Settings
            </button>
          </div>

          {/* Consultation Fee Adjuster */}
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <DollarSign className="w-5 h-5 text-teal-600" />
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Consultation Fee</h3>
            </div>

            <form onSubmit={handleSaveFees} className="space-y-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Set Base Fee (₹ INR)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={feeInput}
                  onChange={(e) => setFeeInput(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-teal-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-teal-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
              >
                Adjust Consulting Fee
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}