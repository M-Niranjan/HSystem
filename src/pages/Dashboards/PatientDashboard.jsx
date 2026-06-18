import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchPatientDashboardThunk, 
  bookAppointmentThunk, 
  cancelAppointmentThunk,
  fetchStaffThunk,
  clearBookingState,
  clearDataError 
} from '../../store/slices/dataSlice';
import MetricCard from '../../components/MetricCard';
import StripeModal from '../../components/StripeModal';
import { CalendarRange, FileText, FlaskConical, DollarSign, CalendarCheck, Clock, User, HeartPulse, ShieldAlert, BadgeInfo } from 'lucide-react';

export default function PatientDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { patientDashboard, staff, bookingSuccess, loading, error } = useSelector(state => state.data);
  const { user } = useSelector(state => state.auth);

  // Modal control states
  const [isStripeOpen, setIsStripeOpen] = useState(false);

  // Booking Form State
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('09:00 AM');
  const [type, setType] = useState('Doctor');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  useEffect(() => {
    dispatch(fetchPatientDashboardThunk());
    dispatch(fetchStaffThunk());
    dispatch(clearBookingState());
    dispatch(clearDataError());
  }, [dispatch]);

  // Handle auto preset values
  const doctorsList = staff.filter(s => s.role === 'doctor');
  useEffect(() => {
    if (doctorsList.length > 0 && !doctorId) {
      setDoctorId(doctorsList[0]._id || doctorsList[0].id);
    }
  }, [doctorsList, doctorId]);

  const handleBooking = (e) => {
    e.preventDefault();
    if (!doctorId || !date || !slot) {
      alert('Please select a doctor, date, and timeslot.');
      return;
    }

    if (paymentMethod === 'Stripe') {
      setIsStripeOpen(true);
    } else {
      finalizeBooking();
    }
  };

  const finalizeBooking = () => {
    const selectedDoc = doctorsList.find(d => (d._id || d.id) === doctorId);
    const docName = selectedDoc ? selectedDoc.fullName : 'Dr. Sarah Jenkins';

    dispatch(bookAppointmentThunk({
      doctorId,
      doctorName: docName,
      date,
      slot,
      type,
      fees: type === 'Doctor' ? 150 : 95,
      paymentMethod,
      notes
    })).unwrap().then(() => {
      setIsStripeOpen(false);
      // Reset
      setDate('');
      setNotes('');
      alert('Appointment booked successfully!');
    });
  };

  const handleCancel = (appId) => {
    if (window.confirm('Are you sure you want to cancel this appointment?')) {
      dispatch(cancelAppointmentThunk(appId));
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Confirmed': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Pending': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Completed': return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'Cancelled': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-slate-50 text-slate-400';
    }
  };

  const renderDashboard = () => (
    <div className="space-y-8 text-left">
      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <MetricCard
          title="Scheduled Appointments"
          value={patientDashboard?.appointments?.length || 0}
          icon={CalendarRange}
          color="bg-indigo-50 text-indigo-600 border-indigo-100"
        />
        <MetricCard
          title="Medical Prescriptions"
          value={patientDashboard?.prescriptions?.length || 0}
          icon={FileText}
          color="bg-emerald-50 text-emerald-600 border-emerald-100"
        />
        <MetricCard
          title="Diagnostic Reports"
          value={patientDashboard?.labReports?.filter(l => l.status === 'Completed').length || 0}
          icon={FlaskConical}
          color="bg-teal-50 text-teal-600 border-teal-100"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left 2 Cols: Bookings Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">My Appointments Queue</h3>
            <span className="text-[9px] bg-slate-100 px-2 py-0.5 rounded font-extrabold text-slate-400">Database Records</span>
          </div>

          {patientDashboard?.appointments && patientDashboard.appointments.length > 0 ? (
            <div className="space-y-4">
              {patientDashboard.appointments.map(app => (
                <div key={app._id || app.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                  <div className="space-y-3 text-left">
                    <div className="space-y-1">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400">Clinic Practitioner</span>
                      <h4 className="font-extrabold text-slate-800 text-sm">{app.doctorName}</h4>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <CalendarRange className="w-4 h-4 text-emerald-600" />
                        <span>{app.date}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-emerald-600" />
                        <span>{app.slot}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span>Method: <strong className="text-slate-800 font-bold">{app.paymentMethod}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span>Rate: <strong className="text-slate-800 font-bold">₹{app.fees}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col justify-end items-end gap-2 shrink-0 self-end sm:self-center">
                    <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${getStatusBadge(app.status)}`}>
                      {app.status}
                    </span>
                    
                    {['Pending', 'Confirmed'].includes(app.status) && (
                      <button
                        onClick={() => handleCancel(app._id || app.id)}
                        className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 rounded-xl text-xs font-bold transition"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl bg-white text-slate-400">
              <p className="font-bold text-sm">No scheduled clinic appointments</p>
              <p className="text-xs">Book an appointment using the form on the right.</p>
            </div>
          )}
        </div>

        {/* Right 1 Col: Booking widget */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <CalendarCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">Booking Form</h3>
              <p className="text-[10px] text-slate-400 uppercase font-black">Reserve consultation timing</p>
            </div>
          </div>

          <form onSubmit={handleBooking} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Clinician *</label>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                {doctorsList.map(d => (
                  <option key={d._id || d.id} value={d._id || d.id}>{d.fullName}</option>
                ))}
                {doctorsList.length === 0 && (
                  <option value="usr_doc1">Dr. Sarah Jenkins (Cardiology)</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Reservation Date *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Timeslot *</label>
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="09:00 AM">09:00 AM</option>
                <option value="10:30 AM">10:30 AM</option>
                <option value="02:00 PM">02:00 PM</option>
                <option value="03:30 PM">03:30 PM</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Doctor">Clinical Consult</option>
                  <option value="Diagnostics">Diagnostics</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Settlement</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="Cash">Cash at desk</option>
                  <option value="Stripe">Stripe pay</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Symptoms Description</label>
              <textarea
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Brief reason for clinical visit..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-none"
              ></textarea>
            </div>

            {error && <p className="text-xs text-rose-500 font-semibold">{error}</p>}

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-bold py-3 text-xs rounded-xl transition shadow-md"
            >
              Confirm Booking Schedule
            </button>
          </form>
        </div>

      </div>

      {/* Stripe payment modal */}
      <StripeModal
        isOpen={isStripeOpen}
        onClose={() => setIsStripeOpen(false)}
        amount={type === 'Doctor' ? 150 : 95}
        onSuccess={finalizeBooking}
      />
    </div>
  );

  const renderPrescriptions = () => (
    <div className="space-y-6 text-left">
      <div>
        <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Clinical Prescriptions</h3>
        <p className="text-xs text-slate-400 mt-1">Prescriptions issued by diagnostic doctors during consultations.</p>
      </div>

      {patientDashboard?.prescriptions && patientDashboard.prescriptions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {patientDashboard.prescriptions.map(pres => (
            <div key={pres._id || pres.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[9px] uppercase font-black tracking-widest text-emerald-600">Rx Receipt</span>
                  <h4 className="font-extrabold text-slate-800 text-sm mt-0.5">Diagnosed by: {pres.doctorName}</h4>
                </div>
                <span className="text-xs font-semibold text-slate-500">{pres.date}</span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <p>Diagnosis: <strong className="text-slate-800 font-semibold">{pres.diagnosis}</strong></p>
                {pres.notes && <p className="italic text-slate-400">Advice: {pres.notes}</p>}
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Medications List:</p>
                <div className="space-y-1.5">
                  {pres.medicines.map((med, idx) => (
                    <div key={idx} className="flex justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                      <span className="font-bold text-slate-800">{med.name} ({med.dosage})</span>
                      <span className="text-slate-500">{med.frequency} • {med.duration}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl bg-white text-slate-400">
          No medical prescriptions logged in your database history.
        </div>
      )}
    </div>
  );

  const renderLabReports = () => (
    <div className="space-y-6 text-left">
      <div>
        <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Laboratory Reports Registry</h3>
        <p className="text-xs text-slate-400 mt-1">Status of diagnostics procedures and lab reports.</p>
      </div>

      {patientDashboard?.labReports && patientDashboard.labReports.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs divide-y divide-slate-100">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 uppercase text-[9px] font-black tracking-wider bg-slate-50/50">
                <th className="py-3 px-4">Test Name</th>
                <th className="py-3 px-4">Assigned Doctor</th>
                <th className="py-3 px-4">Test Date</th>
                <th className="py-3 px-4">Results Details</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {patientDashboard.labReports.map(lab => (
                <tr key={lab._id || lab.id} className="hover:bg-slate-50/50 transition">
                  <td className="py-3.5 px-4 font-bold text-slate-800">{lab.testName}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-600">{lab.doctorName || 'General Staff'}</td>
                  <td className="py-3.5 px-4 text-slate-500">{lab.date}</td>
                  <td className="py-3.5 px-4 text-slate-600 font-medium italic">{lab.results || 'Awaiting lab findings...'}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${
                      lab.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}>
                      {lab.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl bg-white text-slate-400">
          No diagnostic testing records mapped in the system database.
        </div>
      )}
    </div>
  );

  switch (activeTab) {
    case 'dashboard': return renderDashboard();
    case 'prescriptions': return renderPrescriptions();
    case 'lab': return renderLabReports();
    default: return renderDashboard();
  }
}

// Dummy imports mapping for FolderHeart structure
import { FolderHeart } from 'lucide-react';
