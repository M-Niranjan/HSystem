import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUserThunk, loginWithGoogleThunk, loginWithFacebookThunk, loginWithAppleThunk, logout } from '../store/slices/authSlice';
import { 
  setView,
  fetchDoctorsThunk,
  fetchServicesThunk,
  fetchMedicareAdminStatsThunk,
  onboardDoctorThunk,
  pruneDoctorThunk,
  onboardServiceThunk,
  updateAppointmentStatusThunk,
  triggerToast 
} from '../store/slices/medicareSlice';
import { Shield, Users, Stethoscope, DollarSign, CalendarCheck, Plus, Trash2, ShieldAlert, ListFilter, KeyRound, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import './Login.css';

export default function AdminPanel() {
  const dispatch = useDispatch();
  const { user, role, isAuthenticated, loading, error } = useSelector(state => state.auth);
  const { doctors, services, adminStats } = useSelector(state => state.medicare);

  // Authentication form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Onboarding Doctor form states
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('Cardiology');
  const [docFees, setDocFees] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docBio, setDocBio] = useState('');
  const [docSuccessRate, setDocSuccessRate] = useState('95%');
  const [docDays, setDocDays] = useState(['Monday', 'Wednesday']);
  const [docSlotsInput, setDocSlotsInput] = useState('09:00 AM, 11:00 AM, 02:00 PM, 04:00 PM');
  const [docImage, setDocImage] = useState('');

  // Diagnostic setup form states
  const [diagName, setDiagName] = useState('');
  const [diagCategory, setDiagCategory] = useState('');
  const [diagFees, setDiagFees] = useState('');
  const [diagDesc, setDiagDesc] = useState('');
  const [diagChecklist, setDiagChecklist] = useState('Fast for 12 hours prior to test, Wear loose clothing');
  const [diagImage, setDiagImage] = useState('/blood_pressure_3d.png');

  // Master Queue Filters states
  const [filterCategory, setFilterCategory] = useState('All'); // All, Doctor, Diagnostics
  const [filterDoctor, setFilterDoctor] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Load baseline doctors & services on mount
  useEffect(() => {
    dispatch(fetchDoctorsThunk());
    dispatch(fetchServicesThunk());
  }, [dispatch]);

  // Load admin statistics if authenticated as admin
  useEffect(() => {
    if (isAuthenticated && role === 'admin') {
      dispatch(fetchMedicareAdminStatsThunk());
    }
  }, [dispatch, isAuthenticated, role]);

  const handleAdminLogin = (e) => {
    e.preventDefault();
    dispatch(loginUserThunk({ email, password }))
      .unwrap()
      .then((res) => {
        if (res.role !== 'admin') {
          dispatch(triggerToast('Security clearance level restricted. Admin access only.', 'error'));
          dispatch(logout());
        } else {
          dispatch(triggerToast('Super Admin Session Initiated', 'success'));
        }
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to authenticate admin credentials.', 'error'));
      });
  };

  const handleGoogleSignIn = () => {
    dispatch(loginWithGoogleThunk('admin'))
      .unwrap()
      .then((res) => {
        if (res.role !== 'admin') {
          dispatch(triggerToast('Security clearance level restricted. Admin access only.', 'error'));
          dispatch(logout());
        } else {
          dispatch(triggerToast('Super Admin Session Initiated', 'success'));
        }
      })
      .catch((err) => {
        if (err === 'cancelled') return;
        dispatch(triggerToast(err || 'Authentication failed', 'error'));
      });
  };

  const handleFacebookSignIn = () => {
    dispatch(loginWithFacebookThunk('admin'))
      .unwrap()
      .then((res) => {
        if (res.role !== 'admin') {
          dispatch(triggerToast('Security clearance level restricted. Admin access only.', 'error'));
          dispatch(logout());
        } else {
          dispatch(triggerToast('Super Admin Session Initiated', 'success'));
        }
      })
      .catch((err) => {
        if (err === 'cancelled') return;
        dispatch(triggerToast(err || 'Authentication failed', 'error'));
      });
  };

  const handleAppleSignIn = () => {
    dispatch(loginWithAppleThunk('admin'))
      .unwrap()
      .then((res) => {
        if (res.role !== 'admin') {
          dispatch(triggerToast('Security clearance level restricted. Admin access only.', 'error'));
          dispatch(logout());
        } else {
          dispatch(triggerToast('Super Admin Session Initiated', 'success'));
        }
      })
      .catch((err) => {
        if (err === 'cancelled') return;
        dispatch(triggerToast(err || 'Authentication failed', 'error'));
      });
  };


  const handleSignOut = () => {
    dispatch(logout());
    dispatch(triggerToast('Logged out of Admin Panel', 'info'));
  };

  if (!isAuthenticated || role !== 'admin') {
    // RENDER LOGIN SCREEN WITH FOGGY FOREST GLASSMORPHISM
    return (
      <div className="login-page-bg relative min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4">
        <div className="glass-perspective-container max-w-md w-full animate-blur-clear relative z-10">
          <form onSubmit={handleAdminLogin} className="crystal-card p-8 sm:p-10 text-left space-y-6">
            
            {/* Header matching mockup */}
            <div className="text-center space-y-3">
              <h2 className="text-3xl font-bold text-white tracking-tight">Admin Console</h2>
              <p className="text-[11px] text-white/70 leading-relaxed max-w-xs mx-auto">
                Access the administrator dashboard to onboard clinical staff, oversee hospital resource metrics, and manage hospital entities.
              </p>
            </div>


            <div className="space-y-5">
              {/* Admin Email input */}
              <div className="glass-input-wrapper">
                <label>Admin Email</label>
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
                <label>Security Code</label>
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

            <div className="flex justify-end text-xs py-1">
              <button 
                type="button"
                onClick={() => dispatch(setView('register-admin'))} 
                className="animated-highlight-link animate-pulse-link"
              >
                Create Account
              </button>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-300 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 backdrop-blur-md">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="haptic-glow-btn flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>LOGIN</span>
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

          </form>
        </div>
      </div>
    );
  }

  // GLOBAL STATS METRICS
  const appointments = adminStats?.appointments || [];
  const totalRegisteredPatients = adminStats?.totalRegisteredUsers || 0;
  const totalClinicians = doctors.length;
  const combinedEarnings = adminStats?.combinedEarnings || 0;
  const totalBookingsCount = appointments.length;

  // Onboard Doctor Handler
  const handleOnboardDoctor = (e) => {
    e.preventDefault();
    if (!docName || !docFees || !docEmail) {
      alert('Please fill out Name, Fees, and Email.');
      return;
    }

    const slotsArray = docSlotsInput
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const defaultImage = `https://images.unsplash.com/photo-${Math.random() > 0.5 ? '1559839734-2b71ea197ec2' : '1622253692010-333f2da6031d'}?auto=format&fit=crop&q=80&w=400`;

    const docData = {
      name: docName,
      specialty: docSpecialty,
      fees: Number(docFees),
      email: docEmail,
      bio: docBio || `Dr. ${docName.split(' ').pop()} is a dedicated ${docSpecialty} specialist with extensive training.`,
      successRate: docSuccessRate,
      availableDays: docDays,
      availableSlots: slotsArray,
      image: docImage || defaultImage
    };

    dispatch(onboardDoctorThunk(docData))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Successfully onboarded Dr. ${docName}!`, 'success'));
        dispatch(fetchMedicareAdminStatsThunk()); // Refresh admin metrics
        
        // Reset Form
        setDocName('');
        setDocFees('');
        setDocEmail('');
        setDocBio('');
        setDocSuccessRate('95%');
        setDocImage('');
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to onboard doctor profile', 'error'));
      });
  };

  const handleDocDayToggle = (day) => {
    setDocDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  // Add Lab Diagnostic Service Handler
  const handleAddDiagnostics = (e) => {
    e.preventDefault();
    if (!diagName || !diagCategory || !diagFees) {
      alert('Please fill out Name, Category, and Fees.');
      return;
    }

    const checklistArray = diagChecklist
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const defaultDiagImg = 'https://images.unsplash.com/photo-1579154204601-01588f351167?auto=format&fit=crop&q=80&w=400';

    const servData = {
      name: diagName,
      category: diagCategory,
      fees: Number(diagFees),
      description: diagDesc || `Diagnostic testing procedure for ${diagName}.`,
      checklist: checklistArray,
      image: diagImage || defaultDiagImg
    };

    dispatch(onboardServiceThunk(servData))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Added diagnostic procedure: ${diagName}`, 'success'));
        dispatch(fetchMedicareAdminStatsThunk()); // Refresh admin metrics

        // Reset Form
        setDiagName('');
        setDiagCategory('');
        setDiagFees('');
        setDiagDesc('');
        setDiagChecklist('Fast for 12 hours prior to test, Wear loose clothing');
        setDiagImage('/blood_pressure_3d.png');
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to onboard diagnostic service', 'error'));
      });
  };

  const handleDeleteDoctor = (docId) => {
    if (window.confirm('Are you sure you want to remove this doctor from the ecosystem?')) {
      dispatch(pruneDoctorThunk(docId))
        .unwrap()
        .then(() => {
          dispatch(triggerToast('Doctor successfully removed from system.', 'warning'));
          dispatch(fetchMedicareAdminStatsThunk()); // Refresh admin metrics
        })
        .catch((err) => {
          dispatch(triggerToast(err || 'Failed to delete doctor profile', 'error'));
        });
    }
  };

  // Filtering Master Queue
  const filteredAppointments = appointments.filter(app => {
    const matchesCategory = filterCategory === 'All' || app.type === filterCategory;
    const matchesDoctor = filterDoctor === 'All' || app.doctorId === filterDoctor || app.serviceId === filterDoctor;
    const matchesStatus = filterStatus === 'All' || app.status === filterStatus;
    return matchesCategory && matchesDoctor && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left border-b border-slate-200 pb-5">
        <div>
          <span className="text-[10px] uppercase font-black tracking-widest text-blue-600">Administrative Terminal</span>
          <h2 className="text-3xl font-extrabold text-slate-900">Global Overview Control</h2>
          <p className="text-xs text-slate-500">
            Audit clinic parameters, onboarding doctors, deploy diagnostic procedures, and review master scheduling queues.
          </p>
        </div>

        <button
          onClick={handleSignOut}
          className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition"
        >
          Prune Security Terminal
        </button>
      </div>

      {/* 1. MASTER MATRIX INDICATORS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-left">
        
        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Registered Patients</p>
            <p className="text-xl font-extrabold text-slate-800">{totalRegisteredPatients}</p>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Active Clinicians</p>
            <p className="text-xl font-extrabold text-slate-800">{totalClinicians}</p>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Combined Income</p>
            <p className="text-xl font-extrabold text-slate-800">${combinedEarnings}.00</p>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-teal-50 text-teal-700 rounded-xl">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Master Bookings</p>
            <p className="text-xl font-extrabold text-slate-800">{totalBookingsCount}</p>
          </div>
        </div>

      </div>

      {/* 2. ONBOARDING LAYOUT COLUMN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left">
        
        {/* Onboarding Engine Forms */}
        <div className="space-y-6">
          
          {/* Onboarding Doctor */}
          <form onSubmit={handleOnboardDoctor} className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Plus className="w-5 h-5 text-blue-600" />
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Onboard Doctor Profile</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Dr. John Watson"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Specialty Designation</label>
                <select
                  value={docSpecialty}
                  onChange={(e) => setDocSpecialty(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Cardiology">Cardiology</option>
                  <option value="Neurology">Neurology</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Orthopedic Surgery">Orthopedic Surgery</option>
                  <option value="Dermatology">Dermatology</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Consult Fee ($) *</label>
                <input
                  type="number"
                  required
                  value={docFees}
                  onChange={(e) => setDocFees(e.target.value)}
                  placeholder="150"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Doctor Email *</label>
                <input
                  type="email"
                  required
                  value={docEmail}
                  onChange={(e) => setDocEmail(e.target.value)}
                  placeholder="john.watson@medicare.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Biography</label>
              <textarea
                rows="2"
                value={docBio}
                onChange={(e) => setDocBio(e.target.value)}
                placeholder="Dr. Watson is specialized in general clinical practice..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-none"
              ></textarea>
            </div>

            {/* Availability Days checkbox grid */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Consulting Schedule Days</label>
              <div className="flex flex-wrap gap-1.5">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(d => {
                  const active = docDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDocDayToggle(d)}
                      className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition ${active ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-500'}`}
                    >
                      {d.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Time Slots (Comma separated)</label>
                <input
                  type="text"
                  value={docSlotsInput}
                  onChange={(e) => setDocSlotsInput(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Profile Photo URL (Optional)</label>
                <input
                  type="url"
                  value={docImage}
                  onChange={(e) => setDocImage(e.target.value)}
                  placeholder="https://unsplash.com/..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs shadow-md transition"
            >
              Confirm Doctor Onboarding
            </button>
          </form>

          {/* Diagnostics Setup form */}
          <form onSubmit={handleAddDiagnostics} className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Plus className="w-5 h-5 text-blue-600" />
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Setup Diagnostic Service</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Procedure Name *</label>
                <input
                  type="text"
                  required
                  value={diagName}
                  onChange={(e) => setDiagName(e.target.value)}
                  placeholder="CT Abdomen Scan"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category Wing *</label>
                <input
                  type="text"
                  required
                  value={diagCategory}
                  onChange={(e) => setDiagCategory(e.target.value)}
                  placeholder="Radiology"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Testing Fees ($) *</label>
                <input
                  type="number"
                  required
                  value={diagFees}
                  onChange={(e) => setDiagFees(e.target.value)}
                  placeholder="220"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Asset Image / 3D Illustration *</label>
                <select
                  value={diagImage}
                  onChange={(e) => setDiagImage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                >
                  <option value="/blood_pressure_3d.png">Blood Pressure Monitor (3D)</option>
                  <option value="/weight_scale_3d.png">Weighing Scale / BMI (3D)</option>
                  <option value="/blood_sugar_3d.png">Glucometer / Blood Sugar (3D)</option>
                  <option value="/thermometer_3d.png">Clinical Thermometer (3D)</option>
                  <option value="/pulse_rate_3d.png">Heart & Pulse Wave (3D)</option>
                  <option value="/blood_vials_3d.png">Blood Count CBC Vials (3D)</option>
                  <option value="/cholesterol_3d.png">Artery Cholesterol Lipids (3D)</option>
                  <option value="/urine_test_3d.png">Urine specimen cup (3D)</option>
                  <option value="/ecg_chart_3d.png">ECG Vital monitor (3D)</option>
                  <option value="/xray_film_3d.png">Chest X-Ray film viewer (3D)</option>
                  <option value="/thyroid_3d.png">Human Thyroid anatomical model (3D)</option>
                  <option value="/eye_chart_3d.png">Snellen Eye Exam chart (3D)</option>
                  <option value="/dna_3d.png">Genetics / DNA Helix (DNA 3D)</option>
                  <option value="/heart_3d.png">Human Heart Model (Heart 3D)</option>
                  <option value="/lungs_3d.png">Respiration / Lungs Model (Lungs 3D)</option>
                  <option value="/brain_3d.png">Neurology / Brain Model (Brain 3D)</option>
                  <option value="https://images.unsplash.com/photo-1579154204601-01588f351167?auto=format&fit=crop&q=80&w=400">Default Medical Photo</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Detailed Description</label>
              <textarea
                rows="2"
                value={diagDesc}
                onChange={(e) => setDiagDesc(e.target.value)}
                placeholder="High resolution abdominal scanning to identify abdominal lesions..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-none"
              ></textarea>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Prep Instructions (Comma separated)</label>
              <input
                type="text"
                value={diagChecklist}
                onChange={(e) => setDiagChecklist(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-blue-600 text-white font-bold py-3 rounded-xl text-xs shadow-md transition"
            >
              Register Diagnostic Procedure
            </button>
          </form>

        </div>

        {/* Right side: Provider Index List Table */}
        <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-2">
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Provider Index Directory</h3>
              <span className="text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded font-extrabold uppercase">Staff</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase text-[9px] font-black tracking-wider">
                    <th className="py-2 pb-3">Clinician</th>
                    <th className="py-2 pb-3">Specialty</th>
                    <th className="py-2 pb-3 text-right">Fee Rate</th>
                    <th className="py-2 pb-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {doctors.map(doc => (
                    <tr key={doc._id || doc.id} className="hover:bg-slate-50/50 transition duration-150">
                      <td className="py-3 flex items-center gap-2">
                        <img src={doc.image} alt={doc.name} className="w-8 h-8 rounded-lg object-cover bg-slate-100" />
                        <div>
                          <p className="font-extrabold text-slate-800">{doc.name}</p>
                          <p className="text-[10px] text-slate-400">{doc.email}</p>
                        </div>
                      </td>
                      <td className="py-3 font-semibold text-slate-600">{doc.specialty}</td>
                      <td className="py-3 text-right font-bold text-slate-800">${doc.fees}</td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => handleDeleteDoctor(doc._id || doc.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition border border-transparent hover:border-rose-100"
                          title="Prune provider"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="border-t border-slate-100 pt-4 mt-6 text-[10px] text-slate-400">
            * Note: Deleting a practitioner immediately cancels their pending and active calendar bookings in the synchronized database.
          </div>
        </div>

      </div>

      {/* 3. MASTER APPOINTMENT QUEUE WITH FILTERS */}
      <section className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-6 text-left">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <ListFilter className="w-4 h-4 text-blue-600" />
              Master Ecosystem Appointments Queue
            </h3>
            <p className="text-[11px] text-slate-400">Platform-wide diagnostic and clinical bookings visibility matrix.</p>
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap gap-2">
            
            {/* Category Filter */}
            <select
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setFilterDoctor('All'); // Reset specific provider filter
              }}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600"
            >
              <option value="All">All Categories</option>
              <option value="Doctor">Doctor consultations</option>
              <option value="Diagnostics">Lab Diagnostics</option>
            </select>

            {/* Provider Filter */}
            <select
              value={filterDoctor}
              onChange={(e) => setFilterDoctor(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 max-w-[150px]"
            >
              <option value="All">All Providers</option>
              {filterCategory !== 'Diagnostics' && doctors.map(d => (
                <option key={d._id || d.id} value={d._id || d.id}>{d.name}</option>
              ))}
              {filterCategory !== 'Doctor' && services.map(s => (
                <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600"
            >
              <option value="All">All Booking States</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

          </div>
        </div>

        {/* Master Queue List Grid */}
        {filteredAppointments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase text-[9px] font-black tracking-wider">
                  <th className="py-2.5">Category</th>
                  <th className="py-2.5">Patient Details</th>
                  <th className="py-2.5">Target Provider/Procedure</th>
                  <th className="py-2.5">Timeline Details</th>
                  <th className="py-2.5 text-right">Fee Rate</th>
                  <th className="py-2.5 text-center">Settlement</th>
                  <th className="py-2.5 text-center">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredAppointments.map(app => (
                  <tr key={app._id || app.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${app.type === 'Doctor' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-blue-50 text-blue-700 border-blue-100'}`}>
                        {app.type}
                      </span>
                    </td>
                    <td className="py-3">
                      <p className="font-extrabold text-slate-800">{app.patientName}</p>
                      <p className="text-[10px] text-slate-400 truncate max-w-[140px]">{app.patientEmail}</p>
                    </td>
                    <td className="py-3">
                      <p className="font-semibold text-slate-700">{app.type === 'Doctor' ? app.doctorName : app.serviceName}</p>
                      <p className="text-[10px] text-slate-400">{app.type === 'Doctor' ? 'Clinical Visit' : 'Diagnostic Lab'}</p>
                    </td>
                    <td className="py-3">
                      <p className="font-semibold text-slate-700">{app.date}</p>
                      <p className="text-[10px] text-slate-400">{app.slot}</p>
                    </td>
                    <td className="py-3 text-right font-bold text-slate-800">${app.fees}</td>
                    <td className="py-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${app.paymentStatus === 'Paid' ? 'bg-teal-50 text-teal-700 border-teal-100' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                        {app.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase border ${
                        app.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        app.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        app.status === 'Completed' ? 'bg-slate-100 text-slate-600 border-slate-200' :
                        'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {app.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 border border-dashed border-blue-500/25 rounded-2xl bg-white/70 backdrop-blur-md text-slate-400 space-y-1.5">
            <p className="font-bold text-sm">No bookings match active filters</p>
            <p className="text-xs font-semibold text-slate-400">Try adjusting your filters dropdown row above.</p>
          </div>
        )}
      </section>

    </div>
  );
}
