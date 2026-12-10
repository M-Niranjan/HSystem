import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { 
  setView, 
  bookMedicareAppointmentThunk, 
  triggerToast 
} from '../store/slices/medicareSlice';
import { isDuplicateErrorMessage } from '../utils/duplicatePopup';
import { addNotification } from '../utils/notifications';
import StripeModal from '../components/StripeModal';
import ClerkModal from '../components/ClerkModal';
import { 
  Calendar, 
  Clock, 
  Star, 
  Landmark, 
  User, 
  Mail, 
  Phone, 
  ChevronLeft, 
  CalendarCheck2, 
  ShieldAlert,
  Stethoscope,
  MapPin,
  CheckCircle2,
  FileText
} from 'lucide-react';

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
      setPatientName(currentUser.fullName || currentUser.name || '');
      setPatientEmail(currentUser.email || '');
    } else {
      setPatientName('');
      setPatientEmail('');
    }
  }, [currentUser]);

  const activeDates = useMemo(() => {
    const daysArray = doctor?.availableDays || [];
    const dates = [];
    const today = new Date();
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
  }, [doctor?.availableDays]);

  // Set default day when doctor changes
  useEffect(() => {
    if (activeDates.length > 0) {
      setSelectedDay(activeDates[0].dateString);
    }
    setSelectedSlot('');
  }, [selectedDoctorId, activeDates]);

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
        addNotification({
          title: 'Appointment Confirmed',
          message: `Booked consultation with ${doctor?.name || 'your doctor'} for ${selectedDay} at ${selectedSlot}.`,
          type: 'success',
          channel: 'Appointments'
        });
        // Clear forms
        setSelectedSlot('');
        setNotes('');
        // Route to My Appointments
        dispatch(setView('my-appointments'));
      })
      .catch((err) => {
        if (!isDuplicateErrorMessage(err)) {
          dispatch(triggerToast(err || 'Failed to book appointment', 'error'));
        }
      });
  };

  const getDoctorPhoto = (doc) => {
    if (!doc) return '/doctor_male_default.jpg';
    const name = (doc.name || '').toLowerCase();
    
    // Support data URLs, blob URLs, or valid local assets
    if (doc.image && (doc.image.startsWith('data:image/') || doc.image.startsWith('blob:') || (!doc.image.includes('unsplash.com') && !doc.image.startsWith('http')))) {
      if (doc.image === '/doctor_default.jpg') {
        return doc.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
      }
      return doc.image;
    }

    if (name.includes('shalini') || name.includes('sharma')) return '/doctor_shalini_sharma.jpg';
    if (name.includes('rajesh') || name.includes('malhotra')) return '/doctor_rajesh_malhotra.jpg';
    if (name.includes('ananya') || name.includes('sen')) return '/doctor_ananya_sen.jpg';
    if (name.includes('amit') || name.includes('verma')) return '/doctor_amit_verma.jpg';
    if (name.includes('divya') || name.includes('patel')) return '/doctor_divya_patel.jpg';
    if (name.includes('sanjay') || name.includes('gupta')) return '/doctor_sanjay_gupta.jpg';

    if (doc.gender === 'Female') return '/doctor_female_default.jpg';
    if (doc.gender === 'Male') return '/doctor_male_default.jpg';

    const femaleHints = ['mrs', 'ms', 'miss', 'dr. shalini', 'dr. ananya', 'dr. divya', 'priya', 'pooja', 'sneha', 'neha', 'anita', 'sunita', 'kavita', 'deepa', 'swati', 'sarah', 'emily', 'jessica', 'maria', 'elizabeth', 'rachel', 'lisa', 'laura', 'anna'];
    return femaleHints.some(h => name.includes(h)) ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
  };

  if (!doctor) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500 font-bold">No doctor selected.</p>
        <button 
          onClick={() => dispatch(setView('doctors'))}
          className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-xl font-bold shadow cursor-pointer"
        >
          View All Doctors
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Back navigation button */}
      <div className="flex justify-between items-center">
        <button
          onClick={() => dispatch(setView('doctors'))}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:text-teal-600 dark:hover:text-teal-400 shadow-sm transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 text-teal-600" />
          <span>Back to Clinicians Grid</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Doctor Profile Bio & Reviews */}
        <div className="lg:col-span-7 space-y-6 text-left">
          
          {/* Main Card Overview */}
          <motion.div
            layoutId={`doc-card-${doctor._id || doctor.id}`}
            className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-lg flex flex-col sm:flex-row gap-6 items-center sm:items-start depth-layer-1"
          >
            <motion.img
              layoutId={`doc-avatar-${doctor._id || doctor.id}`}
              src={getDoctorPhoto(doctor)}
              alt={doctor.name}
              onError={(e) => {
                e.currentTarget.src = doctor?.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
              }}
              className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl object-cover ring-2 ring-teal-500/20 shadow-md bg-slate-100 shrink-0"
            />

            <div className="space-y-3 text-center sm:text-left flex-grow">
              <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                <motion.span
                  layoutId={`doc-spec-${doctor._id || doctor.id}`}
                  className="inline-block text-[10px] uppercase tracking-wider font-extrabold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/80 px-3 py-1 rounded-xl border border-teal-200 dark:border-teal-800"
                >
                  {doctor.specialty}
                </motion.span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold uppercase flex items-center gap-1">
                  Success Rate: <strong className="text-slate-900 dark:text-white font-black">{doctor.successRate}</strong>
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white tracking-tight">{doctor.name}</h2>
              
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold">
                <Star className="w-4 h-4 text-amber-500 fill-current" />
                <span className="text-slate-900 dark:text-white font-extrabold tabular-nums">{doctor.rating}</span>
                <span className="text-slate-500 dark:text-slate-400 font-semibold tabular-nums">({doctor.reviewsCount || doctor.reviews?.length || 0} verified reviews)</span>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="apple-eyebrow text-slate-400">Consulting Fee</p>
                  <p className="text-base font-black font-heading tabular-nums text-teal-600 dark:text-teal-400 mt-0.5">₹{doctor.fees}.00</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Clinic Location</p>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                    <span>Medicare Main Clinic, Wing B</span>
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Bio Section */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-md space-y-3">
            <h3 className="text-xs font-black text-teal-600 dark:text-teal-400 uppercase tracking-wider flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              <span>Physician Biography</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {doctor.bio}
            </p>
          </div>

          {/* Reviews List */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-md space-y-4">
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500 fill-current" />
              <span>Verified Patient Feedbacks</span>
            </h3>
            
            {doctor.reviews && doctor.reviews.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 space-y-4">
                {doctor.reviews.map((rev, idx) => (
                  <div key={idx} className="pt-4 first:pt-0 space-y-2 text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{rev.name}</span>
                      <span className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 font-extrabold bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
                        ★ {rev.rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium italic">"{rev.comment}"</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 font-bold py-2">No reviews recorded for this doctor profile yet.</p>
            )}
          </div>

        </div>

        {/* Right Column: Scheduling booking form widget (HIGH CONTRAST & Crisp UI) */}
        <div className="lg:col-span-5 w-full">
          <form onSubmit={handleBookingSubmit} className="bg-white dark:bg-slate-900 backdrop-blur-2xl p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 text-left">
            
            {/* Header Title inside Card */}
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="w-11 h-11 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-base tracking-tight">Schedule Appointment</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Reserve a consultation slot</p>
              </div>
            </div>

            {/* Step 1: Select Date */}
            <div className="space-y-3">
              <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                1. Select Available Date
              </label>
              
              {activeDates.length > 0 ? (
                <div className="grid grid-cols-3 gap-2.5">
                  {activeDates.map((dateObj) => {
                    const isSelected = selectedDay === dateObj.dateString;
                    return (
                      <button
                        key={dateObj.dateString}
                        type="button"
                        onClick={() => {
                          setSelectedDay(dateObj.dateString);
                          setSelectedSlot(''); // Reset slot on date change
                        }}
                        className={`p-3 rounded-2xl border text-center flex flex-col gap-1 transition cursor-pointer ${
                          isSelected 
                            ? 'border-teal-600 bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-600/20 font-black' 
                            : 'border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-teal-500 font-bold'
                        }`}
                      >
                        <span className={`text-[10px] uppercase tracking-wider ${isSelected ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'}`}>
                          {dateObj.dayName.slice(0,3)}
                        </span>
                        <span className="text-xs font-black">{dateObj.formattedDate}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-dashed border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 text-center text-xs text-rose-600 dark:text-rose-400 font-bold flex items-center gap-2 justify-center">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>No scheduled days active this week.</span>
                </div>
              )}
            </div>

            {/* Step 2: Timeslot */}
            <div className="space-y-3">
              <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                2. Choose Timeslot
              </label>

              {doctor.availableSlots && doctor.availableSlots.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {doctor.availableSlots.map((slot) => {
                    const isSelected = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                          isSelected 
                            ? 'border-teal-600 bg-teal-600 text-white shadow-md shadow-teal-600/20 font-black' 
                            : 'border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-teal-500'
                        }`}
                      >
                        <Clock className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                        <span>{slot}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  Please select a valid date first.
                </p>
              )}
            </div>

            {/* Step 3: Patient Form Details */}
            <div className="space-y-3.5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                3. Clinical Intake Details
              </label>

              <div className="space-y-3">
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Patient Full Name *"
                    className="w-full h-11 pl-10 pr-4 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition shadow-sm"
                  />
                </div>

                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="Patient Email Address *"
                    className="w-full h-11 pl-10 pr-4 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition shadow-sm"
                  />
                </div>

                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="Intake Contact Phone *"
                    className="w-full h-11 pl-10 pr-4 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition shadow-sm"
                  />
                </div>

                <textarea
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reason for visit / Medical symptoms (Optional)"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition resize-none shadow-sm"
                ></textarea>
              </div>
            </div>

            {/* Step 4: Settlement Method */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
                4. Select Settlement Method
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Cash')}
                  className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition cursor-pointer ${
                    paymentMethod === 'Cash' 
                      ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 font-bold border-2' 
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className={`text-[10px] font-extrabold uppercase ${paymentMethod === 'Cash' ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`}>Pay at Desk</span>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">Cash / Insurance</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('Stripe')}
                  className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition cursor-pointer ${
                    paymentMethod === 'Stripe' 
                      ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 font-bold border-2' 
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className={`text-[10px] font-extrabold uppercase ${paymentMethod === 'Stripe' ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`}>Stripe Pay</span>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">Online Sandbox</span>
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-teal-600/25 transition duration-200 cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{paymentMethod === 'Stripe' ? 'Proceed to Online Payment' : 'Confirm Appointment Booking'}</span>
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

