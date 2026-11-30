import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { 
  LayoutDashboard, Users, FolderHeart, CalendarRange, 
  Stethoscope, FileText, FlaskConical, Pill, BedDouble, 
  ActivitySquare, LogOut, HeartPulse, X, ShieldAlert,
  ChevronDown, ChevronRight, Building2, ShieldCheck,
  CreditCard, Clock, Activity, AlertTriangle
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, isOpen = false, onClose = () => {} }) {
  const dispatch = useDispatch();
  const { user, role } = useSelector(state => state.auth);
  const [collapsedCategories, setCollapsedCategories] = useState({});

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when mobile sidebar drawer is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!user) return null;

  // Toggle category collapse
  const toggleCategory = (catName) => {
    setCollapsedCategories(prev => ({
      ...prev,
      [catName]: !prev[catName]
    }));
  };

  // Structured Categorized Role-Based Navigation Schema
  const getNavGroups = () => {
    const normRole = (role || '').toLowerCase();
    switch (normRole) {
      case 'admin':
      case 'hospital_admin':
        return [
          {
            category: 'Core & Dashboard',
            items: [
              { id: 'dashboard', label: 'Admin Terminal', icon: LayoutDashboard }
            ]
          },
          {
            category: 'Staff Management',
            items: [
              { id: 'staff', label: 'Staff & Doctors Directory', icon: Users }
            ]
          },
          {
            category: 'Facility & Admissions',
            items: [
              { id: 'beds', label: 'Beds, Rooms & ICU', icon: BedDouble }
            ]
          },
          {
            category: 'Clinical Departments',
            items: [
              { id: 'pharmacy', label: 'Pharmacy Stock', icon: Pill },
              { id: 'lab', label: 'Laboratory Registry', icon: FlaskConical }
            ]
          }
        ];

      case 'doctor':
        return [
          {
            category: 'Clinical Console',
            items: [
              { id: 'dashboard', label: 'Doctor Workstation', icon: LayoutDashboard }
            ]
          },
          {
            category: 'Patient Management',
            items: [
              { id: 'appointments', label: 'Live Patient Queue', icon: CalendarRange },
              { id: 'prescriptions', label: 'Write E-Prescriptions', icon: FileText }
            ]
          }
        ];

      case 'patient':
        return [
          {
            category: 'My Health Overview',
            items: [
              { id: 'dashboard', label: 'Health Overview & ABHA', icon: LayoutDashboard },
              { id: 'hospitals', label: 'Linked Hospitals', icon: HeartPulse }
            ]
          },
          {
            category: 'Medical History',
            items: [
              { id: 'history', label: 'Clinical Consultations', icon: FolderHeart },
              { id: 'prescriptions', label: 'E-Prescriptions', icon: FileText },
              { id: 'lab', label: 'Laboratory Reports', icon: FlaskConical },
              { id: 'appointments', label: 'OPD Appointments', icon: CalendarRange }
            ]
          },
          {
            category: 'Privacy & Emergency',
            items: [
              { id: 'sharing', label: 'Record Sharing Consents', icon: ActivitySquare }
            ]
          }
        ];

      case 'receptionist':
        return [
          {
            category: 'Intake & Reception',
            items: [
              { id: 'dashboard', label: 'Intake Control Desk', icon: LayoutDashboard },
              { id: 'register', label: 'Register Patient', icon: Users }
            ]
          },
          {
            category: 'Beds & Admissions',
            items: [
              { id: 'beds', label: 'Bed Allocation & Wards', icon: BedDouble }
            ]
          }
        ];

      case 'pharmacist':
        return [
          {
            category: 'Dispensary & Inventory',
            items: [
              { id: 'dashboard', label: 'Pharmacy Manager', icon: LayoutDashboard },
              { id: 'inventory', label: 'Medicine Catalog', icon: Pill }
            ]
          }
        ];

      case 'lab_technician':
        return [
          {
            category: 'Diagnostic Suite',
            items: [
              { id: 'dashboard', label: 'Testing Desk', icon: LayoutDashboard },
              { id: 'reports', label: 'Lab Reports Queue', icon: FlaskConical }
            ]
          }
        ];

      case 'emergency':
        return [
          {
            category: 'Emergency Command',
            items: [
              { id: 'dashboard', label: 'Triage Control', icon: LayoutDashboard },
              { id: 'ambulances', label: 'Ambulance Fleet Dispatch', icon: ActivitySquare },
              { id: 'beds', label: 'Resuscitation Beds', icon: BedDouble }
            ]
          }
        ];

      case 'platform_super_admin':
      case 'super_admin':
        return [
          {
            category: 'Platform Governance',
            items: [
              { id: 'dashboard', label: 'Root SaaS Console', icon: LayoutDashboard },
              { id: 'hospitals', label: 'Hospital Network', icon: Building2 },
              { id: 'subscriptions', label: 'SaaS Plans & Revenue', icon: ActivitySquare }
            ]
          }
        ];

      default:
        return [
          {
            category: 'Navigation',
            items: [
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }
            ]
          }
        ];
    }
  };

  const navGroups = getNavGroups();

  const handleLogout = () => {
    dispatch(logout());
  };

  const handleNavClick = (itemId) => {
    setActiveTab(itemId);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Backdrop Blur Overlay */}
      <div 
        className={`menu-overlay md:hidden transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden={!isOpen}
      />

      {/* Responsive Sidebar Drawer */}
      <aside 
        className={`
          fixed md:sticky top-0 left-0 z-[1000] md:z-20
          w-[300px] xs:w-72 md:w-64 max-w-[85vw] h-[100dvh] md:h-screen flex flex-col justify-between
          bg-white/98 dark:bg-slate-900/98 backdrop-blur-2xl text-slate-700 dark:text-slate-300
          border-r border-slate-200 dark:border-slate-800 shrink-0
          transition-transform duration-300 ease-out shadow-2xl md:shadow-none select-none motion-reduce:transition-none
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
        onClick={(e) => e.stopPropagation()}
        aria-label="Console Navigation Sidebar"
        aria-modal="true"
        role="dialog"
      >
        <div className="flex flex-col flex-1 min-h-0">
          
          {/* Hospital Branding Header with Mobile Close Button */}
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-extrabold text-base shadow-lg shadow-emerald-500/20 shrink-0">
                S+
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-black font-heading tracking-tight text-slate-900 dark:text-white leading-tight truncate">Smart Hospital</h1>
                <span className="apple-eyebrow text-[9px] text-emerald-600 dark:text-emerald-400 font-extrabold block">Ecosystem Console</span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="md:hidden p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Close Sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Badge Info */}
          <div className="p-3 mx-3 my-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-left flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xs shrink-0">
              {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold font-heading text-slate-900 dark:text-white truncate">{user.fullName}</h4>
              <p className="apple-eyebrow text-[9px] text-emerald-600 dark:text-emerald-400 font-black truncate">
                Role: {role || 'User'}
              </p>
            </div>
          </div>

          {/* Dynamic Categorized Navigation Links with Hidden Scrollbar */}
          <div 
            className="px-3 py-1 space-y-4 overflow-y-auto hide-scrollbar no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex-1"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {navGroups.map((group, gIdx) => {
              const isCollapsed = !!collapsedCategories[group.category];
              return (
                <div key={gIdx} className="space-y-1">
                  {/* Category Header */}
                  <button
                    type="button"
                    onClick={() => toggleCategory(group.category)}
                    className="w-full flex items-center justify-between px-2 py-1 apple-eyebrow text-[10px] text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition cursor-pointer text-left"
                  >
                    <span>{group.category}</span>
                    {isCollapsed ? (
                      <ChevronRight className="w-3 h-3 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-3 h-3 text-slate-400" />
                    )}
                  </button>

                  {/* Group Items */}
                  {!isCollapsed && (
                    <div className="space-y-0.5">
                      {group.items.map(item => {
                        const Icon = item.icon;
                        const active = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNavClick(item.id)}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-bold transition duration-150 cursor-pointer ${
                              active 
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 font-black' 
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </div>
                            {active && (
                              <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0 shadow-sm" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>

        {/* Logout button */}
        <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 bg-slate-50/30 dark:bg-slate-900/30">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-rose-50 dark:bg-slate-950/60 hover:bg-rose-100 dark:hover:bg-rose-950/20 border border-rose-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-900/50 text-xs font-bold text-rose-600 dark:text-rose-400 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="truncate">Exit System Console</span>
          </button>
        </div>

      </aside>
    </>
  );
}
