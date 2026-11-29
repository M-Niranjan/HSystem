import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { 
  LayoutDashboard, Users, FolderHeart, CalendarRange, 
  Stethoscope, FileText, FlaskConical, Pill, BedDouble, 
  ActivitySquare, LogOut, HeartPulse 
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const dispatch = useDispatch();
  const { user, role } = useSelector(state => state.auth);

  if (!user) return null;

  // Navigation schema based on roles
  const getNavItems = () => {
    switch (role) {
      case 'admin':
        return [
          { id: 'dashboard', label: 'Admin Terminal', icon: LayoutDashboard },
          { id: 'staff', label: 'Staff Directory', icon: Users },
          { id: 'beds', label: 'Beds & ICU', icon: BedDouble },
          { id: 'pharmacy', label: 'Pharmacy Stock', icon: Pill },
          { id: 'lab', label: 'Lab Registry', icon: FlaskConical }
        ];
      case 'doctor':
        return [
          { id: 'dashboard', label: 'Doctor Console', icon: LayoutDashboard },
          { id: 'appointments', label: 'Patient Queue', icon: CalendarRange },
          { id: 'prescriptions', label: 'Write Rx', icon: FileText }
        ];
      case 'patient':
        return [
          { id: 'dashboard', label: 'Health Overview', icon: LayoutDashboard },
          { id: 'hospitals', label: 'My Hospitals', icon: HeartPulse },
          { id: 'history', label: 'Medical History', icon: FolderHeart },
          { id: 'prescriptions', label: 'Prescriptions', icon: FileText },
          { id: 'lab', label: 'Lab Reports', icon: FlaskConical },
          { id: 'appointments', label: 'Appointments', icon: CalendarRange },
          { id: 'sharing', label: 'Record Sharing', icon: ActivitySquare }
        ];
      case 'receptionist':
        return [
          { id: 'dashboard', label: 'Intake Control', icon: LayoutDashboard },
          { id: 'register', label: 'Register Patient', icon: Users },
          { id: 'beds', label: 'Bed Allocation', icon: BedDouble }
        ];
      case 'pharmacist':
        return [
          { id: 'dashboard', label: 'Pharmacy Manager', icon: LayoutDashboard },
          { id: 'inventory', label: 'Medicine Catalog', icon: Pill }
        ];
      case 'lab_technician':
        return [
          { id: 'dashboard', label: 'Testing Desk', icon: LayoutDashboard },
          { id: 'reports', label: 'Lab Reports Queue', icon: FlaskConical }
        ];
      default:
        return [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }];
    }
  };

  const navItems = getNavItems();

  const handleLogout = () => {
    dispatch(logout());
  };

  return (
    <div className="w-64 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 h-screen flex flex-col justify-between border-r border-slate-200 dark:border-slate-800 shrink-0 sticky top-0 transition-colors">
      
      <div>
        {/* Hospital Branding */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white font-extrabold text-lg shadow-lg shadow-emerald-500/20">
            S+
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight text-slate-900 dark:text-white leading-tight">Smart Hospital</h1>
            <span className="text-[9px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400 font-extrabold">Ecosystem Node</span>
          </div>
        </div>

        {/* User Badge Info */}
        <div className="p-4 mx-3 my-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-left flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-sm">
            {user.fullName[0]}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.fullName}</h4>
            <p className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-black tracking-wide mt-0.5">{role}</p>
          </div>
        </div>

        {/* Dynamic Navigation Links */}
        <div className="px-3 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-bold transition duration-150 cursor-pointer ${
                  active 
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-4.5 h-4.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Logout button */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-50 dark:bg-slate-950/60 hover:bg-rose-100 dark:hover:bg-rose-950/20 border border-rose-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-900/50 text-xs font-bold text-rose-600 dark:text-rose-400 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit System Console</span>
        </button>
      </div>

    </div>
  );
}
