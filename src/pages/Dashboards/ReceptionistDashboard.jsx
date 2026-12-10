import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchReceptionistStatsThunk, 
  fetchBedsThunk,
  checkInPatientThunk, 
  checkOutPatientThunk, 
  clearDataError,
  searchGlobalPatientThunk,
  hospitalLinkPatientThunk
} from '../../store/slices/dataSlice';
import { registerUserThunk } from '../../store/slices/authSlice';
import { triggerToast, showDuplicatePopup } from '../../store/slices/medicareSlice';
import { buildDuplicateConflictPayload, isDuplicateErrorMessage } from '../../utils/duplicatePopup';
import MetricCard from '../../components/MetricCard';
import BoundedSelect from '../../components/BoundedSelect';
import { 
  BedDouble, Users, CalendarCheck, CheckCircle2, User, Phone, Mail, KeyRound, 
  Plus, LogOut, Search, ShieldCheck, Building2, UserCheck, AlertCircle, Fingerprint, 
  Activity, HeartPulse, FileText, Check, ArrowRight
} from 'lucide-react';

export default function ReceptionistDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { receptionistStats, beds, loading, error } = useSelector(state => state.data);

  // Intake / Bed allocation form state
  const [selectedBedId, setSelectedBedId] = useState('');
  const [checkInName, setCheckInName] = useState('');

  // Register Patient form state
  const [regMode, setRegMode] = useState('search_link'); // 'search_link' | 'new_patient'
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('password');
  const [regPhone, setRegPhone] = useState('');
  const [regGender, setRegGender] = useState('Male');

  // Verified Global Patient Search & Link state
  const [searchMode, setSearchMode] = useState('globalId'); // 'globalId' | 'phoneDob' | 'email' | 'abha'
  const [searchQuery, setSearchQuery] = useState('MED-PAT-0001');
  const [searchDob, setSearchDob] = useState('1992-06-15');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [linkNotes, setLinkNotes] = useState('');
  const [isLinking, setIsLinking] = useState(false);
  const [linkSuccess, setLinkSuccess] = useState(null);

  useEffect(() => {
    dispatch(fetchReceptionistStatsThunk());
    dispatch(fetchBedsThunk());
    dispatch(clearDataError());
  }, [dispatch]);

  // Set default bed allocation selection
  const availableBeds = beds.filter(b => b.status === 'Available');
  useEffect(() => {
    if (availableBeds.length > 0 && !selectedBedId) {
      setSelectedBedId(availableBeds[0]._id || availableBeds[0].id);
    }
  }, [availableBeds, selectedBedId]);

  const handleSearchGlobalPatient = async (e) => {
    e?.preventDefault();
    setIsSearching(true);
    setSearchError(null);
    setSearchResult(null);
    setLinkSuccess(null);

    const payload = {};
    if (searchMode === 'globalId') payload.globalPatientId = searchQuery.trim();
    else if (searchMode === 'abha') payload.abhaNumber = searchQuery.trim();
    else if (searchMode === 'email') payload.email = searchQuery.trim();
    else if (searchMode === 'phoneDob') {
      payload.phone = searchQuery.trim();
      payload.dateOfBirth = searchDob.trim();
    }

    try {
      const res = await dispatch(searchGlobalPatientThunk(payload)).unwrap();
      setSearchResult(res);
    } catch (err) {
      setSearchError(err || 'No patient record found matching verified credentials.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleLinkToHospital = async () => {
    if (!searchResult?.patient?.globalPatientId) return;
    setIsLinking(true);
    try {
      const res = await dispatch(hospitalLinkPatientThunk({
        globalPatientId: searchResult.patient.globalPatientId,
        notes: linkNotes || 'Enrolled via Front Desk Patient Intake'
      })).unwrap();
      setLinkSuccess(res);
      setSearchResult(prev => ({
        ...prev,
        alreadyMember: true,
        existingRegistrationNumber: res.membership?.registrationNumber
      }));
    } catch (err) {
      alert(err || 'Failed to link patient to this hospital.');
    } finally {
      setIsLinking(false);
    }
  };

  const handleRegisterPatient = (e) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPass) return;
    
    dispatch(registerUserThunk({
      fullName: regName,
      email: regEmail,
      password: regPass,
      phoneNumber: regPhone,
      gender: regGender,
      role: 'patient',
      section: 'Front Desk Patient Intake'
    })).unwrap().then(() => {
      setRegName('');
      setRegEmail('');
      setRegPass('password');
      setRegPhone('');
      dispatch(triggerToast('Patient registered successfully with Global Patient ID!', 'success'));
    }).catch((err) => {
      if (isDuplicateErrorMessage(err)) {
        dispatch(
          showDuplicatePopup(
            buildDuplicateConflictPayload({
              section: 'Front Desk Patient Intake',
              value: err.toLowerCase().includes('phone') ? regPhone : regEmail,
              message: err
            })
          )
        );
      } else {
        dispatch(triggerToast(err || 'Registration failed', 'error'));
      }
    });

  };

  const handleCheckIn = (e) => {
    e.preventDefault();
    if (!selectedBedId || !checkInName) return;

    dispatch(checkInPatientThunk({
      bedId: selectedBedId,
      patientName: checkInName
    })).unwrap().then(() => {
      setCheckInName('');
      setSelectedBedId('');
      alert('Patient checked-in to room successfully.');
    });
  };

  const handleCheckOut = (bedId) => {
    if (window.confirm('Check out this patient and release the bed?')) {
      dispatch(checkOutPatientThunk(bedId)).unwrap().then(() => {
        alert('Patient checked out. Bed released.');
      });
    }
  };

  const renderDashboard = () => (
    <div className="space-y-8 text-left">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
        <MetricCard
          title="Occupied Wards Beds"
          value={receptionistStats?.occupiedBeds || 0}
          icon={BedDouble}
          color="bg-rose-50 text-rose-600 border-rose-100"
        />
        <MetricCard
          title="Available Rooms Beds"
          value={receptionistStats?.availableBeds || 0}
          icon={CheckCircle2}
          color="bg-emerald-50 text-emerald-700 border-emerald-100"
        />
        <div className="col-span-2 sm:col-span-1">
          <MetricCard
            title="Hospital Appointments"
            value={receptionistStats?.totalAppointments || 0}
            icon={CalendarCheck}
            color="bg-indigo-50 text-indigo-600 border-indigo-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Beds Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-black font-heading text-slate-800 dark:text-white uppercase tracking-wider">Rooms & Beds Directory</h3>
            <span className="text-[9px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-extrabold text-slate-500 dark:text-slate-400">Staff Tracker</span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto hide-scrollbar">
              <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 uppercase text-[9px] font-black tracking-wider bg-slate-50/50 dark:bg-slate-800/40">
                    <th className="py-3 px-4">Bed / Room Location</th>
                    <th className="py-3 px-4">Ward Wing</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Admitted Patient</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                  {beds.map(bed => (
                    <tr key={bed._id || bed.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-200">{bed.roomNumber} - {bed.bedNumber}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-500 dark:text-slate-400">{bed.wardName}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${
                          bed.status === 'Available' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                        }`}>
                          {bed.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-700 dark:text-slate-300">{bed.patientName || 'Empty'}</td>
                      <td className="py-3.5 px-4 text-center">
                        {bed.status === 'Occupied' && (
                          <button
                            onClick={() => handleCheckOut(bed._id || bed.id)}
                            className="p-1 px-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-[9px] font-bold uppercase tracking-wider transition cursor-pointer"
                          >
                            Checkout
                          </button>
                        )}
                        {bed.status === 'Available' && (
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Check-In form */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl space-y-6 text-left">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
            <BedDouble className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-white">Bed Admission</h3>
              <p className="text-[10px] text-slate-400 uppercase font-black font-sans">Check-in patient to bed</p>
            </div>
          </div>

          <form onSubmit={handleCheckIn} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Available Bed</label>
              <BoundedSelect
                ariaLabel="Select Available Bed"
                value={selectedBedId}
                options={
                  availableBeds.length > 0
                    ? availableBeds.map((b) => ({
                        value: b._id || b.id,
                        label: `${b.wardName} - ${b.roomNumber} (${b.bedNumber})`
                      }))
                    : [{ value: '', label: 'No beds available in system', disabled: true }]
                }
                onChange={setSelectedBedId}
                accent="emerald"
                triggerClassName="py-2"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Patient Full Name *</label>
              <input
                type="text"
                required
                value={checkInName}
                onChange={(e) => setCheckInName(e.target.value)}
                placeholder="Bob Smith"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={availableBeds.length === 0}
              className="w-full py-2.5 bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition shadow-md disabled:opacity-50 cursor-pointer"
            >
              Allocate Room Bed
            </button>
          </form>
        </div>

      </div>

    </div>
  );

  const renderRegister = () => (
    <div className="space-y-6 text-left max-w-4xl">
      <div>
        <h3 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          Patient Intake & Multi-Hospital Onboarding Desk
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Search the Unified Patient Registry to link returning platform patients, or create a new global patient profile.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl w-fit border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => { setRegMode('search_link'); setSearchError(null); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            regMode === 'search_link'
              ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Search className="w-4 h-4" />
          Search & Link Global Patient
          <span className="px-1.5 py-0.5 text-[9px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 rounded font-black">RECOMMENDED</span>
        </button>
        <button
          type="button"
          onClick={() => { setRegMode('new_patient'); setSearchError(null); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            regMode === 'new_patient'
              ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Plus className="w-4 h-4" />
          New Patient Registration
        </button>
      </div>

      {regMode === 'search_link' ? (
        <div className="space-y-6">
          {/* Search Box Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">Search Verified Global Registry</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Query platform-wide patient identity using verified credentials</p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1">
                <Fingerprint className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Multi-Hospital Search
              </span>
            </div>

            {/* Search Type Tabs */}
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { id: 'globalId', label: 'Global Patient ID', ph: 'e.g. MED-PAT-0001' },
                { id: 'abha', label: 'ABHA Health Number', ph: 'e.g. 91-1234-5678-9012' },
                { id: 'phoneDob', label: 'Phone + Date of Birth', ph: 'e.g. +91 99000 11223' },
                { id: 'email', label: 'Verified Email', ph: 'e.g. rahul.sharma@example.com' }
              ].map(mode => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSearchMode(mode.id)}
                  className={`text-[11px] px-3 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                    searchMode === mode.id
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSearchGlobalPatient} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div className={searchMode === 'phoneDob' ? 'md:col-span-1' : 'md:col-span-2'}>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {searchMode === 'globalId' && 'Global Patient ID *'}
                    {searchMode === 'abha' && 'ABHA Number *'}
                    {searchMode === 'phoneDob' && 'Registered Contact Phone *'}
                    {searchMode === 'email' && 'Patient Email *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      searchMode === 'globalId' ? 'MED-PAT-0001' :
                      searchMode === 'abha' ? '91-1234-5678-9012' :
                      searchMode === 'phoneDob' ? '+91 99000 11223' : 'rahul.sharma@example.com'
                    }
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {searchMode === 'phoneDob' && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Date of Birth *</label>
                    <input
                      type="date"
                      required
                      value={searchDob}
                      onChange={(e) => setSearchDob(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <button
                    type="submit"
                    disabled={isSearching || !searchQuery}
                    className="w-full py-2.5 bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition shadow flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isSearching ? (
                      <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    Verify & Find Patient
                  </button>
                </div>
              </div>
            </form>

            {searchError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Identity lookup result: </span>
                  {searchError}
                </div>
              </div>
            )}
          </div>

          {/* Search Result Found Card */}
          {searchResult?.patient && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden animate-fadeIn">
              {/* Header */}
              <div className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-black text-lg">
                    {searchResult.patient.fullName?.charAt(0) || 'P'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-black text-base text-slate-900 dark:text-white">{searchResult.patient.fullName}</h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500 text-white dark:text-slate-950 flex items-center gap-1">
                        <Check className="w-3 h-3 stroke-[3]" /> VERIFIED PROFILE
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      Global ID: <span className="text-emerald-600 dark:text-emerald-400 font-bold">{searchResult.patient.globalPatientId}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {searchResult.alreadyMember ? (
                    <span className="px-3 py-1 rounded-xl text-xs font-black bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Already Enrolled Here
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-xl text-xs font-black bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> Requires Local Enrollment
                    </span>
                  )}
                </div>
              </div>

              {/* Patient Core Vitals & Demographics */}
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Gender & DOB</span>
                    <span className="text-xs font-black text-slate-800 dark:text-white">{searchResult.patient.gender} • {searchResult.patient.dateOfBirth}</span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Blood Group</span>
                    <span className="text-xs font-black text-rose-600 dark:text-rose-400">{searchResult.patient.bloodGroup || 'Not Specified'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Contact Phone</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{searchResult.patient.phone}</span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">ABHA Identifier</span>
                    <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">{searchResult.patient.identification?.number || 'ABHA-LINKED'}</span>
                  </div>
                </div>

                {/* Clinical Warnings / Allergies */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 rounded-2xl border border-rose-100 dark:border-rose-900/60">
                    <span className="text-[10px] font-black text-rose-700 dark:text-rose-300 uppercase tracking-wider block mb-1">Known Allergies</span>
                    <div className="flex flex-wrap gap-1.5">
                      {searchResult.patient.allergies?.length > 0 ? (
                        searchResult.patient.allergies.map((alg, i) => (
                          <span key={i} className="px-2 py-0.5 bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200 rounded font-bold text-[11px]">
                            {alg}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">No known allergies registered</span>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900/60">
                    <span className="text-[10px] font-black text-indigo-700 dark:text-indigo-300 uppercase tracking-wider block mb-1">Emergency Contact</span>
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-bold">{searchResult.patient.emergencyContact?.name || 'Contact on file'}</span>
                      <span className="text-slate-500 dark:text-slate-400 font-medium ml-2">({searchResult.patient.emergencyContact?.relationship || 'Family'})</span>
                      <p className="text-slate-600 dark:text-slate-400 font-mono text-[11px] mt-0.5">{searchResult.patient.emergencyContact?.phone || 'Emergency Phone'}</p>
                    </div>
                  </div>
                </div>

                {/* Local Hospital Enrollment Section */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  {searchResult.alreadyMember ? (
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div>
                          <h5 className="text-xs font-black text-emerald-900 dark:text-emerald-200">Patient Active In This Hospital</h5>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-mono mt-0.5">
                            Local Hospital MRN: <strong className="font-bold">{searchResult.existingRegistrationNumber || 'MCH-2026-ACTIVE'}</strong>
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700">
                        Ready for Consultation
                      </span>
                    </div>
                  ) : (
                    <div className="p-5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl space-y-4">
                      <div className="flex items-start gap-3">
                        <Building2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Enroll Patient at this Hospital Branch</h5>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                            The patient's Global Profile will be linked to this hospital, issuing a unique hospital Medical Record Number (MRN) without creating duplicate identity records.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 items-center">
                        <input
                          type="text"
                          value={linkNotes}
                          onChange={(e) => setLinkNotes(e.target.value)}
                          placeholder="Intake notes (e.g. First visit - Cardiology OPD)"
                          className="w-full sm:flex-1 px-3 py-2.5 bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handleLinkToHospital}
                          disabled={isLinking}
                          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow flex items-center justify-center gap-2 shrink-0 disabled:opacity-50 cursor-pointer"
                        >
                          {isLinking ? (
                            <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                          ) : (
                            <UserCheck className="w-4 h-4" />
                          )}
                          Verify & Generate Local MRN
                        </button>
                      </div>

                      {linkSuccess && (
                        <div className="p-3 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-xl text-emerald-900 dark:text-emerald-200 text-xs font-bold">
                          ✓ {linkSuccess.message}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* First-Time Platform Patient Registration Form */
        <form onSubmit={handleRegisterPatient} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 mb-2">
            <strong>First-time Patient Onboarding:</strong> This will register the patient across the platform and automatically assign a verified Global Patient ID (e.g. MED-PAT-XXXX) that can be accessed at any registered hospital.
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Legal Name *</label>
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Robert Miller"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Gender</label>
              <BoundedSelect
                ariaLabel="Gender"
                value={regGender}
                options={[
                  { value: 'Male', label: 'Male' },
                  { value: 'Female', label: 'Female' },
                  { value: 'Other', label: 'Other' }
                ]}
                onChange={setRegGender}
                accent="emerald"
                triggerClassName="py-2 font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="robert@example.com"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Contact Phone</label>
              <input
                type="tel"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="+91 99000 11223"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Initial Password</label>
            <input
              type="text"
              required
              value={regPass}
              onChange={(e) => setRegPass(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Global Patient Profile
          </button>
        </form>
      )}
    </div>
  );

  switch (activeTab) {
    case 'dashboard': return renderDashboard();
    case 'register':
    case 'registration':
      return renderRegister();
    case 'intake':
    case 'admissions':
    case 'beds':
      return renderDashboard();
    default: return renderDashboard();
  }
}
