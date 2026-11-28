import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchReceptionistStatsThunk, 
  fetchBedsThunk,
  checkInPatientThunk, 
  checkOutPatientThunk, 
  clearDataError 
} from '../../store/slices/dataSlice';
import { registerUserThunk } from '../../store/slices/authSlice';
import MetricCard from '../../components/MetricCard';
import { BedDouble, Users, CalendarCheck, CheckCircle2, User, Phone, Mail, KeyRound, Plus, LogOut } from 'lucide-react';

export default function ReceptionistDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { receptionistStats, beds, loading, error } = useSelector(state => state.data);

  // Intake / Bed allocation form state
  const [selectedBedId, setSelectedBedId] = useState('');
  const [checkInName, setCheckInName] = useState('');

  // Register Patient form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('password');
  const [regPhone, setRegPhone] = useState('');
  const [regGender, setRegGender] = useState('Male');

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

  const handleRegisterPatient = (e) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPass) return;
    
    dispatch(registerUserThunk({
      fullName: regName,
      email: regEmail,
      password: regPass,
      phoneNumber: regPhone,
      gender: regGender,
      role: 'patient'
    })).unwrap().then(() => {
      setRegName('');
      setRegEmail('');
      setRegPass('password');
      setRegPhone('');
      alert('Patient registered successfully!');
    }).catch((err) => {
      if (err && (err.toLowerCase() === regEmail.toLowerCase() || err.toLowerCase().includes('exists') || err.toLowerCase().includes('registered'))) {
        alert(`An account is already registered with ${regEmail}.`);
      } else {
        alert(err || 'Registration failed');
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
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
        <MetricCard
          title="Hospital Appointments"
          value={receptionistStats?.totalAppointments || 0}
          icon={CalendarCheck}
          color="bg-indigo-50 text-indigo-600 border-indigo-100"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Beds Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">Rooms & Beds Directory</h3>
            <span className="text-[9px] bg-slate-100 px-2 py-0.5 rounded font-extrabold text-slate-400">Staff Tracker</span>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase text-[9px] font-black tracking-wider bg-slate-50/50">
                  <th className="py-3 px-4">Bed / Room Location</th>
                  <th className="py-3 px-4">Ward Wing</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Admitted Patient</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {beds.map(bed => (
                  <tr key={bed._id || bed.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-800">{bed.roomNumber} - {bed.bedNumber}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-500">{bed.wardName}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${
                        bed.status === 'Available' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {bed.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-slate-700">{bed.patientName || 'Empty'}</td>
                    <td className="py-3.5 px-4 text-center">
                      {bed.status === 'Occupied' && (
                        <button
                          onClick={() => handleCheckOut(bed._id || bed.id)}
                          className="p-1 px-2.5 rounded-lg border border-rose-100 bg-rose-50 text-rose-600 hover:bg-rose-100 text-[9px] font-bold uppercase tracking-wider transition"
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

        {/* Check-In form */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl space-y-6 text-left">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <BedDouble className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">Bed Admission</h3>
              <p className="text-[10px] text-slate-400 uppercase font-black font-sans">Check-in patient to bed</p>
            </div>
          </div>

          <form onSubmit={handleCheckIn} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Available Bed</label>
              <select
                value={selectedBedId}
                onChange={(e) => setSelectedBedId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                {availableBeds.map(b => (
                  <option key={b._id || b.id} value={b._id || b.id}>
                    {b.wardName} - {b.roomNumber} ({b.bedNumber})
                  </option>
                ))}
                {availableBeds.length === 0 && (
                  <option value="">No beds available in system</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Patient Full Name *</label>
              <input
                type="text"
                required
                value={checkInName}
                onChange={(e) => setCheckInName(e.target.value)}
                placeholder="Bob Smith"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={availableBeds.length === 0}
              className="w-full py-2.5 bg-slate-900 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl transition shadow-md disabled:opacity-50"
            >
              Allocate Room Bed
            </button>
          </form>
        </div>

      </div>

    </div>
  );

  const renderRegister = () => (
    <div className="space-y-6 text-left max-w-2xl">
      <div>
        <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Patient Registration Desk</h3>
        <p className="text-xs text-slate-400 mt-1">Register new patients to assign clinical booking identifiers.</p>
      </div>

      <form onSubmit={handleRegisterPatient} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder="Robert Miller"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Gender</label>
            <select
              value={regGender}
              onChange={(e) => setRegGender(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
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
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Contact Phone</label>
            <input
              type="tel"
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              placeholder="+1 555-0131"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Sandbox Password</label>
          <input
            type="text"
            required
            value={regPass}
            onChange={(e) => setRegPass(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-md"
        >
          Confirm Patient Intake Registration
        </button>
      </form>
    </div>
  );

  switch (activeTab) {
    case 'dashboard': return renderDashboard();
    case 'register': return renderRegister();
    case 'beds': return renderDashboard();
    default: return renderDashboard();
  }
}
