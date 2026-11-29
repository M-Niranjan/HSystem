import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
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
  Activity
} from 'lucide-react';
import { 
  fetchPublicHospitalsThunk, 
  setSelectedHospital, 
  fetchDoctorsThunk, 
  fetchServicesThunk,
  setView 
} from '../store/slices/medicareSlice';

export default function HospitalSelector({ compact = false }) {
  const dispatch = useDispatch();
  const { publicHospitals, selectedHospital } = useSelector(state => state.medicare);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!publicHospitals || publicHospitals.length === 0) {
      dispatch(fetchPublicHospitalsThunk());
    }
  }, [dispatch]);

  const hospitalList = Array.isArray(publicHospitals) 
    ? publicHospitals 
    : (publicHospitals?.hospitals || []);

  const filteredHospitals = hospitalList.filter(hosp => {
    if (!hosp) return false;
    const q = (searchQuery || '').toLowerCase();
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
    dispatch(setSelectedHospital(hospital));
    dispatch(fetchDoctorsThunk(hospital._id));
    dispatch(fetchServicesThunk(hospital._id));
    setIsOpen(false);
  };

  const handleRegisterClick = () => {
    setIsOpen(false);
    dispatch(setView('hospital-registration'));
    try {
      window.history.pushState(null, '', '/hospital-registration');
    } catch (_e) {
      // safe in sandboxes
    }
  };

  return (
    <>
      {/* Selector Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="h-9 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 transition text-left cursor-pointer group shrink-0 whitespace-nowrap"
        title="Switch Hospital Branch"
      >
        <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold group-hover:scale-105 transition shrink-0">
          <Building2 className="w-3.5 h-3.5" />
        </div>
        <div className="leading-tight max-w-[85px] xs:max-w-[105px] sm:max-w-[130px] md:max-w-[155px] truncate">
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

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div 
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Select Hospital Branch</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Choose a verified healthcare facility in the network</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by hospital name, city, or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  autoFocus
                />
              </div>
            </div>

            {/* Hospital List */}
            <div className="max-h-72 overflow-y-auto p-4 space-y-2">
              {filteredHospitals.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2 animate-pulse" />
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">No active hospitals matching your search</p>
                </div>
              ) : (
                filteredHospitals.map((hospital) => {
                  const isSelected = (selectedHospital?._id === hospital._id) || (selectedHospital?.hospitalCode === hospital.hospitalCode);
                  return (
                    <div
                      key={hospital._id || hospital.hospitalCode}
                      onClick={() => handleSelectHospital(hospital)}
                      className={`flex items-center justify-between p-3.5 rounded-xl border transition cursor-pointer ${
                        isSelected 
                          ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30' 
                          : 'border-slate-200/80 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg ${
                          isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}>
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white text-xs">
                              {hospital.name || hospital.hospitalName}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 font-bold uppercase rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              {hospital.hospitalCode}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              {hospital.city}, {hospital.state || 'IN'}
                            </span>
                            {hospital.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                {hospital.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isSelected ? (
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                          >
                            Select
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Banner - Register Hospital Option */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Are you a hospital administrator?</span>
              </div>
              <button
                type="button"
                onClick={handleRegisterClick}
                className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 transition"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Register Hospital
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
