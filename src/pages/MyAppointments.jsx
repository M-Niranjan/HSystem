import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  setView, 
  fetchPatientAppointmentsThunk, 
  updateAppointmentStatusThunk, 
  triggerToast 
} from '../store/slices/medicareSlice';
import { Calendar, Clock, Landmark, Stethoscope, Activity, RefreshCw, XCircle, ShieldAlert } from 'lucide-react';

export default function MyAppointments() {
  const dispatch = useDispatch();
  const { appointments } = useSelector(state => state.medicare);
  const { user: currentUser } = useSelector(state => state.auth);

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
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Pending':
        return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Completed':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'Cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-100';
      default:
        return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  const getPaymentBadge = (status) => {
    return status === 'Paid' 
      ? 'bg-teal-50 text-teal-700 border-teal-100'
      : 'bg-slate-50 text-slate-500 border-slate-100';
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

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="font-extrabold text-slate-800 text-sm">Authentication Required</h3>
        <p className="text-xs text-slate-400">
          You must be logged in through the Clerk Patient Portal to review active appointments.
        </p>
        <button
          onClick={() => dispatch(setView('patient-home'))}
          className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold shadow"
        >
          Return to Portal Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left">
        <div>
          <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600">Patient Area</span>
          <h2 className="text-3xl font-extrabold text-slate-900">My Appointments Queue</h2>
          <p className="text-xs text-slate-500 mt-1">
            Track schedules, check diagnostic reports, and manage active consultation bookings.
          </p>
        </div>
        
        {/* Dynamic Sync Notice */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
          <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin-slow" />
          <span>Real-time Live Sync Active</span>
        </div>
      </div>

      {myBookings.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-emerald-500/25 rounded-3xl bg-white/70 backdrop-blur-md space-y-4 max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto font-bold">
            ⚕
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-slate-800 text-sm">No Appointments Scheduled Yet</h3>
            <p className="text-xs text-slate-400">
              You do not have any registered medical clinic appointments or lab procedures in the database.
            </p>
          </div>
          <button
            onClick={() => dispatch(setView('patient-home'))}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow"
          >
            Consult a Specialist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* Left Column: Doctor Consultations */}
          <div className="space-y-4 text-left">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-2">
              <Stethoscope className="w-5 h-5 text-emerald-600" />
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Clinician Visits</h3>
              <span className="text-[10px] bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                {doctorBookings.length}
              </span>
            </div>

            {doctorBookings.length > 0 ? (
              <div className="space-y-4">
                {doctorBookings.map((app) => (
                  <div 
                    key={app._id || app.id}
                    className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm hover:border-emerald-500/30 transition space-y-4"
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-extrabold text-slate-800 text-xs">{app.doctorName}</h4>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Specialist Consultation</p>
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

                    <div className="grid grid-cols-3 gap-2.5 pt-3.5 border-t border-slate-100 text-[10px] font-medium text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-700 font-semibold">{app.date}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-700 font-semibold">{app.slot}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Landmark className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-700 font-semibold">₹{app.fees} ({app.paymentMethod})</span>
                      </div>
                    </div>

                    {app.notes && (
                      <div className="bg-white/50 p-3 rounded-xl border border-white/20 text-[11px] text-slate-500 leading-relaxed">
                        <strong className="text-slate-700 block text-[9px] uppercase tracking-wider mb-0.5">Patient Intake Case Notes:</strong>
                        "{app.notes}"
                      </div>
                    )}

                    {['Pending', 'Confirmed'].includes(app.status) && (
                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => handleCancel(app._id || app.id)}
                          className="flex items-center gap-1 text-[10px] text-rose-600 font-bold hover:text-rose-800 transition"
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
              <p className="text-xs text-slate-400 font-bold bg-white/70 backdrop-blur-md p-6 rounded-2xl border border-white/40 text-center">No doctor consultations scheduled.</p>
            )}
          </div>

          {/* Right Column: Diagnostics Screenings */}
          <div className="space-y-4 text-left">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              <h3 className="font-black text-sm text-slate-800 uppercase tracking-wider">Lab Screenings</h3>
              <span className="text-[10px] bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                {diagnosticsBookings.length}
              </span>
            </div>

            {diagnosticsBookings.length > 0 ? (
              <div className="space-y-4">
                {diagnosticsBookings.map((app) => (
                  <div 
                    key={app._id || app.id}
                    className="bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-white/40 shadow-sm hover:border-emerald-500/30 transition space-y-4"
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-extrabold text-slate-800 text-xs">{app.serviceName}</h4>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Lab Diagnostic Procedure</p>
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

                    <div className="grid grid-cols-3 gap-2.5 pt-3.5 border-t border-slate-100 text-[10px] font-medium text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-700 font-semibold">{app.date}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-700 font-semibold">{app.slot}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Landmark className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-700 font-semibold">₹{app.fees} ({app.paymentMethod})</span>
                      </div>
                    </div>

                    {app.status === 'Completed' && app.diagnosis && (
                      <div className="bg-emerald-50/30 p-3.5 rounded-xl border border-emerald-100/50 text-[11px] text-slate-600 leading-relaxed">
                        <strong className="text-emerald-800 block text-[9px] uppercase tracking-wider mb-0.5">Official Diagnostic lab Report:</strong>
                        "{app.diagnosis}"
                      </div>
                    )}

                    {['Pending', 'Confirmed'].includes(app.status) && (
                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => handleCancel(app._id || app.id)}
                          className="flex items-center gap-1 text-[10px] text-rose-600 font-bold hover:text-rose-800 transition"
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
              <p className="text-xs text-slate-400 font-bold bg-white/70 backdrop-blur-md p-6 rounded-2xl border border-white/40 text-center">No diagnostic screenings scheduled.</p>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
