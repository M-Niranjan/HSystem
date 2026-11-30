import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  setView, 
  fetchPatientAppointmentsThunk, 
  updateAppointmentStatusThunk, 
  triggerToast 
} from '../store/slices/medicareSlice';
import { Calendar, Clock, Landmark, Stethoscope, Activity, RefreshCw, XCircle, ShieldAlert } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function MyAppointments() {
  const dispatch = useDispatch();
  const { appointments } = useSelector(state => state.medicare);
  const { user: currentUser } = useSelector(state => state.auth);

  const [activeTab, setActiveTab] = useState('queue'); // 'queue' or 'analytics'
  const [activeMetric, setActiveMetric] = useState('sugar'); // 'sugar', 'bp', 'cholesterol'

  useEffect(() => {
    if (currentUser) {
      dispatch(fetchPatientAppointmentsThunk());
    }
  }, [dispatch, currentUser]);

  // Filter appointments for the currently logged in patient
  const userEmail = currentUser?.email || '';
  const myBookings = appointments.filter(app => app.patientEmail && app.patientEmail.toLowerCase() === userEmail.toLowerCase());

  // Split into Doctor vs Diagnostics
  const doctorBookings = myBookings.filter(app => app.type === 'Doctor');
  const diagnosticsBookings = myBookings.filter(app => app.type === 'Diagnostics');

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
      case 'Pending':
        return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
      case 'Completed':
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
      case 'Cancelled':
        return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
      default:
        return 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800';
    }
  };

  const getPaymentBadge = (status) => {
    return status === 'Paid' 
      ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/30'
      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800';
  };

  const handleCancel = (appId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      dispatch(updateAppointmentStatusThunk({ id: appId, status: 'Cancelled' }))
        .unwrap()
        .then(() => {
          dispatch(triggerToast('Appointment cancelled successfully.', 'warning'));
        })
        .catch((err) => {
          dispatch(triggerToast(err || 'Failed to cancel appointment', 'error'));
        });
    }
  };

  // Mock health indicators history
  const mockVitalsHistory = [
    { date: 'Jun 10', sugar: 95, systolic: 118, diastolic: 78, cholesterol: 180 },
    { date: 'Jun 25', sugar: 104, systolic: 122, diastolic: 80, cholesterol: 185 },
    { date: 'Jul 05', sugar: 112, systolic: 126, diastolic: 82, cholesterol: 195 },
    { date: 'Jul 15', sugar: 99, systolic: 120, diastolic: 79, cholesterol: 182 },
  ];

  const isDarkTheme = typeof document !== 'undefined' && (document.documentElement.classList.contains('dark') || document.body.classList.contains('dark') || document.body.classList.contains('black-theme'));
  const textColor = isDarkTheme ? 'rgba(255, 255, 255, 0.85)' : '#334155';
  const gridColor = isDarkTheme ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  const chartData = {
    labels: mockVitalsHistory.map(h => h.date),
    datasets: [
      {
        label: activeMetric === 'sugar' ? 'Blood Sugar (mg/dL)' : activeMetric === 'bp' ? 'Systolic BP (mmHg)' : 'Cholesterol (mg/dL)',
        data: mockVitalsHistory.map(h => activeMetric === 'sugar' ? h.sugar : activeMetric === 'bp' ? h.systolic : h.cholesterol),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointHoverRadius: 8,
      },
      ...(activeMetric === 'bp' ? [
        {
          label: 'Diastolic BP (mmHg)',
          data: mockVitalsHistory.map(h => h.diastolic),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#3b82f6',
          pointHoverRadius: 8,
        }
      ] : [])
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: textColor,
          font: { weight: 'bold', family: 'Inter' }
        }
      },
      tooltip: {
        backgroundColor: isDarkTheme ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        titleColor: isDarkTheme ? '#fff' : '#0f172a',
        bodyColor: isDarkTheme ? '#fff' : '#0f172a',
        borderColor: isDarkTheme ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12
      }
    },
    scales: {
      x: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { family: 'Inter' } }
      },
      y: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { family: 'Inter' } }
      }
    }
  };

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Authentication Required</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          You must be logged in through the Clerk Patient Portal to review active appointments.
        </p>
        <button
          onClick={() => dispatch(setView('patient-home'))}
          className="px-5 py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-bold shadow hover:bg-emerald-600 dark:hover:bg-emerald-600 transition cursor-pointer"
        >
          Return to Portal Home
        </button>
      </div>
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-64px)] bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 py-8 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left">
          <div>
            <span className="apple-eyebrow text-emerald-600 dark:text-emerald-400">Patient Area</span>
            <h2 className="text-3xl font-heading font-black tracking-tight text-slate-900 dark:text-white">My Appointments Queue</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Track schedules, check diagnostic reports, and manage active consultation bookings.
            </p>
          </div>
          
          {/* Dynamic Sync Notice */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300 shadow-sm">
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 animate-spin-slow" />
            <span>Real-time Live Sync Active</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-6 border-b border-slate-200 dark:border-slate-800 pb-1">
          <button
            onClick={() => setActiveTab('queue')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${activeTab === 'queue' ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-black' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
          >
            My Appointments & Lab Queue
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${activeTab === 'analytics' ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-black' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
          >
            Health Vitals Analytics
          </button>
        </div>

        {activeTab === 'queue' ? (
          myBookings.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-emerald-500/30 rounded-3xl bg-white dark:bg-slate-900/80 shadow-sm space-y-4 max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto font-bold">
                ⚕
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">No Appointments Scheduled Yet</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  You do not have any registered medical clinic appointments or lab procedures in the database.
                </p>
              </div>
              <button
                onClick={() => dispatch(setView('patient-home'))}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow cursor-pointer transition"
              >
                Consult a Specialist
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            
            {/* Left Column: Doctor Consultations */}
            <div className="space-y-4 text-left">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 mb-2">
                <Stethoscope className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white uppercase tracking-wider">Clinician Visits</h3>
                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold tabular-nums">
                  {doctorBookings.length}
                </span>
              </div>

              {doctorBookings.length > 0 ? (
                <div className="space-y-4">
                  {doctorBookings.map((app) => (
                    <div 
                      key={app._id || app.id}
                      className="bg-white dark:bg-slate-900/80 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-500/30 transition-colors space-y-4"
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-xs">{app.doctorName}</h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-0.5">Specialist Consultation</p>
                        </div>
                        
                        <div className="flex gap-1.5">
                          <span className={`px-2 py-0.5 rounded-lg border text-[9px] font-bold ${getStatusBadge(app.status)}`}>
                            {app.status}
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg border text-[9px] font-bold ${getPaymentBadge(app.paymentStatus)}`}>
                            {app.paymentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 pt-3.5 border-t border-slate-100 dark:border-slate-800 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-700 dark:text-slate-200 font-semibold">{app.date}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-700 dark:text-slate-200 font-semibold">{app.slot}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Landmark className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-700 dark:text-slate-200 font-semibold">₹{app.fees} ({app.paymentMethod})</span>
                        </div>
                      </div>

                      {app.notes && (
                        <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          <strong className="text-slate-800 dark:text-slate-200 block text-[9px] uppercase tracking-wider mb-0.5">Patient Intake Case Notes:</strong>
                          "{app.notes}"
                        </div>
                      )}

                      {['Pending', 'Confirmed'].includes(app.status) && (
                        <div className="pt-2 flex justify-end">
                          <button
                            onClick={() => handleCancel(app._id || app.id)}
                            className="flex items-center gap-1 text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:text-rose-700 dark:hover:text-rose-300 transition cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Cancel Appointment</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold bg-white dark:bg-slate-900/60 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">No doctor consultations scheduled.</p>
              )}
            </div>

            {/* Right Column: Diagnostics Screenings */}
            <div className="space-y-4 text-left">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 mb-2">
                <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white uppercase tracking-wider">Lab Screenings</h3>
                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold tabular-nums">
                  {diagnosticsBookings.length}
                </span>
              </div>

              {diagnosticsBookings.length > 0 ? (
                <div className="space-y-4">
                  {diagnosticsBookings.map((app) => (
                    <div 
                      key={app._id || app.id}
                      className="bg-white dark:bg-slate-900/80 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-500/30 transition-colors space-y-4"
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-xs">{app.serviceName}</h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-0.5">Lab Diagnostic Procedure</p>
                        </div>
                        
                        <div className="flex gap-1.5">
                          <span className={`px-2 py-0.5 rounded-lg border text-[9px] font-bold ${getStatusBadge(app.status)}`}>
                            {app.status}
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg border text-[9px] font-bold ${getPaymentBadge(app.paymentStatus)}`}>
                            {app.paymentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 pt-3.5 border-t border-slate-100 dark:border-slate-800 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-700 dark:text-slate-200 font-semibold">{app.date}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-700 dark:text-slate-200 font-semibold">{app.slot}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Landmark className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-700 dark:text-slate-200 font-semibold">₹{app.fees} ({app.paymentMethod})</span>
                        </div>
                      </div>

                      {app.status === 'Completed' && app.diagnosis && (
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/30 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                          <strong className="text-emerald-800 dark:text-emerald-300 block text-[9px] uppercase tracking-wider mb-0.5">Official Diagnostic Lab Report:</strong>
                          "{app.diagnosis}"
                        </div>
                      )}

                      {['Pending', 'Confirmed'].includes(app.status) && (
                        <div className="pt-2 flex justify-end">
                          <button
                            onClick={() => handleCancel(app._id || app.id)}
                            className="flex items-center gap-1 text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:text-rose-700 dark:hover:text-rose-300 transition cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Cancel Screening</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold bg-white dark:bg-slate-900/60 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">No diagnostic screenings scheduled.</p>
              )}
            </div>

          </div>
        )) : (
          /* Analytics View */
          <div className="space-y-6 text-left">
            {/* Key Vitals Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900/80 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between transition-colors">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Fast Blood Sugar</span>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">99 <span className="text-xs font-medium text-slate-500 dark:text-slate-400">mg/dL</span></h3>
                  <span className="inline-block mt-2 text-[9px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">Normal Range</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">🧪</div>
              </div>
              <div className="bg-white dark:bg-slate-900/80 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between transition-colors">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Blood Pressure</span>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">120/79 <span className="text-xs font-medium text-slate-500 dark:text-slate-400">mmHg</span></h3>
                  <span className="inline-block mt-2 text-[9px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">Optimal BP</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">❤️</div>
              </div>
              <div className="bg-white dark:bg-slate-900/80 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between transition-colors">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Total Cholesterol</span>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">182 <span className="text-xs font-medium text-slate-500 dark:text-slate-400">mg/dL</span></h3>
                  <span className="inline-block mt-2 text-[9px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">Desirable</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">🧬</div>
              </div>
            </div>

            {/* Vitals Trend Chart Panel */}
            <div className="bg-white dark:bg-slate-900/80 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 transition-colors">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">Vitals Chronological Trend Line</h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Plot and analyze clinical testing results over the last quarter.</p>
                </div>

                {/* Selector buttons */}
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveMetric('sugar')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${activeMetric === 'sugar' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                  >
                    Blood Sugar
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMetric('bp')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${activeMetric === 'bp' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                  >
                    Blood Pressure
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMetric('cholesterol')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${activeMetric === 'cholesterol' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                  >
                    Cholesterol
                  </button>
                </div>
              </div>

              {/* Render Line Chart */}
              <div className="h-80 w-full pt-4">
                <Line data={chartData} options={chartOptions} />
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
