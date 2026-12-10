import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { MODAL_SPRING_VARIANTS, SPRING_CRISP, EASE_CROSSFADE } from '../utils/motionSystem';
import { 
  Building2, 
  MapPin, 
  ChevronDown, 
  Search, 
  Check, 
  PlusCircle, 
  ShieldCheck, 
  Phone, 
  X,
  Activity,
  Clock,
  RefreshCw
} from 'lucide-react';
import { 
  fetchPublicHospitalsThunk, 
  setSelectedHospital, 
  fetchDoctorsThunk, 
  fetchServicesThunk,
  setView,
  triggerToast
} from '../store/slices/medicareSlice';
import { logout } from '../store/slices/authSlice';
import { reconcilePendingNoticesWithActive } from '../utils/localHospitals';
import { getRoleDisplayName, isSingleHospitalStaffSession } from '../utils/portalGuard';

export default function HospitalSelector({ 
  compact = false,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  hideTrigger = false
}) {
  const dispatch = useDispatch();
  const { publicHospitals, pendingHospitalsCount, selectedHospital, loading, currentView } = useSelector(state => state.medicare);
  const { isAuthenticated, user, role } = useSelector(state => state.auth);
  const [internalOpen, setInternalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All Campuses');
  const [pendingSwitchHospital, setPendingSwitchHospital] = useState(null);

  const isHospitalSessionLocked = isSingleHospitalStaffSession({ isAuthenticated, role, user });
  const lockedHospitalId = isHospitalSessionLocked ? String(user.hospitalId) : null;

  const isControlled = externalIsOpen !== undefined;
  const isModalOpen = isControlled ? Boolean(externalIsOpen) : internalOpen;

  const handleClose = useCallback(() => {
    setPendingSwitchHospital(null);
    if (isControlled) {
      if (externalOnClose) externalOnClose();
    } else {
      setInternalOpen(false);
    }
  }, [isControlled, externalOnClose]);

  const hospitalList = Array.isArray(publicHospitals)
    ? publicHospitals
    : (publicHospitals?.hospitals || []);

  // Keep selectedHospital aligned with a logged-in single-hospital Staff/Admin's assigned campus
  useEffect(() => {
    if (!isHospitalSessionLocked || !lockedHospitalId || hospitalList.length === 0) return;
    if (String(selectedHospital?._id || '') !== lockedHospitalId) {
      const assigned = hospitalList.find((h) => String(h?._id || '') === lockedHospitalId);
      if (assigned) {
        dispatch(setSelectedHospital(assigned));
        dispatch(fetchDoctorsThunk(assigned._id));
        dispatch(fetchServicesThunk(assigned._id));
      }
    }
  }, [isHospitalSessionLocked, lockedHospitalId, hospitalList, selectedHospital?._id, dispatch]);

  const hasHospitals = Array.isArray(publicHospitals)
    ? publicHospitals.length > 0
    : Boolean(publicHospitals?.hospitals?.length);

  useEffect(() => {
    if (!hasHospitals || isModalOpen) {
      dispatch(fetchPublicHospitalsThunk());
    }
  }, [dispatch, hasHospitals, isModalOpen]);

  // Handle Escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isModalOpen) {
        handleClose();
      }
    };
    if (isModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, handleClose]);

  const pendingNotices = isModalOpen ? reconcilePendingNoticesWithActive(hospitalList) : [];
  const totalPendingCount = Math.max(pendingHospitalsCount || 0, pendingNotices.length);

  const filteredHospitals = hospitalList.filter(hosp => {
    if (!hosp) return false;

    // Filter chip filtering
    if (activeFilter === 'Metro Hub') {
      const city = (hosp.city || '').toLowerCase();
      const name = (hosp.name || hosp.hospitalName || '').toLowerCase();
      if (!city.includes('metro') && !name.includes('central') && !city.includes('central')) {
        return false;
      }
    }

    const q = (searchQuery || '').toLowerCase();
    if (!q) return true;

    const name = (hosp.name || hosp.hospitalName || '').toLowerCase();
    const city = (hosp.city || '').toLowerCase();
    const state = (hosp.state || '').toLowerCase();
    const code = (hosp.hospitalCode || '').toLowerCase();
    return (
      name.includes(q) ||
      city.includes(q) ||
      state.includes(q) ||
      code.includes(q)
    );
  });

  const handleSelectHospital = (hospital) => {
    if (isHospitalSessionLocked && lockedHospitalId && String(hospital?._id || '') !== lockedHospitalId) {
      setPendingSwitchHospital(hospital);
      return;
    }
    dispatch(setSelectedHospital(hospital));
    dispatch(fetchDoctorsThunk(hospital._id));
    dispatch(fetchServicesThunk(hospital._id));
    handleClose();
  };

  const handleConfirmSignOutAndSwitch = () => {
    if (!pendingSwitchHospital) return;
    const target = pendingSwitchHospital;
    dispatch(logout());
    dispatch(setSelectedHospital(target));
    dispatch(fetchDoctorsThunk(target._id));
    dispatch(fetchServicesThunk(target._id));
    if (['admin-panel', 'doctor-dashboard', 'staff-dashboard', 'super-admin-dashboard'].includes(currentView)) {
      dispatch(setView('patient-home'));
    }
    dispatch(triggerToast(`Signed out and switched to ${target.name || target.hospitalName}.`, 'info'));
    handleClose();
  };

  const handleRegisterClick = () => {
    handleClose();
    dispatch(setView('hospital-registration'));
    try {
      window.history.pushState(null, '', '/hospital-registration');
    } catch (_e) {
      // safe in sandboxes
    }
  };

  const modalContent = typeof document !== 'undefined' ? (
    <AnimatePresence>
      {isModalOpen && (
        <motion.div
          key="hospital-selector-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EASE_CROSSFADE }}
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 dark:bg-slate-950/80 backdrop-blur-2xl p-3 sm:p-4 overflow-y-auto"
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-label="Select Hospital Branch"
        >
          <motion.div
            key="hospital-selector-dialog"
            variants={MODAL_SPRING_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full max-w-xl rounded-3xl bg-white/95 dark:bg-[#0c101d]/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 text-slate-900 dark:text-white shadow-2xl overflow-hidden max-h-[88vh] flex flex-col my-auto"
            onClick={e => e.stopPropagation()}
          >
        {/* Header with Glowing Squircle Icon & VisionOS Styling */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-4 sm:px-6 py-4 shrink-0 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shrink-0 shadow-lg shadow-emerald-500/25 border border-emerald-400/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-black tracking-tight text-slate-900 dark:text-white text-base sm:text-lg leading-tight">
                  Select Hospital Branch
                </h3>
                <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full shrink-0">
                  Verified
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose a verified healthcare facility or campus
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => dispatch(fetchPublicHospitalsThunk())}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
              aria-label="Refresh hospital list"
              title="Refresh hospital branches"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button 
              type="button"
              onClick={handleClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Bar & Quick Filter Chips */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-white/10 shrink-0 bg-slate-50/60 dark:bg-black/25 space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600 dark:text-emerald-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by hospital name, city, or branch code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition shadow-inner font-medium"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg transition cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {['All Campuses', 'Metro Hub', '24/7 Emergency'].map((filter) => {
              const isActive = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer shrink-0 whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/30'
                      : 'bg-white/60 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        {/* Floating Bento Hospital Cards List */}
        <div 
          className="overflow-y-auto overscroll-contain hide-scrollbar p-3.5 sm:p-4 space-y-3 flex-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {pendingSwitchHospital && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-left space-y-2.5">
              <div className="flex items-start gap-2.5 text-amber-800 dark:text-amber-200">
                <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">Sign Out Required Before Switching Hospital</p>
                  <p className="opacity-90 mt-0.5">
                    You are signed in as <strong>{getRoleDisplayName(role)}</strong> for{' '}
                    <strong>{selectedHospital?.name || user?.hospitalName || 'your assigned hospital'}</strong>.
                    Sign out first before switching to{' '}
                    <strong>{pendingSwitchHospital.name || pendingSwitchHospital.hospitalName}</strong>.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingSwitchHospital(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
                >
                  Stay Here
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSignOutAndSwitch}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold transition cursor-pointer"
                >
                  Sign Out &amp; Switch
                </button>
              </div>
            </div>
          )}
          {filteredHospitals.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Activity className="w-9 h-9 text-slate-400 dark:text-slate-600 mx-auto mb-2.5 animate-pulse" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No branches matching "{searchQuery}"
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Check for spelling or try selecting "All Campuses"
              </p>
            </div>
          ) : (
            filteredHospitals.map((hospital) => {
              const isSelected = (selectedHospital?._id && selectedHospital._id === hospital._id) || 
                                 (selectedHospital?.hospitalCode && selectedHospital.hospitalCode === hospital.hospitalCode);
              return (
                <motion.div
                  layout
                  transition={SPRING_CRISP}
                  key={hospital._id || hospital.hospitalCode}
                  onClick={() => handleSelectHospital(hospital)}
                  className={`group relative flex items-center justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-300 cursor-pointer gap-3.5 ${
                    isSelected 
                      ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-500/[0.12] ring-1 ring-emerald-500/30 shadow-md shadow-emerald-500/10' 
                      : 'border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] hover:border-emerald-500/50 hover:bg-white dark:hover:bg-white/[0.05] hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Left Hospital Squircle Icon */}
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 transition-transform group-hover:scale-105 ${
                      isSelected 
                        ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/30' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}>
                      <Building2 className="w-5 h-5" />
                    </div>

                    {/* Center: Hospital Name + Unique ID Badge + Location */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base leading-tight truncate">
                          {hospital.name || hospital.hospitalName}
                        </h4>
                        {hospital.hospitalCode && (
                          <span className="apple-mono text-[9px] px-2 py-0.5 font-bold uppercase rounded-md bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/10 shrink-0">
                            {hospital.hospitalCode}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">{hospital.city || 'Central City'}{hospital.state ? `, ${hospital.state}` : ''}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Selected Status Badge */}
                  <div className="shrink-0 self-center">
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 px-3 py-1 rounded-full text-[11px] font-bold shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Selected</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-500/10 transition border border-transparent group-hover:border-emerald-500/20">
                        {isHospitalSessionLocked ? 'Sign Out to Switch' : 'Select Campus'}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Pending Approval Banner if newly registered hospitals are waiting */}
        {totalPendingCount > 0 && (
          <div className="mx-3.5 sm:mx-4 mb-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-start gap-2 text-amber-800 dark:text-amber-300">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <div>
                <p className="font-bold">
                  {pendingNotices[0]
                    ? `${pendingNotices[0].hospitalName || pendingNotices[0].name} (${pendingNotices[0].hospitalCode}) is pending approval`
                    : `${totalPendingCount} registered hospital${totalPendingCount > 1 ? 's are' : ' is'} awaiting approval`}
                </p>
                <p className="text-[11px] opacity-80">
                  Approve in Super Admin Console to list it in active branches.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                handleClose();
                dispatch(setView('super-admin-dashboard'));
                try {
                  window.history.pushState(null, '', '/super-admin');
                } catch {
                  // safe
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-[11px] transition cursor-pointer shrink-0 self-start sm:self-center"
            >
              Approve in Super Admin
            </button>
          </div>
        )}

        {/* Footer Banner - Register Hospital Option */}
        <div className="p-4 bg-slate-50/80 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="truncate">Hospital Administrator?</span>
          </div>
          <button
            type="button"
            onClick={handleRegisterClick}
            className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 hover:underline transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Register Hospital</span>
          </button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  ) : null;

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={() => {
            if (isControlled && externalOnClose) {
              // controlled toggle
            } else {
              setInternalOpen(true);
            }
          }}
          className={`h-8 sm:h-9 flex items-center gap-1.5 sm:gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2 sm:px-2.5 transition text-left cursor-pointer group min-w-0 max-w-full whitespace-nowrap ${
            compact ? 'lg:shrink-0' : 'shrink-0'
          }`}
          title={`Selected: ${selectedHospital?.name || selectedHospital?.hospitalName || 'MediCare+ Central'}`}
        >
          <div className="flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold group-hover:scale-105 transition shrink-0 relative">
            <Building2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900 animate-pulse" />
          </div>
          <div className="leading-tight hidden xs:block min-w-0 flex-1 max-w-[115px] sm:max-w-[135px] lg:max-w-[125px] xl:max-w-[155px] 2xl:max-w-[180px] truncate">
            <div className="font-bold text-[11px] text-slate-800 dark:text-slate-200 truncate">
              {selectedHospital?.name || selectedHospital?.hospitalName || 'MediCare+ Central'}
            </div>
            <div className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium hidden sm:flex items-center gap-0.5 truncate mt-0.5">
              <MapPin className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{selectedHospital?.city || 'Central Campus'}</span>
            </div>
          </div>
          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0 group-hover:translate-y-0.5 transition" />
        </button>
      )}

      {modalContent && createPortal(modalContent, document.body)}
    </>
  );
}
