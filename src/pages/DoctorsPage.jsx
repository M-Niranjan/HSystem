import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { MotionStaggerGrid, MotionStaggerItem, SpotlightCard, MagneticButton } from '../components/MotionPrimitives';
import { fetchDoctorsThunk, viewDoctorProfile, setView } from '../store/slices/medicareSlice';
import { getDoctorPhoto } from '../utils/doctorPhoto';
import {
  TOP_DOCTOR_SPECIALITIES,
  ALL_DOCTOR_SPECIALITIES,
  COMMON_SYMPTOMS,
  DOCTOR_CATEGORIES,
  SYMPTOM_KEYWORDS,
  buildDoctorGuideSteps
} from '../utils/discoveryCatalog';
import {
  MobileSectionTopBar,
  QuickGuideStrip,
  CircularDiscoveryGrid,
  VisualCategoryCardsGrid,
  QuickGuideModal,
  CategorySubOptionsModal
} from '../components/MobileDiscoveryKit';
import {
  Search,
  Stethoscope,
  Calendar,
  Star,
  X,
  ChevronDown,
  Check,
  Filter,
  Building2
} from 'lucide-react';

const BASE_SPECIALTIES = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'General Physician',
  'Gynecology',
  'Dermatology',
  'Orthopedics'
];

const matchesSpecialtyFilter = (docSpecRaw, targetRaw) => {
  const target = targetRaw.toLowerCase();
  const docSpec = (docSpecRaw || '').toLowerCase();
  return (
    docSpec === target ||
    (target === 'gynecology' && (docSpec.includes('gynec') || docSpec.includes('ob-gyn'))) ||
    (target === 'dermatology' && (docSpec.includes('dermat') || docSpec.includes('skin'))) ||
    (target === 'cardiology' && docSpec.includes('cardio')) ||
    (target === 'neurology' && docSpec.includes('neuro')) ||
    (target === 'pediatrics' && docSpec.includes('pediatr')) ||
    (target === 'orthopedics' && docSpec.includes('ortho')) ||
    (target === 'general physician' && (docSpec.includes('general') || docSpec.includes('physician')))
  );
};

