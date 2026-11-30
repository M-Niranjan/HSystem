import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchAdminStatsThunk, 
  fetchStaffThunk, 
  onboardStaffThunk, 
  pruneStaffThunk,
  clearDataError
} from '../../store/slices/dataSlice';
import MetricCard from '../../components/MetricCard';
import QuickChart from '../../components/QuickChart';
import { Users, Stethoscope, IndianRupee, CalendarCheck, Plus, Trash2, ShieldAlert, FolderHeart } from 'lucide-react';

export default function AdminDashboard({ activeTab }) {
  const dispatch = useDispatch();
  const { adminStats, staff, loading, error } = useSelector(state => state.data);

  // Form states for onboarding staff
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password');
  const [role, setRole] = useState('doctor');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('Male');

  useEffect(() => {
    dispatch(fetchAdminStatsThunk());
    dispatch(fetchStaffThunk());
    dispatch(clearDataError());
  }, [dispatch]);

  const handleOnboard = (e) => {
    e.preventDefault();
    if (!fullName || !email || !password) return;
    dispatch(onboardStaffThunk({ fullName, email, password, role, phoneNumber, gender }))
      .unwrap()
      .then(() => {
        setShowForm(false);
        // Clear
        setFullName('');
        setEmail('');
        setPassword('password');
      });
  };

  const handleDelete = (staffId) => {
    if (window.confirm('Are you sure you want to delete this staff member?')) {
      dispatch(pruneStaffThunk(staffId));
    }
  };

  const renderDashboard = () => (
    <div className="space-y-8 text-left">
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Staff Registered"
          value={adminStats?.totalStaff || 5}
          icon={Users}
          color="bg-blue-50 text-blue-600 border-blue-100"
          trend="14%"
        />
        <MetricCard
          title="Active Patients"
          value={adminStats?.totalPatients || 10}
          icon={FolderHeart}
          color="bg-teal-50 text-teal-600 border-teal-100"
          trend="21%"
        />
        <MetricCard
          title="Combined Income"
          value={`₹${adminStats?.combinedEarnings || 450}`}
          icon={IndianRupee}
          color="bg-emerald-50 text-emerald-600 border-emerald-100"
          trend="8%"
        />
        <MetricCard
          title="Master Bookings"
          value={adminStats?.totalAppointments || 4}
          icon={CalendarCheck}
          color="bg-indigo-50 text-indigo-600 border-indigo-100"
          trend="12%"
        />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QuickChart title="Ecosystem Patient Flow (Weekly Admissions)" type="bar" data={[45, 60, 32, 78, 89, 95, 110]} />
        <QuickChart title="Combined Platform Income Summary" type="line" data={[300, 420, 390, 560, 680, 890, 1020]} />
      </div>
    </div>
  );

  const renderStaff = () => (
    <div className="space-y-6 text-left">
      <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-black font-heading text-slate-800 dark:text-white uppercase tracking-wider">Staff Directory</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Add, view, and prune medical practitioners and operations staff.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Onboard Staff Member
        </button>
      </div>

      {/* Onboarding form */}
      {showForm && (
        <form onSubmit={handleOnboard} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md space-y-4 max-w-2xl animate-fade-in">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Watson"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Role *</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="doctor">Doctor</option>
                <option value="receptionist">Receptionist</option>
                <option value="pharmacist">Pharmacist</option>
                <option value="lab_technician">Lab Technician</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="watson@medicare.com"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Temporary Password *</label>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Phone Number</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 555-0188"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {error && <p className="text-xs text-rose-500 font-semibold">{error}</p>}

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-md cursor-pointer"
          >
            Confirm Onboarding & Generate Password Salt
          </button>
        </form>
      )}

      {/* Directory Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto hide-scrollbar">
          <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 uppercase text-[9px] font-black tracking-wider bg-slate-50/50 dark:bg-slate-800/40">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">System Access Role</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {staff.map(s => (
                <tr key={s._id || s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                      {s.fullName[0]}
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-800 dark:text-slate-200">{s.fullName}</p>
                      <p className="text-[10px] text-slate-400">{s.email}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${
                      s.role === 'doctor' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' :
                      s.role === 'receptionist' ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800' :
                      s.role === 'pharmacist' ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800' :
                      'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    }`}>
                      {s.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">{s.phoneNumber || 'N/A'}</td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => handleDelete(s._id || s.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition border border-transparent hover:border-rose-100 dark:hover:border-rose-900 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return activeTab === 'dashboard' ? renderDashboard() : renderStaff();
}
