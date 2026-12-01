import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  setView,
  bookMedicareAppointmentThunk, 
  triggerToast 
} from '../store/slices/medicareSlice';
import { isDuplicateErrorMessage } from '../utils/duplicatePopup';
import StripeModal from '../components/StripeModal';
import ClerkModal from '../components/ClerkModal';
import { ShieldCheck, Search, Activity, ClipboardList, Info, Calendar, Clock, User, Mail, Phone, DollarSign } from 'lucide-react';

export default function DiagnosticsPage() {
  const dispatch = useDispatch();
  const { services, selectedServiceId } = useSelector(state => state.medicare);
  const { user: currentUser } = useSelector(state => state.auth);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeBookingService, setActiveBookingService] = useState(null); // Service currently being booked

  // Booking Form State
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState('');
  const [patName, setPatName] = useState('');
  const [patEmail, setPatEmail] = useState('');
  const [patPhone, setPatPhone] = useState('');
  const [payMethod, setPayMethod] = useState('Cash'); // Cash or Stripe

  // Modal toggle states
  const [isStripeOpen, setIsStripeOpen] = useState(false);
  const [isClerkOpen, setIsClerkOpen] = useState(false);

  // Autofill patient details when logged in
  useEffect(() => {
    if (currentUser) {
      setPatName(currentUser.fullName);
      setPatEmail(currentUser.email);
    } else {
      setPatName('');
      setPatEmail('');
    }
  }, [currentUser]);

  // Handle direct scroll / route selection from landing page
  useEffect(() => {
    if (selectedServiceId && services.length > 0) {
      const targetService = services.find(s => (s._id === selectedServiceId || s.id === selectedServiceId));
      if (targetService) {
        setActiveBookingService(targetService);
      }
    }
  }, [selectedServiceId, services]);

  const filteredServices = services.filter(serv => 
    serv.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    serv.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleBookTrigger = (service) => {
    if (!currentUser) {
      dispatch(triggerToast('Authentication required. Please sign in to book diagnostic testing.', 'error'));
      dispatch(setView('login'));
      return;
    }
    setActiveBookingService(service);
    // Set default date as tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setBookingDate(tomorrow.toISOString().split('T')[0]);
    setBookingSlot('09:00 AM');
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();

    if (!bookingDate || !bookingSlot || !patName || !patPhone) {
      alert('Please fill in all scheduling fields.');
      return;
    }

    if (payMethod === 'Stripe') {
      setIsStripeOpen(true);
    } else {
      finalizeDiagBooking();
    }
  };

  const finalizeDiagBooking = () => {
    const appData = {
      patientName: patName,
      patientEmail: patEmail,
      patientPhone: patPhone,
      serviceId: activeBookingService._id || activeBookingService.id,
      serviceName: activeBookingService.name,
      type: 'Diagnostics',
      date: bookingDate,
      slot: bookingSlot,
      fees: activeBookingService.fees,
      paymentMethod: payMethod,
      notes: `Diagnostics Category: ${activeBookingService.category}`
    };

    dispatch(bookMedicareAppointmentThunk(appData))
      .unwrap()
      .then(() => {
        dispatch(triggerToast(`Diagnostic service scheduled for ${bookingDate} at ${bookingSlot}!`, 'success'));
        setActiveBookingService(null);
        setBookingSlot('');
      })
      .catch((err) => {
        if (!isDuplicateErrorMessage(err)) {
          dispatch(triggerToast(err || 'Failed to book screening', 'error'));
        }
      });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Page Header */}
      <div className="text-left space-y-2">
        <span className="apple-eyebrow text-emerald-600 dark:text-emerald-400">Diagnostics Wing</span>
        <h2 className="text-3xl font-extrabold font-heading tracking-tight text-slate-900 dark:text-white">Lab Testing &amp; Screenings</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
          Browse specialized procedures, inspect patient prep checklists, and reserve slot timings. Diagnostics results are securely dispatched to patient dashboard views.
        </p>
      </div>

      {/* Filter and search bar */}
      <div className="flex items-center bg-white/70 dark:bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm max-w-md">
        <span className="text-slate-400 mr-2">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter procedures (e.g. blood panel, MRI)..."
          className="w-full bg-slate-50 dark:bg-slate-800/80 px-3 py-2 rounded-xl text-xs text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:bg-slate-100 dark:focus:bg-slate-800 transition"
        />
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        
        {/* Left Grid: Services index */}
        <div className={`w-full ${activeBookingService ? 'lg:w-2/3' : 'w-full'} grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-300`}>
          {filteredServices.map(serv => (
            <div 
              key={serv._id || serv.id}
              className={`group bg-white/70 dark:bg-slate-900/90 backdrop-blur-md rounded-3xl border overflow-hidden shadow-sm flex flex-col justify-between transition-all duration-300 ${activeBookingService?.id === serv.id || activeBookingService?._id === serv._id ? 'border-emerald-500 ring-1 ring-emerald-500 shadow-emerald-500/10' : 'border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/40 hover:shadow-md'}`}
            >
              <div>
                <div className="h-56 relative bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                  <img 
                    src={serv.image} 
                    alt={serv.name} 
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
                  />
                  <span className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-slate-700/60 text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5 z-20">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    {serv.category}
                  </span>
                </div>

                <div className="p-6 text-left space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-sm leading-snug">{serv.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">{serv.description}</p>
                  </div>

                  {/* Checklist */}
                  <div className="bg-white/45 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-bold text-[10px] uppercase tracking-wider">
                      <ClipboardList className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Prep Checklist Instructions</span>
                    </div>
                    <ul className="list-disc list-inside text-[11px] text-slate-600 dark:text-slate-400 space-y-1 pl-1">
                      {serv.checklist && serv.checklist.map((item, idx) => (
                        <li key={idx} className="leading-tight">{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-6 pt-0 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between mt-auto">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Total Fee</p>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">₹{serv.fees}.00</p>
                </div>
                <button
                  onClick={() => handleBookTrigger(serv)}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold transition duration-200 shadow cursor-pointer"
                >
                  Schedule Procedure
                </button>
              </div>

            </div>
          ))}
        </div>

        {/* Right Drawer: Active booking panel */}
        {activeBookingService && (
          <div className="w-full lg:w-1/3 bg-white/80 dark:bg-slate-900/95 backdrop-blur-md p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl space-y-6 text-left animate-fade-in sticky top-20">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-black text-sm text-slate-800 dark:text-white truncate max-w-[180px]">{activeBookingService.name}</h3>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold uppercase mt-0.5">Lab Scheduling Form</p>
              </div>
              <button 
                onClick={() => setActiveBookingService(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Close Form
              </button>
            </div>

            <form onSubmit={handleBookingSubmit} className="space-y-4">
              
              {/* Date */}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Select Date</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <Calendar className="w-4 h-4" />
                  </span>
                  <input
                    type="date"
                    required
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              {/* Timing Slot */}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Timing Slot</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <Clock className="w-4 h-4" />
                  </span>
                  <select
                    value={bookingSlot}
                    onChange={(e) => setBookingSlot(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 transition"
                  >
                    <option value="09:00 AM">09:00 AM (Morning Draw)</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="12:00 PM">12:00 PM (Midday)</option>
                    <option value="02:30 PM">02:30 PM</option>
                    <option value="04:00 PM">04:00 PM (Evening Draw)</option>
                  </select>
                </div>
              </div>

              {/* Patient details */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-[10px] font-black uppercase text-slate-400">Clinical Intake Details</label>
                
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={patName}
                    onChange={(e) => setPatName(e.target.value)}
                    placeholder="Patient Full Name *"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>

                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={patEmail}
                    onChange={(e) => setPatEmail(e.target.value)}
                    placeholder="Patient Email *"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>

                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                    <Phone className="w-4 h-4" />
                  </span>
                  <input
                    type="tel"
                    required
                    value={patPhone}
                    onChange={(e) => setPatPhone(e.target.value)}
                    placeholder="Contact Phone Number *"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              {/* Settlement method */}
              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-[10px] font-black uppercase text-slate-400">Billing Settlement</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayMethod('Cash')}
                    className={`py-2 rounded-xl border text-[10px] font-bold transition cursor-pointer ${payMethod === 'Cash' ? 'border-emerald-600 bg-emerald-50/20 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                  >
                    Pay at Desk
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethod('Stripe')}
                    className={`py-2 rounded-xl border text-[10px] font-bold transition cursor-pointer ${payMethod === 'Stripe' ? 'border-emerald-600 bg-emerald-50/20 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                  >
                    Stripe Pay
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-xs transition duration-200 shadow-lg cursor-pointer"
              >
                {payMethod === 'Stripe' ? 'Open Stripe Sandbox Gateway' : 'Confirm Screening Reservation'}
              </button>

            </form>
          </div>
        )}

      </div>

      {/* Stripe Modal Overlay */}
      {activeBookingService && (
        <StripeModal
          isOpen={isStripeOpen}
          onClose={() => setIsStripeOpen(false)}
          amount={activeBookingService.fees}
          onSuccess={finalizeDiagBooking}
        />
      )}

      {/* Clerk Auth Modal */}
      <ClerkModal
        isOpen={isClerkOpen}
        onClose={() => setIsClerkOpen(false)}
      />

    </div>
  );
}