export default function DoctorsPage() {
  const dispatch = useDispatch();
  const { doctors, loading, selectedHospital } = useSelector((state) => state.medicare);

  const [searchQuery, setSearchQuery] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('medicare_doctors_filters') || '{}');
      return saved.searchQuery || '';
    } catch {
      return '';
    }
  });
  const [selectedSpecialty, setSelectedSpecialty] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('medicare_doctors_filters') || '{}');
      return saved.selectedSpecialty || 'All';
    } catch {
      return 'All';
    }
  });
  const [activeTileId, setActiveTileId] = useState('');
  const [activeSymptomLabel, setActiveSymptomLabel] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showAllSpecialities, setShowAllSpecialities] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [selectedCategorySheet, setSelectedCategorySheet] = useState(null);
  const [specialtySearch, setSpecialtySearch] = useState('');
  const dropdownRef = useRef(null);
  const arrowBtnRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        'medicare_doctors_filters',
        JSON.stringify({ searchQuery, selectedSpecialty })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [searchQuery, selectedSpecialty]);

  useEffect(() => {
    dispatch(fetchDoctorsThunk(selectedHospital?._id));
  }, [dispatch, selectedHospital]);

  useEffect(() => {
    if (!isDropdownOpen) return undefined;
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
      if (event.key === 'Escape') setIsDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  const activeHospitalId = selectedHospital?._id || 'hosp_default_1';
  const branchDoctors = useMemo(
    () =>
      (doctors || []).filter(
        (doc) => doc && String(doc.hospitalId || 'hosp_default_1') === String(activeHospitalId)
      ),
    [doctors, activeHospitalId]
  );

  const availableSpecialties = useMemo(() => {
    const set = new Set(BASE_SPECIALTIES);
    branchDoctors.forEach((doc) => {
      const spec = doc?.specialty || doc?.specialization;
      if (spec) {
        if (spec.toLowerCase() === 'gynecologist') set.add('Gynecology');
        else if (spec.toLowerCase() === 'dermatologist') set.add('Dermatology');
        else set.add(spec);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [branchDoctors]);

  const getDoctorCountForSpecialty = (spec) => {
    if (branchDoctors.length === 0) return 0;
    if (spec === 'All') return branchDoctors.length;
    return branchDoctors.filter((doc) =>
      matchesSpecialtyFilter(doc?.specialty || doc?.specialization, spec)
    ).length;
  };

  const specialitiesWithCounts = useMemo(() => {
    const sourceList = showAllSpecialities ? ALL_DOCTOR_SPECIALITIES : TOP_DOCTOR_SPECIALITIES;
    return sourceList.map((item) => ({
      ...item,
      count: getDoctorCountForSpecialty(item.specialty)
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchDoctors, showAllSpecialities]);

  const filteredSpecialtiesList = useMemo(() => {
    const q = specialtySearch.trim().toLowerCase();
    if (!q) return availableSpecialties;
    return availableSpecialties.filter((s) => s.toLowerCase().includes(q));
  }, [availableSpecialties, specialtySearch]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  // Map natural-language symptom search text (e.g. "fever", "acne", "migraine") to a medical specialty
  const matchedSymptomSpecialty = useMemo(() => {
    if (!trimmedQuery) return null;
    for (const [keyword, spec] of Object.entries(SYMPTOM_KEYWORDS)) {
      if (trimmedQuery.includes(keyword)) return spec;
    }
    return null;
  }, [trimmedQuery]);

  const filteredDoctors = useMemo(() => {
    return branchDoctors.filter((doc) => {
      if (!doc) return false;
      const docSpec = doc?.specialty || doc?.specialization || '';
      if (selectedSpecialty !== 'All' && !matchesSpecialtyFilter(docSpec, selectedSpecialty)) {
        return false;
      }
      if (!trimmedQuery) return true;
      const fields = [
        doc.name,
        docSpec,
        doc.department,
        doc.qualifications || doc.qualification,
        doc.bio
      ];
      const textHit = fields.some((f) => (f || '').toLowerCase().includes(trimmedQuery));
      const symptomHit =
        matchedSymptomSpecialty && matchesSpecialtyFilter(docSpec, matchedSymptomSpecialty);
      return textHit || symptomHit;
    });
  }, [branchDoctors, selectedSpecialty, trimmedQuery, matchedSymptomSpecialty]);

  const scrollToDoctorsResults = () => {
    setTimeout(() => {
      const el = document.getElementById('doctors-results-grid');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSelectSpecialty = (spec) => {
    setSelectedSpecialty(spec);
    setActiveTileId(spec);
    setActiveSymptomLabel('');
    setIsDropdownOpen(false);
    setSpecialtySearch('');
    scrollToDoctorsResults();
  };

  const handleQuickDiscoverySelect = (item) => {
    const targetSpec = item.specialty || 'All';
    setSelectedSpecialty(targetSpec);
    setActiveTileId(item.id);
    if (item.query) {
      setActiveSymptomLabel(item.label);
      setSearchQuery('');
    } else {
      setActiveSymptomLabel(item.label !== targetSpec ? item.label : '');
    }
    scrollToDoctorsResults();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSpecialty('All');
    setActiveTileId('');
    setActiveSymptomLabel('');
  };

  const branchCity =
    selectedHospital?.city || selectedHospital?.name || 'Metro City';

  const doctorGuideSteps = useMemo(() => {
    const feesList = (doctors || []).map((d) => Number(d?.fees)).filter((f) => Number.isFinite(f) && f > 0);
    return buildDoctorGuideSteps({
      doctorCount: Math.max((doctors || []).length, 1),
      specialtyCount: Math.max(availableSpecialties.length, 1),
      minFee: feesList.length > 0 ? Math.min(...feesList) : 90,
      hospitalName: selectedHospital?.name || 'MediCare+ Central Hospital',
      city: branchCity
    });
  }, [doctors, availableSpecialties.length, selectedHospital?.name, branchCity]);

  return (
    <section
      id="experts-grid"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 space-y-6 sm:space-y-8"
    >
      {/* Mobile Contextual Header Bar */}
      <MobileSectionTopBar
        title="Find Doctors"
        cityLabel={branchCity}
        onBack={() => {
          dispatch(setView('patient-home'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLocationClick={() =>
          window.dispatchEvent(new CustomEvent('medicare-open-branch-selector'))
        }
      />

      {/* Desktop Hero Heading */}
      <div className="hidden lg:block text-center space-y-2.5 pt-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">
          <Building2 className="w-3 h-3" />
          <span>{selectedHospital?.name || 'MediCare+ Central Hospital'} • Medical Practitioners</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight text-slate-900 dark:text-white">
          Consult Our Top Specialists
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Browse verified physician profiles, filter by symptoms or specialization, and schedule consultation visits instantly.
        </p>
      </div>

      {/* Helper Strip */}
      <div className="max-w-2xl mx-auto w-full pt-1 lg:pt-0">
        <QuickGuideStrip
          text="Learn how to book an appointment"
          onClick={() => setIsGuideOpen(true)}
        />
      </div>

      {/* Symptom & Speciality Search Bar */}
      <div className="max-w-2xl mx-auto w-full relative">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            scrollToDoctorsResults();
          }}
          className="flex items-center w-full bg-white/90 dark:bg-[#0c101d]/90 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-full shadow-md p-1.5 sm:p-2 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20"
        >
          <div className="pl-3 pr-2 text-slate-400 dark:text-slate-500 flex items-center pointer-events-none shrink-0">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setActiveSymptomLabel('');
            }}
            placeholder="Search Symptoms / Specialities or Doctors..."
            className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none py-1.5 sm:py-2 px-1 font-medium"
            aria-label="Search symptoms, specialities, or doctors"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 sm:p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-full transition mr-1 cursor-pointer shrink-0"
              title="Clear search text"
              aria-label="Clear search text"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}

          <button
            ref={arrowBtnRef}
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-label="Filter by doctor specialization"
            aria-expanded={isDropdownOpen}
            className={`relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-all duration-200 active:scale-95 cursor-pointer shrink-0 border ${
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
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0c101d]" />
            )}
          </button>
        </form>

        {/* Specialization Dropdown */}
        {isDropdownOpen && (
          <div
            ref={dropdownRef}
            className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-2 sm:w-80 max-w-[calc(100vw-2rem)] z-50 rounded-2xl bg-white/88 dark:bg-[#0b1222]/85 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 dark:border-white/15 ring-1 ring-black/5 dark:ring-white/5 shadow-[0_22px_50px_-12px_rgba(15,23,42,0.45)] p-2 animate-in fade-in zoom-in-95 duration-200 text-left"
          >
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

            <div className="mt-1 max-h-60 overflow-y-auto space-y-0.5 pr-0.5 scrollbar-thin">
              {(!specialtySearch ||
                'all doctors'.includes(specialtySearch.toLowerCase()) ||
                'all'.includes(specialtySearch.toLowerCase())) && (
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
                        <span className="text-[10px] text-slate-400 font-normal">({count})</span>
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
      </div>

      {/* 1. Most Searched Specialities (4-Column Inline Expandable Grid) */}
      <CircularDiscoveryGrid
        title={showAllSpecialities ? 'All specialities' : 'Most searched specialities'}
        items={specialitiesWithCounts}
        selectedId={activeTileId}
        onSelect={handleQuickDiscoverySelect}
        footerButtonLabel={
          showAllSpecialities
            ? 'Show Less Specialities'
            : `View All Specialities (${ALL_DOCTOR_SPECIALITIES.length})`
        }
        onFooterClick={() => setShowAllSpecialities((prev) => !prev)}
      />

      {/* 2. Most Common Symptoms (4-Column Circular Quick-Pick) */}
      <CircularDiscoveryGrid
        title="Most common symptoms"
        subtitle="Tap a symptom to match with specialist doctors"
        items={COMMON_SYMPTOMS}
        selectedId={activeTileId}
        onSelect={handleQuickDiscoverySelect}
      />

      {/* 3. Rich 2-Column Category Cards */}
      <VisualCategoryCardsGrid
        title="Categories"
        categories={DOCTOR_CATEGORIES}
        selectedId={activeTileId}
        onSelect={(cat) => setSelectedCategorySheet(cat)}
      />

      {/* Active Filter Status Bar */}
      <div
        id="doctors-results-grid"
        className="pt-2 border-t border-slate-200/80 dark:border-white/10 scroll-mt-28 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-left">
          <div className="flex items-center flex-wrap gap-2">
            <h2 className="text-base sm:text-xl font-extrabold font-heading text-slate-900 dark:text-white">
              Available Specialists
            </h2>
            {selectedSpecialty !== 'All' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-bold">
                <span>
                  {activeSymptomLabel ? `${activeSymptomLabel} → ` : ''}
                  {selectedSpecialty}
                </span>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="hover:text-emerald-900 dark:hover:text-white p-0.5 cursor-pointer"
                  aria-label="Clear active specialty"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({filteredDoctors.length} {filteredDoctors.length === 1 ? 'doctor' : 'doctors'})
            </span>
          </div>

          {(trimmedQuery || selectedSpecialty !== 'All' || activeTileId) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Reset &amp; Show All
            </button>
          )}
        </div>

        {/* Doctors Directory Grid: Compact horizontal cards on mobile, plush cards on sm+ */}
        {loading && filteredDoctors.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-32 sm:h-80 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4 flex sm:flex-col gap-3.5 overflow-hidden"
              >
                <div className="w-20 h-24 sm:w-full sm:h-40 rounded-xl skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-2.5 py-1">
                  <div className="h-3.5 w-24 rounded-full skeleton-shimmer" />
                  <div className="h-4 w-3/4 rounded-lg skeleton-shimmer" />
                  <div className="h-3 w-full rounded-lg skeleton-shimmer" />
                  <div className="hidden sm:block h-9 w-full rounded-xl skeleton-shimmer mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredDoctors.length > 0 ? (
          <MotionStaggerGrid onceKey="public:doctors" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
            {filteredDoctors.map((doc) => {
              const docKey = doc._id || doc.id;
              return (
                <MotionStaggerItem key={docKey} layout interactive={false} className="h-full">
                  <SpotlightCard
                    layoutId={`doc-card-${docKey}`}
                    className="group bg-white/80 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden hover:border-emerald-500/50 hover:shadow-xl transition duration-300 flex sm:flex-col justify-between h-full depth-layer-1"
                  >
                    {/* Compact Mobile Row + Rich Desktop Vertical Card */}
                    <div className="flex sm:block flex-1 min-w-0 p-3 sm:p-0 gap-3.5 items-center relative z-10">
                      <div className="relative w-20 h-24 sm:w-full sm:h-48 rounded-xl sm:rounded-none overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                        <motion.img
                          layoutId={`doc-avatar-${docKey}`}
                          src={getDoctorPhoto(doc)}
                          alt={doc.name}
                          onError={(e) => {
                            e.currentTarget.src =
                              doc?.gender === 'Female'
                                ? '/doctor_female_default.jpg'
                                : '/doctor_male_default.jpg';
                          }}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-500"
                        />
                        <span className="hidden sm:flex absolute top-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300 items-center gap-1">
                          <Star className="w-3 h-3 text-amber-500 fill-current" />
                          {doc.rating}
                        </span>
                      </div>

                      <div className="sm:p-5 text-left space-y-1.5 sm:space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap justify-between items-center gap-1">
                          <motion.span
                            layoutId={`doc-spec-${docKey}`}
                            className="inline-block text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-100 dark:border-emerald-800"
                          >
                            {doc.specialty}
                          </motion.span>
                          <span className="sm:hidden inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                            <Star className="w-3 h-3 fill-current" />
                            {doc.rating}
                          </span>
                          <span className="hidden sm:inline text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                            Success: {doc.successRate}
                          </span>
                        </div>

                        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition truncate">
                          {doc.name}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {doc.bio}
                        </p>

                        <div className="pt-1.5 sm:pt-3 sm:border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                          <span>
                            <strong className="text-slate-900 dark:text-white">₹{doc.fees}</strong>/visit
                          </span>
                          <span className="hidden sm:flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                            <Calendar className="w-3.5 h-3.5" />
                            {doc.availableDays?.length || 0} Days Active
                          </span>
                          <MagneticButton
                            type="button"
                            onClick={() => dispatch(viewDoctorProfile(docKey))}
                            className="sm:hidden px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-sm transition cursor-pointer shrink-0"
                          >
                            Book
                          </MagneticButton>
                        </div>
                      </div>
                    </div>

                    <div className="hidden sm:block p-5 pt-0 relative z-10">
                      <MagneticButton
                        type="button"
                        onClick={() => dispatch(viewDoctorProfile(docKey))}
                        className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow transition duration-200 cursor-pointer"
                      >
                        Book Consultation
                      </MagneticButton>
                    </div>
                  </SpotlightCard>
                </MotionStaggerItem>
              );
            })}
          </MotionStaggerGrid>
        ) : (
          <div className="text-center py-10 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white/70 dark:bg-slate-900/60 backdrop-blur-sm space-y-4 max-w-lg mx-auto">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {branchDoctors.length === 0
                  ? `No registered doctors in ${selectedHospital?.name || 'this hospital'} yet`
                  : `No exact ${selectedSpecialty !== 'All' ? selectedSpecialty : ''} specialist listed`}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {branchDoctors.length === 0
                  ? `No doctors have been registered in ${selectedHospital?.name || 'this hospital'} yet. Onboard doctors from Hospital Admin to display them here.`
                  : `No doctors in ${selectedHospital?.name || 'this branch'} currently match that filter. View all available specialists or switch hospital branch.`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition cursor-pointer"
            >
              View All Doctors
            </button>
          </div>
        )}
      </div>

      {/* How To Book Guide Modal */}
      <QuickGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        title="How to book an appointment"
        steps={doctorGuideSteps}
        mode="doctors"
      />

      {/* Category Sub-Options & Matching Doctors Sheet */}
      <CategorySubOptionsModal
        category={selectedCategorySheet}
        onClose={() => setSelectedCategorySheet(null)}
        doctors={branchDoctors}
        matchesSpecialty={matchesSpecialtyFilter}
        getDoctorPhoto={getDoctorPhoto}
        onApplySelection={handleQuickDiscoverySelect}
        onBookDoctor={(docId) => dispatch(viewDoctorProfile(docId))}
      />
    </section>
  );
}
