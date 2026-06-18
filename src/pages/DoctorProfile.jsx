import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  setView, 
  bookMedicareAppointmentThunk, 
  triggerToast 
} from '../store/slices/medicareSlice';
import StripeModal from '../components/StripeModal';
import ClerkModal from '../components/ClerkModal';
import { Calendar, Clock, Star, Landmark, User, Mail, Phone, ChevronLeft, CalendarCheck2, ShieldAlert } from 'lucide-react';

export default function DoctorProfile() {
  const dispatch = useDispatch();
  const { selectedDoctorId, doctors } = useSelector(state => state.medicare);
  const { user: currentUser } = useSelector(state => state.auth);

  // If no doctor selected, return home
  const doctor = doctors.find(d => (d._id === selectedDoctorId || d.id === selectedDoctorId));

  const [selectedDay, setSelectedDay] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash'); // Cash or Stripe

  // Modal control states
  const [isStripeOpen, setIsStripeOpen] = useState(false);
  const [isClerkOpen, setIsClerkOpen] = useState(false);

  // Autofill patient details when logged in
  useEffect(() => {
    if (currentUser) {
      setPatientName(currentUser.fullName);
      setPatientEmail(currentUser.email);
    } else {
      setPatientName('');
      setPatientEmail('');
    }
  }, [currentUser]);

  if (!doctor) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500 font-bold">No doctor selected.</p>
        <button 
          onClick={() => dispatch(setView('patient-home'))}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg"
        >
          Go Back Home
        </button>
      </div>
    );
  }

  // Generate real calendar dates for the doctor's available days
  const getDatesForDays = (daysArray) => {
    const dates = [];
    const today = new Date();
    
    // Check next 14 days
    for (let i = 0; i < 14; i++) {
      const date = new Date();
      date.setDate(today.getDate() + i);
      const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
      
      if (daysArray.includes(dayName)) {
        dates.push({
          dayName,
          dateString: date.toISOString().split('T')[0],
          formattedDate: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        });
      }
    }
    return dates;
  };

  const activeDates = getDatesForDays(doctor.availableDays || []);

  // Set default day when doctor changes
  useEffect(() => {
    if (activeDates.length > 0) {
      setSelectedDay(activeDates[0].dateString);
    }
    setSelectedSlot('');
  }, [selectedDoctorId, doctor.availableDays]);

  const handleBookingSubmit = (e) => {
    e.preventDefault();

    // 1. Restrict unauthorized bookings
    if (!currentUser) {
      dispatch(triggerToast('Authentication required. Please sign in to book.', 'error'));
      dispatch(setView('login'));
      return;
    }

    // Validation
    if (!selectedDay || !selectedSlot || !patientName || !patientPhone) {
      alert('Please fill out all booking parameters (date, slot, name, phone).');
      return;
    }

    if (paymentMethod === 'Stripe') {
      setIsStripeOpen(true);
    } else {
      // Direct Cash Booking
      finalizeBooking();
    }
  };

  const finalizeBooking = () => {
    const appData = {
      patientName,
      patientEmail,
      patientPhone,
      doctorId: doctor._id || doctor.id,
      doctorName: doctor.name,
      type: 'Doctor',
      date: selectedDay,
      slot: selectedSlot,
      fees: doctor.fees,
      paymentMethod,
      notes
    };

    dispatch(bookMedicareAppointmentThunk(appData))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Appointment successfully scheduled for ${selectedDay} at ${selectedSlot}!`, 'success'));
        // Clear forms
        setSelectedSlot('');
        setNotes('');
        // Route to My Appointments
        dispatch(setView('my-appointments'));
      })
      .catch((err) => {
        dispatch(triggerToast(err || 'Failed to book appointment', 'error'));
      });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Back button */}
      <button
        onClick={() => dispatch(setView('patient-home'))}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Clinicians Grid
      </button>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        
        {/* Left Column: Doctor Profile Bio & Reviews */}
        <div className="w-full lg:w-3/5 space-y-6 text-left">
          
          {/* Card Overview */}
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <img
              src={doctor.image}
              alt={doctor.name}
              className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl object-cover border border-slate-100 shadow-sm bg-slate-50"
            />

            <div className="space-y-3 text-center sm:text-left flex-grow">
              <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                  {doctor.specialty}
                </span>
                <span className="text-[10px] text-slate-400 font-extrabold uppercase flex items-center gap-1">
                  Success Rate: <strong className="text-slate-800">{doctor.successRate}</strong>
                </span>
              </div>

              <h2 className="text-2xl font-black text-slate-900">{doctor.name}</h2>
              
              <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-500 text-xs font-bold">
                <Star className="w-4 h-4 text-amber-500 fill-current" />
                <span className="text-slate-800">{doctor.rating}</span>
                <span>({doctor.reviewsCount || doctor.reviews?.length || 0} verified reviews)</span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-center sm:justify-start gap-6 text-xs text-slate-500">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Consulting Fee</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">₹{doctor.fees}.00</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Clinic Location</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">Medicare Main Clinic, Wing B</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bio Section */}
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Biography</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              {doctor.bio}
            </p>
          </div>

          {/* Reviews List */}
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Patient Feedbacks</h3>
            
            {doctor.reviews && doctor.reviews.length > 0 ? (
              <div className="divide-y divide-slate-100 space-y-4">
                {doctor.reviews.map((rev, idx) => (
                  <div key={idx} className="pt-4 first:pt-0 space-y-2 text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">{rev.name}</span>
                      <span className="flex items-center gap-1 text-[10px] text-amber-500 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                        ★ {rev.rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed font-medium">"{rev.comment}"</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 font-bold py-2">No reviews recorded for this doctor profile yet.</p>
            )}
          </div>

        </div>

        {/* Right Column: Scheduling booking form widget */}
        <div className="w-full lg:w-2/5">
          <form onSubmit={handleBookingSubmit} className="bg-white/75 backdrop-blur-md p-6 rounded-3xl border border-white/40 shadow-xl space-y-6 text-left">
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                <CalendarCheck2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">Schedule Appointment</h3>
                <p className="text-[10px] text-slate-400">Reserve a consultation slot</p>
              </div>
            </div>

            {/* Step 1: Date */}
            <div className="space-y-2.5">
              <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">
                1. Select Available Date
              </label>
              
              {activeDates.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {activeDates.map((dateObj) => (
                    <button
                      key={dateObj.dateString}
                      type="button"
                      onClick={() => {
                        setSelectedDay(dateObj.dateString);
                        setSelectedSlot(''); // Reset slot on date change
                      }}
                      className={`p-2.5 rounded-xl border text-center flex flex-col gap-0.5 transition ${selectedDay === dateObj.dateString ? 'border-emerald-600 bg-emerald-50/20 text-emerald-700' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}`}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-wider">{dateObj.dayName.slice(0,3)}</span>
                      <span className="text-xs font-black">{dateObj.formattedDate}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-rose-200 bg-rose-50/20 text-center text-xs text-rose-500 font-bold flex items-center gap-2 justify-center">
                  <ShieldAlert className="w-4 h-4" />
                  <span>No scheduled days active this week.</span>
                </div>
              )}
            </div>

            {/* Step 2: Time Slot */}
            <div className="space-y-2.5">
              <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">
                2. Choose Timeslot
              </label>

              {doctor.availableSlots && doctor.availableSlots.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {doctor.availableSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${selectedSlot === slot ? 'border-emerald-600 bg-emerald-50/20 text-emerald-700' : 'border-slate-200 hover:bg-slate-50 text-slate-500'}`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{slot}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 font-bold bg-slate-50 p-3 rounded-xl border">
                  Please select a valid date first.
                </p>
              )}
            </div>

            {/* Step 3: Patient Form Details */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">
                3. Clinical Intake Details
              </label>

              <div className="space-y-3">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Patient Full Name *"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>

                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="Patient Email Address *"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>

                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <Phone className="w-4 h-4" />
                  </span>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="Intake Contact Phone *"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>

                <textarea
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reason for visit / Medical symptoms (Optional)"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition resize-none"
                ></textarea>
              </div>
            </div>

            {/* Step 4: Billing Option */}
            <div className="space-y-2 pt-4 border-t border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">
                4. Select Settlement Method
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Cash')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${paymentMethod === 'Cash' ? 'border-emerald-600 bg-emerald-50/20' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                  <span className={`text-[10px] font-extrabold uppercase ${paymentMethod === 'Cash' ? 'text-emerald-700' : 'text-slate-400'}`}>Pay at Desk</span>
                  <span className="text-xs font-bold text-slate-700">Cash / Insurance</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('Stripe')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${paymentMethod === 'Stripe' ? 'border-emerald-600 bg-emerald-50/20' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                  <span className={`text-[10px] font-extrabold uppercase ${paymentMethod === 'Stripe' ? 'text-emerald-700' : 'text-slate-400'}`}>Stripe Pay</span>
                  <span className="text-xs font-bold text-slate-700">Online Sandbox</span>
                </button>
              </div>
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg transition duration-200 text-xs"
            >
              {paymentMethod === 'Stripe' ? 'Proceed to Online Payment' : 'Confirm Cash Booking'}
            </button>
          </form>
        </div>

      </div>

      {/* Stripe Modal Overlay */}
      <StripeModal
        isOpen={isStripeOpen}
        onClose={() => setIsStripeOpen(false)}
        amount={doctor.fees}
        onSuccess={finalizeBooking}
      />

      {/* Clerk Auth Trigger if needed */}
      <ClerkModal
        isOpen={isClerkOpen}
        onClose={() => setIsClerkOpen(false)}
      />

    </div>
  );
}
