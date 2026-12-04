import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  setView,
  fetchServicesThunk,
  bookMedicareAppointmentThunk,
  triggerToast
} from '../store/slices/medicareSlice';
import { isDuplicateErrorMessage } from '../utils/duplicatePopup';
import {
  DIAGNOSTIC_ICON_CATEGORIES,
  buildDiagnosticsGuideSteps
} from '../utils/discoveryCatalog';
import {
  MobileSectionTopBar,
  QuickGuideStrip,
  CircularDiscoveryGrid,
  VisualCategoryCardsGrid,
  QuickGuideModal
} from '../components/MobileDiscoveryKit';
import StripeModal from '../components/StripeModal';
import ClerkModal from '../components/ClerkModal';
import {
  Search,
  Activity,
  ClipboardList,
  Calendar,
  Clock,
  User,
  Mail,
  Phone,
  X,
  ChevronDown
} from 'lucide-react';

export default function DiagnosticsPage() {
  const dispatch = useDispatch();
  const { services, selectedServiceId, selectedHospital } = useSelector((state) => state.medicare);
  const { user: currentUser } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(fetchServicesThunk(selectedHospital?._id));
  }, [dispatch, selectedHospital]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiagTile, setSelectedDiagTile] = useState('diag-all');
  const [expandedPrepId, setExpandedPrepId] = useState(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeBookingService, setActiveBookingService] = useState(null);

  // Booking Form State
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState('');
  const [patName, setPatName] = useState('');
  const [patEmail, setPatEmail] = useState('');
  const [patPhone, setPatPhone] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');

  const [isStripeOpen, setIsStripeOpen] = useState(false);
  const [isClerkOpen, setIsClerkOpen] = useState(false);

  // Autofill patient details when logged in
  useEffect(() => {
    if (currentUser) {
      setPatName(currentUser.fullName || '');
      setPatEmail(currentUser.email || '');
    } else {
      setPatName('');
      setPatEmail('');
    }
  }, [currentUser]);

  // Handle direct route selection from other pages
  useEffect(() => {
    if (selectedServiceId && Array.isArray(services) && services.length > 0) {
      const targetService = services.find(
        (s) => s._id === selectedServiceId || s.id === selectedServiceId
      );
      if (targetService) {
        setActiveBookingService(targetService);
      }
    }
  }, [selectedServiceId, services]);

  const matchesServiceKeywords = (serv, keywords) => {
    if (!Array.isArray(keywords) || keywords.length === 0) return true;
    const hay = `${serv?.name || ''} ${serv?.category || ''} ${serv?.description || ''}`.toLowerCase();
    return keywords.some((kw) => hay.includes(kw));
  };

  const activeDiagTileObj = useMemo(
    () => DIAGNOSTIC_ICON_CATEGORIES.find((t) => t.id === selectedDiagTile) || null,
    [selectedDiagTile]
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredServices = useMemo(() => {
    const list = Array.isArray(services) ? services : [];
    return list.filter((serv) => {
      if (
        activeDiagTileObj &&
        Array.isArray(activeDiagTileObj.keywords) &&
        activeDiagTileObj.keywords.length > 0 &&
        !matchesServiceKeywords(serv, activeDiagTileObj.keywords)
      ) {
        return false;
      }
      if (!trimmedQuery) return true;
      const hay = `${serv?.name || ''} ${serv?.category || ''} ${serv?.description || ''}`.toLowerCase();
      return hay.includes(trimmedQuery);
    });
  }, [services, activeDiagTileObj, trimmedQuery]);

  const featuredDiagnosticCards = useMemo(() => {
    const list = Array.isArray(services) ? services : [];
    const priorityMatchers = ['mri', 'ecg', 'lung', 'dna', 'blood'];
    const picked = [];
    for (const key of priorityMatchers) {
      const match = list.find(
        (s) =>
          !picked.includes(s) &&
          `${s?.name || ''} ${s?.description || ''}`.toLowerCase().includes(key)
      );
      if (match) picked.push(match);
      if (picked.length === 4) break;
    }
    const finalList = picked.length === 4 ? picked : list.slice(0, 4);
    return finalList.map((serv, idx) => ({
      id: `feat-${serv._id || serv.id || idx}`,
      service: serv,
      title: serv.name,
      description: serv.description || `${serv.category} screening package`,
      image: serv.image,
      icon: 'activity',
      tone: ['rose', 'blue', 'violet', 'cyan'][idx % 4]
    }));
  }, [services]);

  const diagCategoriesWithCounts = useMemo(() => {
    const list = Array.isArray(services) ? services : [];
    return DIAGNOSTIC_ICON_CATEGORIES.map((tile) => {
      if (!Array.isArray(tile.keywords) || tile.keywords.length === 0) {
        return { ...tile, count: list.length };
      }
      const count = list.filter((s) => matchesServiceKeywords(s, tile.keywords)).length;
      return { ...tile, count };
    });
  }, [services]);

  const handleSelectDiagTile = (tile) => {
    setSelectedDiagTile(tile.id);
    setSearchQuery('');
    setTimeout(() => {
      const el = document.getElementById('diagnostics-results-grid');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSelectFeaturedPack = (cat) => {
    if (cat?.service) {
      setSearchQuery('');
      setSelectedDiagTile('diag-all');
      handleBookTrigger(cat.service);
    }
  };

  const handleBookTrigger = (service) => {
    if (!currentUser) {
      dispatch(
        triggerToast(
          'Authentication required. Please sign in to book diagnostic testing.',
          'error'
        )
      );
      dispatch(setView('login'));
      return;
    }
    setActiveBookingService(service);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setBookingDate(tomorrow.toISOString().split('T')[0]);
    setBookingSlot('09:00 AM');
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (!bookingDate || !bookingSlot || !patName || !patPhone) {
      dispatch(triggerToast('Please fill in all scheduling fields.', 'warning'));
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
        dispatch(
          triggerToast(
            `Diagnostic service scheduled for ${bookingDate} at ${bookingSlot}!`,
            'success'
          )
        );
        setActiveBookingService(null);
        setBookingSlot('');
      })
      .catch((err) => {
        if (!isDuplicateErrorMessage(err)) {
          dispatch(triggerToast(err || 'Failed to book screening', 'error'));
        }
      });
  };

  const renderBookingFormContent = () => (
    <>
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="min-w-0 pr-2">
          <h3 className="font-black text-sm text-slate-900 dark:text-white truncate">
            {activeBookingService.name}
          </h3>
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold uppercase mt-0.5">
            Lab Scheduling Form • ₹{activeBookingService.fees}.00
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveBookingService(null)}
          className="text-slate-400 hover:text-slate-700 dark:hover:text-white text-xs font-bold bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
        >
          Close
        </button>
      </div>

      <form onSubmit={handleBookingSubmit} className="space-y-4">
        <div>
          <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
            Select Date
          </label>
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

        <div>
          <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
            Timing Slot
          </label>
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

        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-[10px] font-black uppercase text-slate-400">
            Clinical Intake Details
          </label>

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

        <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-[10px] font-black uppercase text-slate-400">
            Billing Settlement
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPayMethod('Cash')}
              className={`py-2 rounded-xl border text-[10px] font-bold transition cursor-pointer ${
                payMethod === 'Cash'
                  ? 'border-emerald-600 bg-emerald-50/20 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Pay at Desk
            </button>
            <button
              type="button"
              onClick={() => setPayMethod('Stripe')}
              className={`py-2 rounded-xl border text-[10px] font-bold transition cursor-pointer ${
                payMethod === 'Stripe'
                  ? 'border-emerald-600 bg-emerald-50/20 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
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
    </>
  );

  const branchCity =
    selectedHospital?.city || selectedHospital?.name || 'Metro City';

  const diagnosticsGuideSteps = useMemo(() => {
    const list = Array.isArray(services) ? services : [];
    const feesList = list.map((s) => Number(s?.fees)).filter((f) => Number.isFinite(f) && f > 0);
    const categories = new Set(list.map((s) => s?.category).filter(Boolean));
    return buildDiagnosticsGuideSteps({
      serviceCount: Math.max(list.length, 1),
      categoryCount: Math.max(categories.size, 1),
      minFee: feesList.length > 0 ? Math.min(...feesList) : 5,
      hospitalName: selectedHospital?.name || 'MediCare+ Central Hospital'
    });
  }, [services, selectedHospital?.name]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 space-y-6 sm:space-y-8">
      {/* Mobile Contextual Top Bar */}
      <MobileSectionTopBar
        title="Diagnostic Services"
        cityLabel={branchCity}
        onBack={() => {
          dispatch(setView('patient-home'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLocationClick={() =>
          window.dispatchEvent(new CustomEvent('medicare-open-branch-selector'))
        }
      />

      {/* Desktop Header */}
      <div className="hidden lg:block text-left space-y-2 pt-8">
        <span className="apple-eyebrow text-emerald-600 dark:text-emerald-400">
          Diagnostics Wing • {selectedHospital?.name || 'MediCare+ Central Hospital'}
        </span>
        <h2 className="text-3xl font-extrabold font-heading tracking-tight text-slate-900 dark:text-white">
          Lab Testing &amp; Screenings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
          Browse specialized procedures, inspect patient prep checklists, and reserve slot timings. Diagnostics results sync directly to your Unified Health Record.
        </p>
      </div>

      {/* Guide Strip */}
      <div className="max-w-2xl lg:max-w-md w-full pt-1 lg:pt-0">
        <QuickGuideStrip
          text="Learn how lab prep & slot booking work"
          onClick={() => setIsGuideOpen(true)}
        />
      </div>

      {/* Rounded Pill Search Bar */}
      <div className="max-w-2xl lg:max-w-md w-full">
        <div className="flex items-center bg-white/90 dark:bg-[#0c101d]/90 backdrop-blur-xl px-3.5 py-2 rounded-full border border-slate-200 dark:border-white/10 shadow-md focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition">
          <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mr-2.5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSelectedDiagTile('');
            }}
            placeholder="Search Lab Tests, Scans, MRI, Blood Panels..."
            className="w-full bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none py-1 font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedDiagTile('diag-all');
              }}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full cursor-pointer"
              aria-label="Clear service search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4-Column Circular Diagnostic Categories Grid */}
      <CircularDiscoveryGrid
        title="Diagnostic categories"
        subtitle="Tap a screening category to filter available packages"
        items={diagCategoriesWithCounts}
        selectedId={selectedDiagTile}
        onSelect={handleSelectDiagTile}
      />

      {/* 2-Column Rich Featured Screening Packs (Mobile & Tablet) */}
      {featuredDiagnosticCards.length > 0 && (
        <div className="lg:hidden">
          <VisualCategoryCardsGrid
            title="Popular screening packages"
            categories={featuredDiagnosticCards}
            selectedId=""
            onSelect={handleSelectFeaturedPack}
          />
        </div>
      )}

      {/* Main Results Grid + Desktop Booking Panel */}
      <div
        id="diagnostics-results-grid"
        className="pt-2 border-t border-slate-200/80 dark:border-white/10 scroll-mt-28 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-left">
          <h2 className="text-base sm:text-xl font-extrabold font-heading text-slate-900 dark:text-white">
            Available Procedures ({filteredServices.length})
          </h2>
          {(trimmedQuery || (selectedDiagTile && selectedDiagTile !== 'diag-all')) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedDiagTile('diag-all');
              }}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Show All Tests
            </button>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* Services List: Compact horizontal cards on <sm, tall cards on sm+ */}
          <div
            className={`w-full ${
              activeBookingService ? 'lg:w-2/3' : 'w-full'
            } grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 transition-all duration-300`}
          >
            {filteredServices.map((serv) => {
              const sid = serv._id || serv.id;
              const isSelected =
                activeBookingService?.id === serv.id || activeBookingService?._id === serv._id;
              const isPrepOpen = expandedPrepId === sid;
              return (
                <div
                  key={sid}
                  className={`group bg-white/80 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl border overflow-hidden shadow-sm flex flex-col justify-between transition-all duration-300 ${
                    isSelected
                      ? 'border-emerald-500 ring-1 ring-emerald-500 shadow-emerald-500/10'
                      : 'border-slate-200/80 dark:border-white/10 hover:border-emerald-500/40 hover:shadow-md'
                  }`}
                >
                  {/* Compact Mobile Layout */}
                  <div className="sm:hidden p-3.5 space-y-3 text-left">
                    <div className="flex gap-3 items-start">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-white/10 shrink-0">
                        <img
                          src={serv.image}
                          alt={serv.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          <Activity className="w-2.5 h-2.5" />
                          {serv.category}
                        </span>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm leading-snug line-clamp-1">
                          {serv.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                          {serv.description}
                        </p>
                      </div>
                    </div>

                    {Array.isArray(serv.checklist) && serv.checklist.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setExpandedPrepId(isPrepOpen ? null : sid)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Prep Checklist ({serv.checklist.length})</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isPrepOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isPrepOpen && (
                          <ul className="mt-2 bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 rounded-xl p-2.5 list-disc list-inside text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                            {serv.checklist.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">
                          Total Fee
                        </span>
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          ₹{serv.fees}.00
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBookTrigger(serv)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        Schedule
                      </button>
                    </div>
                  </div>

                  {/* Desktop & Tablet Rich Card Layout */}
                  <div className="hidden sm:flex flex-col flex-1 justify-between">
                    <div>
                      <div className="h-52 relative bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-100 dark:border-slate-800">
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
                          <h3 className="font-extrabold text-slate-900 dark:text-white text-sm leading-snug">
                            {serv.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                            {serv.description}
                          </p>
                        </div>

                        <div className="bg-white/45 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 space-y-2">
                          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-bold text-[10px] uppercase tracking-wider">
                            <ClipboardList className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            <span>Prep Checklist Instructions</span>
                          </div>
                          <ul className="list-disc list-inside text-[11px] text-slate-600 dark:text-slate-400 space-y-1 pl-1">
                            {serv.checklist &&
                              serv.checklist.map((item, idx) => (
                                <li key={idx} className="leading-tight">
                                  {item}
                                </li>
                              ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 pt-0 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between mt-auto">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Total Fee</p>
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                          ₹{serv.fees}.00
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBookTrigger(serv)}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold transition duration-200 shadow cursor-pointer"
                      >
                        Schedule Procedure
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Right Drawer: Active booking panel */}
          {activeBookingService && (
            <div className="hidden lg:block w-full lg:w-1/3 bg-white/85 dark:bg-slate-900/95 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/80 dark:border-white/15 shadow-2xl space-y-6 text-left animate-fade-in sticky top-20">
              {renderBookingFormContent()}
            </div>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Slide-Up Booking Sheet Modal */}
      {activeBookingService &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[10500] flex items-end sm:items-center justify-center bg-black/55 dark:bg-slate-950/80 backdrop-blur-xl sm:p-4"
            onClick={() => setActiveBookingService(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Diagnostic Slot Scheduling"
          >
            <div
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white/95 dark:bg-[#0c1120]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-5 text-left max-h-[90vh] overflow-y-auto hide-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              {renderBookingFormContent()}
            </div>
          </div>,
          document.body
        )}

      {/* How It Works Guide Modal */}
      <QuickGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        title="How diagnostic booking works"
        steps={diagnosticsGuideSteps}
        mode="services"
      />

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
      <ClerkModal isOpen={isClerkOpen} onClose={() => setIsClerkOpen(false)} />
    </div>
  );
}
