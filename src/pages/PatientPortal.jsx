import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchDoctorsThunk, 
  fetchServicesThunk, 
  viewDoctorProfile, 
  setView, 
  viewServiceDetails 
} from '../store/slices/medicareSlice';
import InfiniteMarquee from '../components/InfiniteMarquee';
import { Search, Stethoscope, PhoneCall, CalendarCheck, Calendar, Star, Send, ShieldCheck, Heart, User, CheckCircle2, Building2, MapPin, X, ChevronDown, Check, Filter } from 'lucide-react';

export default function PatientPortal() {
  const dispatch = useDispatch();
  const { doctors, services, loading, selectedHospital } = useSelector(state => state.medicare);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [specialtySearch, setSpecialtySearch] = useState('');
  const dropdownRef = useRef(null);
  const arrowBtnRef = useRef(null);

  // Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactDoctor, setContactDoctor] = useState('');

  // Hero Image Carousel Setup
  const heroDoctors = [
    {
      src: "/doctor_shalini_sharma.jpg",
      name: "Dr. Shalini Sharma",
      specialty: "Cardiology"
    },
    {
      src: "/doctor_rajesh_malhotra.jpg",
      name: "Dr. Rajesh Malhotra",
      specialty: "Neurology"
    },
    {
      src: "/doctor_ananya_sen.jpg",
      name: "Dr. Ananya Sen",
      specialty: "Pediatrics"
    },
    {
      src: "/doctor_amit_verma.jpg",
      name: "Dr. Amit Verma",
      specialty: "General Physician"
    },
    {
      src: "/doctor_divya_patel.jpg",
      name: "Dr. Divya Patel",
      specialty: "Gynecology"
    },
    {
      src: "/doctor_sanjay_gupta.jpg",
      name: "Dr. Sanjay Gupta",
      specialty: "Dermatology"
    }
  ];

  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroDoctors.length);
    }, 1500); // Transitions every 1.5s
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    dispatch(fetchDoctorsThunk(selectedHospital?._id));
    dispatch(fetchServicesThunk(selectedHospital?._id));
  }, [dispatch, selectedHospital]);

  // Helper function to resolve real-life doctor photo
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

  // Base supported medical specialties in MediCare+ Hospital System
  const baseSpecialties = [
    'Cardiology',
    'Neurology',
    'Pediatrics',
    'General Physician',
    'Gynecology',
    'Dermatology',
    'Orthopedics'
  ];

  // Dynamically merge all specialties from live doctor records and registered facilities
  const availableSpecialties = useMemo(() => {
    const set = new Set(baseSpecialties);
    (doctors || []).forEach(doc => {
      const spec = doc?.specialty || doc?.specialization;
      if (spec) {
        if (spec.toLowerCase() === 'gynecologist') set.add('Gynecology');
        else if (spec.toLowerCase() === 'dermatologist') set.add('Dermatology');
        else set.add(spec);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [doctors]);

  // Count available doctors per specialization
  const getDoctorCountForSpecialty = (spec) => {
    if (!doctors || doctors.length === 0) return 0;
    if (spec === 'All') return doctors.length;
    const target = spec.toLowerCase();
    return doctors.filter(doc => {
      const docSpec = (doc?.specialty || doc?.specialization || '').toLowerCase();
      if (docSpec === target) return true;
      if (target === 'gynecology' && (docSpec.includes('gynec') || docSpec.includes('ob-gyn'))) return true;
      if (target === 'dermatology' && (docSpec.includes('dermat') || docSpec.includes('skin'))) return true;
      if (target === 'cardiology' && docSpec.includes('cardio')) return true;
      if (target === 'neurology' && docSpec.includes('neuro')) return true;
      if (target === 'pediatrics' && docSpec.includes('pediatr')) return true;
      if (target === 'orthopedics' && docSpec.includes('ortho')) return true;
      if (target === 'general physician' && (docSpec.includes('general') || docSpec.includes('physician'))) return true;
      return false;
    }).length;
  };

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target) &&
        arrowBtnRef.current &&
        !arrowBtnRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  const handleSelectSpecialty = (spec) => {
    setSelectedSpecialty(spec);
    setIsDropdownOpen(false);
    setSpecialtySearch('');
    setTimeout(() => {
      const resultsEl = document.getElementById('doctors-results-grid');
      if (resultsEl) {
        resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  const filteredSpecialtiesList = useMemo(() => {
    const q = specialtySearch.trim().toLowerCase();
    if (!q) return availableSpecialties;
    return availableSpecialties.filter(s => s.toLowerCase().includes(q));
  }, [availableSpecialties, specialtySearch]);

  // Dynamic trimmed, case-insensitive search across doctor name, specialization, department & qualifications
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredDoctors = useMemo(() => {
    return (doctors || []).filter(doc => {
      if (!doc) return false;

      // 1. Specialty Filter check
      if (selectedSpecialty !== 'All') {
        const target = selectedSpecialty.toLowerCase();
        const docSpec = (doc?.specialty || doc?.specialization || '').toLowerCase();
        const matchesSpec = 
          docSpec === target ||
          (target === 'gynecology' && (docSpec.includes('gynec') || docSpec.includes('ob-gyn'))) ||
          (target === 'dermatology' && (docSpec.includes('dermat') || docSpec.includes('skin'))) ||
          (target === 'cardiology' && docSpec.includes('cardio')) ||
          (target === 'neurology' && docSpec.includes('neuro')) ||
          (target === 'pediatrics' && docSpec.includes('pediatr')) ||
          (target === 'orthopedics' && docSpec.includes('ortho')) ||
          (target === 'general physician' && (docSpec.includes('general') || docSpec.includes('physician')));
        
        if (!matchesSpec) return false;
      }

      // 2. Search query check
      if (!trimmedQuery) return true;

      const name = (doc.name || '').toLowerCase();
      const specialty = (doc.specialty || doc.specialization || '').toLowerCase();
      const department = (doc.department || '').toLowerCase();
      const qualifications = (doc.qualifications || doc.qualification || '').toLowerCase();
      const bio = (doc.bio || '').toLowerCase();

      return (
        name.includes(trimmedQuery) ||
        specialty.includes(trimmedQuery) ||
        department.includes(trimmedQuery) ||
        qualifications.includes(trimmedQuery) ||
        bio.includes(trimmedQuery)
      );
    });
  }, [doctors, selectedSpecialty, trimmedQuery]);

  const handleViewDoctors = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setTimeout(() => {
      const resultsEl = document.getElementById('doctors-results-grid');
      if (resultsEl) {
        resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactName || !contactMsg) {
      alert('Please fill out your Name and Message.');
      return;
    }

    // Generate Pre-filled Web WhatsApp URL
    const supportPhone = '15550198000'; // Demo WhatsApp Business number
    const baseText = `*MediCare+ Patient Inquiry*\n--------------------\n👤 *Patient:* ${contactName}\n📧 *Email:* ${contactEmail || 'N/A'}\n👨‍⚕️ *Target Doctor:* ${contactDoctor || 'General Support'}\n💬 *Inquiry:* ${contactMsg}`;
    const waUrl = `https://wa.me/${supportPhone}?text=${encodeURIComponent(baseText)}`;
    
    // Open in new tab
    window.open(waUrl, '_blank');

    // Reset Form
    setContactName('');
    setContactEmail('');
    setContactMsg('');
    setContactDoctor('');
  };

  return (
    <div className="space-y-16 pb-20">
      
      {/* 1. HERO BANNER */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 sm:mt-6">
        <section className="relative overflow-hidden bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-[#070b14] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-3xl px-6 py-10 md:py-16 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-10 shadow-xl dark:shadow-2xl transition-colors">
          <div className="md:w-1/2 space-y-6 text-left z-10">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5" />
                <span>{selectedHospital?.name || 'MediCare+ Central Hospital'}</span>
                <span className="text-slate-500 dark:text-slate-400 font-mono font-normal">({selectedHospital?.hospitalCode || 'MED-001'})</span>
              </div>
              {selectedHospital?.city && (
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium pl-2 border-l border-emerald-500/30">
                  <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>{selectedHospital.city}, {selectedHospital.state || 'IN'}</span>
                </div>
              )}
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black font-heading leading-tight tracking-tight text-slate-900 dark:text-white">
              Your Health Is Our <span className="text-emerald-600 dark:text-emerald-400">First Priority</span>.
            </h1>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Book trusted appointments with expert clinicians, manage diagnostic screenings, and receive world-class medical attention tailored to your exact profile.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => {
                  const el = document.getElementById('experts-grid');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold py-3.5 px-6 text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Book Appointment Now</span>
              </button>
              
              <a
                href="tel:+15550198"
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/40 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold py-3.5 px-6 text-xs transition cursor-pointer shadow-xs"
              >
                <PhoneCall className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Emergency Call: 911</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-2xl font-black font-heading tabular-nums text-slate-900 dark:text-white">50+</p>
                <p className="apple-eyebrow text-slate-500 dark:text-slate-400 mt-0.5">Specialists</p>
              </div>
              <div>
                <p className="text-2xl font-black font-heading tabular-nums text-slate-900 dark:text-white">99.8%</p>
                <p className="apple-eyebrow text-slate-500 dark:text-slate-400 mt-0.5">Success Rate</p>
              </div>
              <div>
                <p className="text-2xl font-black font-heading tabular-nums text-slate-900 dark:text-white">24/7</p>
                <p className="apple-eyebrow text-slate-500 dark:text-slate-400 mt-0.5">ER Access</p>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          <div className="md:w-1/2 relative flex justify-center">
            <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-3xl filter -z-10 w-72 h-72 m-auto"></div>
            
            <div className="w-full max-w-sm h-[320px] md:h-[400px] overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700/60 shadow-xl dark:shadow-2xl relative">
              {/* Sliding Container */}
              <div 
                className="flex h-full w-full transition-transform duration-700 ease-out" 
                style={{ transform: `translateX(-${heroIndex * 100}%)` }}
              >
                {heroDoctors.map((doc, idx) => (
                  <img
                    key={idx}
                    src={doc.src}
                    alt={doc.name}
                    onError={(e) => {
                      e.currentTarget.src = '/doctor_default.jpg';
                    }}
                    className="w-full h-full object-cover shrink-0 hover:scale-105 transition duration-500"
                  />
                ))}
              </div>

              {/* Doctor Specialty Pill */}
              <div className="absolute top-4 right-4 z-10 bg-white/90 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 px-3 py-1 rounded-full backdrop-blur-md text-[9px] font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest shadow-sm">
                {heroDoctors[heroIndex].specialty}
              </div>

              {/* 10K+ Recovered Badge - Repositioned inside bottom-left of the container */}
              <div className="absolute bottom-4 left-4 z-10 bg-white/90 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800/80 p-2.5 rounded-2xl shadow-lg flex items-center gap-3 backdrop-blur-md">
                <div className="w-7 h-7 rounded bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                  ✓
                </div>
                <div className="text-left">
                  <p className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-black leading-none mb-0.5">Patients</p>
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-none">10K+ Recovered</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 2. ACCREDITATIONS MARQUEE */}
      <InfiniteMarquee />

      {/* 3. MEDICAL EXPERTS GRID */}
      <section id="experts-grid" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 scroll-mt-20">
        <div className="text-center space-y-2">
          <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">On-Duty Medical Practitioners</span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Consult Our Top Specialists</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Browse verified profiles, view real-time availability calendar, and schedule consultation visits instantly.
          </p>
        </div>

        {/* Compact Single Horizontal Doctor Search Bar with Specialization Arrow Popup */}
        <div className="max-w-2xl mx-auto w-full relative">
          <form
            onSubmit={handleViewDoctors}
            className="flex items-center w-full bg-white dark:bg-[#0c101d] border border-slate-200 dark:border-white/10 rounded-2xl shadow-md p-1.5 sm:p-2 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20"
          >
            {/* Left Search Icon */}
            <div className="pl-2.5 sm:pl-3.5 pr-1.5 sm:pr-2 text-slate-400 dark:text-slate-500 flex items-center pointer-events-none shrink-0">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
            </div>

            {/* Search Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctor or specialization..."
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none py-1.5 sm:py-2 px-1 font-medium"
              aria-label="Search doctor or specialization"
            />

            {/* Clear Search Text Button */}
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 sm:p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg transition mr-1 cursor-pointer shrink-0"
                title="Clear search text"
                aria-label="Clear search text"
              >
                <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}

            {/* Right-Side Premium Arrow Dropdown Button */}
            <button
              ref={arrowBtnRef}
              type="button"
              onClick={() => setIsDropdownOpen(prev => !prev)}
              aria-label="Filter by doctor specialization"
              aria-expanded={isDropdownOpen}
              className={`relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer shrink-0 border ${
                isDropdownOpen || selectedSpecialty !== 'All'
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-600/30'
                  : 'bg-emerald-500/10 dark:bg-emerald-500/15 hover:bg-emerald-500/20 dark:hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-500/30'
              }`}
              title="Select Specialization"
            >
              <ChevronDown 
                className={`w-4 h-4 transition-transform duration-300 ${
                  isDropdownOpen ? 'rotate-180 text-white' : 'rotate-0'
                }`} 
              />
              {selectedSpecialty !== 'All' && !isDropdownOpen && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0c101d]" />
              )}
            </button>
          </form>

          {/* Premium Specialization Dropdown / Popup */}
          {isDropdownOpen && (
            <div
              ref={dropdownRef}
              className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-2 sm:w-80 max-w-[calc(100vw-2rem)] z-50 rounded-2xl bg-white/95 dark:bg-[#0c101d]/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-2xl p-2 animate-in fade-in zoom-in-95 duration-200 text-left"
            >
              {/* Dropdown Header */}
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
                  <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Specializations</span>
                </div>
                {selectedSpecialty !== 'All' && (
                  <button
                    type="button"
                    onClick={() => handleSelectSpecialty('All')}
                    className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>

              {/* Internal Specialization Search */}
              <div className="p-1.5 pt-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={specialtySearch}
                    onChange={(e) => setSpecialtySearch(e.target.value)}
                    placeholder="Filter specializations..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/80 rounded-lg text-slate-800 dark:text-white placeholder-slate-400 border border-slate-200/60 dark:border-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30"
                  />
                  {specialtySearch && (
                    <button
                      type="button"
                      onClick={() => setSpecialtySearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Specialization Options List with Hidden Scrollbar */}
              <div className="mt-1 max-h-60 overflow-y-auto space-y-0.5 pr-0.5 scrollbar-thin">
                {/* "All Doctors" Option */}
                {(!specialtySearch || 'all doctors'.includes(specialtySearch.toLowerCase()) || 'all'.includes(specialtySearch.toLowerCase())) && (
                  <button
                    type="button"
                    onClick={() => handleSelectSpecialty('All')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                      selectedSpecialty === 'All'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>All Doctors</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({getDoctorCountForSpecialty('All')})
                      </span>
                    </div>
                    {selectedSpecialty === 'All' && (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </button>
                )}

                {/* Filtered Doctor Specialties */}
                {filteredSpecialtiesList.map((spec) => {
                  const count = getDoctorCountForSpecialty(spec);
                  const isSelected = selectedSpecialty.toLowerCase() === spec.toLowerCase();
                  return (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => handleSelectSpecialty(spec)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span>{spec}</span>
                        {count > 0 && (
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({count})
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}

                {filteredSpecialtiesList.length === 0 && (
                  <div className="py-4 text-center text-xs text-slate-400">
                    No matching specializations
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Search & Filter Helper Bar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-2 pt-2 text-[11px] text-slate-400">
            <div className="flex items-center flex-wrap gap-1.5">
              {selectedSpecialty !== 'All' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold">
                  <span>Specialization: <strong>{selectedSpecialty}</strong></span>
                  <button
                    type="button"
                    onClick={() => setSelectedSpecialty('All')}
                    className="hover:text-emerald-900 dark:hover:text-white p-0.5 cursor-pointer"
                    title="Remove filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ) : null}

              <span>
                {trimmedQuery ? (
                  <>
                    Matching <strong className="text-emerald-600 dark:text-emerald-400">"{searchQuery}"</strong> ({filteredDoctors.length} {filteredDoctors.length === 1 ? 'specialist' : 'specialists'})
                  </>
                ) : (
                  <>
                    Showing {selectedSpecialty === 'All' ? 'all' : selectedSpecialty} specialists ({filteredDoctors.length} available)
                  </>
                )}
              </span>
            </div>

            {(trimmedQuery || selectedSpecialty !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSpecialty('All');
                }}
                className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer shrink-0"
              >
                Reset &amp; View All
              </button>
            )}
          </div>
        </div>

        {/* Doctors Grid */}
        {filteredDoctors.length > 0 ? (
          <div id="doctors-results-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 scroll-mt-24">
            {filteredDoctors.map(doc => (
              <div 
                key={doc._id || doc.id}
                className="group bg-white/70 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden hover:border-emerald-500/50 hover:shadow-xl transition duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={getDoctorPhoto(doc)}
                      alt={doc.name}
                      onError={(e) => {
                        e.currentTarget.src = doc?.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-500 fill-current" />
                      {doc.rating}
                    </span>
                  </div>

                  <div className="p-5 text-left space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-100 dark:border-emerald-800">
                        {doc.specialty}
                      </span>
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                        Success: {doc.successRate}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-slate-800 dark:text-white text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                      {doc.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {doc.bio}
                    </p>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
                      <span>Rate: <strong className="text-slate-800 dark:text-white">₹{doc.fees}</strong>/visit</span>
                      <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                        <Calendar className="w-3.5 h-3.5" />
                        {doc.availableDays?.length || 0} Days Active
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <button
                    onClick={() => dispatch(viewDoctorProfile(doc._id || doc.id))}
                    className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow transition duration-200 cursor-pointer"
                  >
                    Book Consultation
                  </button>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm space-y-4 max-w-lg mx-auto">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No doctors found
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {trimmedQuery || selectedSpecialty !== 'All' ? (
                  <>No specialists found matching your search criteria. Try adjusting your query or selecting another doctor specialization.</>
                ) : (
                  <>No doctors are currently available. Please check back shortly.</>
                )}
              </p>
            </div>
            {(trimmedQuery || selectedSpecialty !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSpecialty('All');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition cursor-pointer"
              >
                View All Doctors
              </button>
            )}
          </div>
        )}
      </section>

      {/* 4. DIAGNOSTICS SERVICES PREVIEW */}
      <section className="bg-white/30 dark:bg-slate-900/40 backdrop-blur-md border-y border-slate-200/50 dark:border-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="text-left space-y-2">
              <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">Diagnostic Screening Packages</span>
              <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Modern Diagnostic Procedures</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                Equipped with top-tier screening facilities, offering hematology, radiology, and cardiology testing services.
              </p>
            </div>
            <button
              onClick={() => dispatch(setView('diagnostics'))}
              className="px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition shadow-sm shrink-0 cursor-pointer"
            >
              View All Diagnostic Services
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(() => {
              if (!Array.isArray(services)) return null;
              const heart = services.find(s => s?.image === '/heart_3d.png');
              const lungs = services.find(s => s?.image === '/lungs_3d.png');
              const brain = services.find(s => s?.image === '/brain_3d.png');
              const dna = services.find(s => s?.image === '/dna_3d.png');
              
              const curated = [];
              if (heart) curated.push(heart);
              if (lungs) curated.push(lungs);
              if (brain) curated.push(brain);
              if (dna) curated.push(dna);
              
              const finalServices = curated.length > 0 ? curated : services.slice(0, 4);
              
              return finalServices.map(serv => {
                if (!serv) return null;
                return (
                  <div 
                    key={serv._id || serv.id}
                    onClick={() => dispatch(viewServiceDetails(serv._id || serv.id))}
                    className="group bg-white/70 dark:bg-slate-900/90 backdrop-blur-md rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden hover:border-emerald-500/40 hover:shadow-xl transition cursor-pointer text-left flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 relative bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                        <img 
                          src={serv.image} 
                          alt={serv.name} 
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
                        />
                      </div>
                      
                      <div className="p-5 space-y-2">
                        <h4 className="font-extrabold text-slate-800 dark:text-white text-xs leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                          {serv.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                          {serv.description}
                        </p>
                      </div>
                    </div>
                    
                    <div className="p-5 pt-0 border-t border-slate-100 dark:border-slate-800 mt-auto flex items-center justify-between text-xs">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Base Price</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">₹{serv.fees}.00</span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>

        </div>
      </section>

      {/* 5. PATIENT TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">Patient Testimonials</span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">What Our Patients Say</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { quote: "The online booking flow was extremely smooth. I paid with Stripe, walked in at my selected slot, and didn't have to wait a single minute. Dr. Sarah was incredible.", author: "Alice Miller", role: "Cardiac Patient", rating: 5 },
            { quote: "Onboarding my child for her annual checkup was simple. The diagnostic report came straight to my inbox, and the checklists prepared us perfectly. 5 stars!", author: "Robert Chen", role: "Parent", rating: 5 },
            { quote: "The Doctor and Admin dashboards sync up instantly. MediCare+ is by far the most modern medical portal I have ever used. Highly professional clinical teams.", author: "Emily Watson", role: "General Patient", rating: 5 }
          ].map((test, index) => (
            <div key={index} className="bg-white/70 dark:bg-slate-900/80 backdrop-blur-md p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-left space-y-4 shadow-sm">
              <div className="flex gap-1">
                {[...Array(test.rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-amber-500 fill-current" />
                ))}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed italic">
                "{test.quote}"
              </p>
              <div className="flex items-center gap-3 pt-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">
                  {test.author[0]}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white">{test.author}</h4>
                  <p className="text-[10px] text-slate-400">{test.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. CONTACT US */}
      <section id="contact-us" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white rounded-3xl p-6 md:p-10 border border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-2xl flex flex-col md:flex-row gap-8 items-center transition-colors">
          
          <div className="md:w-1/2 text-left space-y-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              ?
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Have Inquiries?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Fill out this quick form, and we will package your input to construct a Web WhatsApp message shortcut. Click send to establish immediate contact with our support desk.
            </p>
            <div className="space-y-2 pt-2 text-xs text-slate-600 dark:text-slate-400">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Instant WhatsApp API message assembly.
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Auto-form reset on dispatch.
              </p>
            </div>
          </div>

          <div className="md:w-1/2 w-full">
            <form onSubmit={handleContactSubmit} className="space-y-3.5 text-left">
              <div>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Your Name *"
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Email Address (Optional)"
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div>
                <select
                  value={contactDoctor}
                  onChange={(e) => setContactDoctor(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500 transition cursor-pointer"
                >
                  <option value="">Choose Practitioner (Optional)</option>
                  {doctors.map(d => (
                    <option key={d._id || d.id} value={d.name}>{d.name} ({d.specialty})</option>
                  ))}
                </select>
              </div>

              <div>
                <textarea
                  required
                  rows="3"
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  placeholder="Your Message / Inquiry Details *"
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition resize-none"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-emerald-600/15 text-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Assemble WhatsApp Message
              </button>
            </form>
          </div>

        </div>
      </section>

    </div>
  );
}
