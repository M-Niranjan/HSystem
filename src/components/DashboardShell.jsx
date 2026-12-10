import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import axios from 'axios';
import {
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Sun,
  Moon,
  LogOut,
  Building2,
  ShieldCheck,
  CheckCheck,
  Home,
  User,
  Settings,
  KeyRound,
  Lock,
  Search,
  ArrowLeftRight
} from 'lucide-react';
import { logout } from '../store/slices/authSlice';
import { triggerToast, setView } from '../store/slices/medicareSlice';
import { getApiUrl } from '../utils/api';
import { cachedGet, invalidateCache } from '../utils/requestCache';
import { getNotifications as getLocalNotifications, markAllNotificationsRead as markAllLocalRead } from '../utils/notifications';
import { acquireManualScrollLock } from '../utils/scrollLock';
import {
  SETTINGS_NAV_ITEM,
  filterNavGroupsByEntitlements,
  findActiveNavTrail
} from '../config/navigationConfig';
import { loadUserPreferences } from '../utils/themeManager';
import { translate } from '../utils/i18n';
import {
  SPRING_CRISP,
  SPRING_FLUID,
  POPOVER_VARIANTS,
  TAB_CROSSFADE_VARIANTS
} from '../utils/motionSystem';
import { MotionReveal } from './MotionPrimitives';
import HospitalSelector from './HospitalSelector';
import LockScreenOverlay from './LockScreenOverlay';

const API_URL = getApiUrl();

/**
 * Isolated Authenticated SaaS Dashboard Workspace Shell.
 * Keeps public website navigation strictly separated from internal clinical & admin consoles,
 * enforces subscription entitlements, provides collapsible role submenus, breadcrumbs,
 * and standard common header controls (Notifications, Profile, Account Settings, Change Password,
 * Theme, Help & Support, Logout, and conditional Multi-Hospital / Multi-Role switchers).
 */
function DashboardShell({
  workspaceTitle = 'Workspace Console',
  roleLabel = 'User',
  hospitalName = 'MediCare+ Central Hospital',
  hospitalCode = 'MED-001',
  navGroups = [],
  activeTab,
  onSelectTab,
  accent = 'emerald',
  theme = 'dark',
  setTheme,
  subscriptionPlan = null,
  headerActions = null,
  children
}) {
  const dispatch = useDispatch();
  const { user, role, token } = useSelector((state) => state.auth);
  const { selectedHospital } = useSelector((state) => state.medicare || {});

  const [userPrefs, setUserPrefs] = useState(() => loadUserPreferences(user));
  const lang = userPrefs?.regional?.language || 'en';
  const t = useCallback((k) => translate(k, lang), [lang]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => loadUserPreferences(user)?.appearance?.sidebarDefault === 'collapsed'
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [lockScreenOpen, setLockScreenOpen] = useState(false);
  const [portalSwitchOpen, setPortalSwitchOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState({});
  const [expandedSubmenus, setExpandedSubmenus] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [collapsedTooltip, setCollapsedTooltip] = useState(null);
  const [tabDirection, setTabDirection] = useState(1);
  const toolsRef = useRef(null);
  const searchRef = useRef(null);
  const prevTabRef = useRef(activeTab);

  useEffect(() => {
    const syncPrefs = (e) => {
      const next = e?.detail || loadUserPreferences(user);
      setUserPrefs(next);
      if (next?.appearance?.sidebarDefault) {
        setSidebarCollapsed(next.appearance.sidebarDefault === 'collapsed');
      }
    };
    window.addEventListener('medicare-preferences-changed', syncPrefs);
    return () => window.removeEventListener('medicare-preferences-changed', syncPrefs);
  }, [user]);

  const normRole = String(role || user?.role || '').toLowerCase();
  const isSuperAdmin = normRole === 'platform_super_admin' || normRole === 'super_admin';
  const canSwitchHospitals = Boolean(
    isSuperAdmin || (Array.isArray(user?.authorizedHospitals) && user.authorizedHospitals.length > 1)
  );
  const canSwitchPortals = Boolean(
    isSuperAdmin || (Array.isArray(user?.roles) && user.roles.length > 1) || user?.canSwitchPortals
  );

  const resolvedPlan =
    subscriptionPlan ||
    (isSuperAdmin ? 'ENTERPRISE' : selectedHospital?.subscriptionPlan || user?.subscriptionPlan || 'ENTERPRISE');

  const visibleNavGroups = isSuperAdmin
    ? navGroups
    : filterNavGroupsByEntitlements(navGroups, resolvedPlan);

  const { parentItem, activeItem: activeItemObj } = findActiveNavTrail(visibleNavGroups, activeTab);

  // Compute direction-aware tab animation offset when activeTab changes
  useEffect(() => {
    const prev = prevTabRef.current;
    prevTabRef.current = activeTab;
    if (!prev || prev === activeTab) return;
    const flatIds = [];
    visibleNavGroups.forEach((g) => {
      (g.items || []).forEach((it) => {
        flatIds.push(it.id);
        if (Array.isArray(it.children)) {
          it.children.forEach((c) => flatIds.push(c.id));
        }
      });
    });
    flatIds.push('settings');
    const prevIdx = flatIds.indexOf(prev);
    const nextIdx = flatIds.indexOf(activeTab);
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      setTabDirection(nextIdx > prevIdx ? 1 : -1);
    } else {
      setTabDirection(1);
    }
  }, [activeTab, visibleNavGroups]);

  // Sync page title cleanly with active workspace route
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = `${activeItemObj?.label || 'Dashboard'} • ${workspaceTitle} | MediCare+`;
    }
  }, [activeItemObj?.label, workspaceTitle]);

  useEffect(() => {
    if (mobileOpen || portalSwitchOpen || lockScreenOpen) {
      return acquireManualScrollLock();
    }
    return undefined;
  }, [mobileOpen, portalSwitchOpen, lockScreenOpen]);

  // Close popovers on outside click or Escape key
  useEffect(() => {
    if (!notifOpen && !profileMenuOpen && !portalSwitchOpen && !searchFocused) return undefined;
    const handleOutside = (e) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target)) {
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setPortalSwitchOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setPortalSwitchOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen, profileMenuOpen, portalSwitchOpen, searchFocused]);

  const navigateToSettingsSection = (sectionId = 'profile') => {
    try {
      sessionStorage.setItem('medicare_next_settings_section', sectionId);
    } catch {
      // Ignore storage restrictions
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('medicare-settings-section', { detail: sectionId }));
    }
    setProfileMenuOpen(false);
    setMobileOpen(false);
    onSelectTab('settings');
  };

  // Authorized Global Search (filters ONLY visible role-authorized navigation modules)
  const searchableModules = [];
  visibleNavGroups.forEach((g) => {
    (g.items || []).forEach((item) => {
      searchableModules.push({ id: item.id, label: item.label, category: g.category });
      if (Array.isArray(item.children)) {
        item.children.forEach((c) =>
          searchableModules.push({ id: c.id, label: `${item.label} • ${c.label}`, category: g.category })
        );
      }
    });
  });
  searchableModules.push({ id: 'settings', label: t('settings'), category: 'Preferences' });
  const searchQuery = globalSearch.trim().toLowerCase();
  const searchResults = searchQuery
    ? searchableModules.filter(
        (m) => m.label.toLowerCase().includes(searchQuery) || m.category.toLowerCase().includes(searchQuery)
      )
    : searchableModules.slice(0, 6);

  const rawHospitalId = user?.hospitalId || '';
  const hospitalIdKey = rawHospitalId || 'default';

  useEffect(() => {
    const loadNotifications = async (force = false) => {
      const localItems = getLocalNotifications().map((n) => ({
        _id: n.id,
        message: n.title ? `${n.title}: ${n.message}` : n.message,
        type: n.type || 'info',
        readStatus: Boolean(n.read),
        createdAt: n.createdAt || n.timestamp
      }));

      if (token) {
        try {
          const serverItems = await cachedGet(
            `saas:notifications:${hospitalIdKey}`,
            async () => {
              const res = await axios.get(`${API_URL}/saas/notifications`, {
                headers: {
                  Authorization: `Bearer ${token}`,
                  ...(rawHospitalId ? { 'x-hospital-id': rawHospitalId } : {})
                }
              });
              return Array.isArray(res.data) ? res.data : [];
            },
            { ttlMs: 12000, force }
          );
          setNotifications([...serverItems, ...localItems].slice(0, 25));
          return;
        } catch {
          // Fallback to local notifications seamlessly
        }
      }
      setNotifications(localItems.slice(0, 20));
    };

    loadNotifications(false);
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        loadNotifications(true);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [token, hospitalIdKey, rawHospitalId]);

  const unreadCount = notifications.filter((n) => !n.readStatus).length;

  const handleMarkRead = async (item) => {
    setNotifications((prev) =>
      prev.map((n) => ((n._id || n.id) === (item._id || item.id) ? { ...n, readStatus: true } : n))
    );
    invalidateCache('saas:notifications:');
    if (token && item._id && !String(item._id).startsWith('notif_')) {
      try {
        await axios.put(
          `${API_URL}/saas/notifications/${item._id}/read`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
              ...(user?.hospitalId ? { 'x-hospital-id': user.hospitalId } : {})
            }
          }
        );
      } catch {
        // Ignore offline error
      }
    }
  };

  const handleMarkAllRead = () => {
    markAllLocalRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, readStatus: true })));
  };

  const accentBadge =
    accent === 'sky'
      ? 'bg-sky-600 text-white shadow-sky-600/25'
      : accent === 'blue'
      ? 'bg-blue-600 text-white shadow-blue-600/25'
      : accent === 'teal'
      ? 'bg-teal-600 text-white shadow-teal-600/25'
      : accent === 'indigo'
      ? 'bg-indigo-600 text-white shadow-indigo-600/25'
      : 'bg-emerald-600 text-white shadow-emerald-600/25';

  const handleSignOut = () => {
    setProfileMenuOpen(false);
    setMobileOpen(false);
    dispatch(logout());
    dispatch(triggerToast(`Signed out of ${workspaceTitle}.`, 'info'));
  };

  const handleGoHome = () => {
    setMobileOpen(false);
    dispatch(setView('patient-home'));
  };

  const toggleCategory = (cat) => {
    setCollapsedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const toggleSubmenu = (itemId, currentlyOpen) => {
    setExpandedSubmenus((prev) => ({ ...prev, [itemId]: !currentlyOpen }));
  };

  const userInitial = (user?.fullName || user?.name || user?.email || 'U')[0].toUpperCase();

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full justify-between select-none">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
          {(!sidebarCollapsed || isMobileDrawer) && (
            <button
              type="button"
              onClick={handleGoHome}
              title="Return to MediCare+ Public Home"
              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
            >
              <div className={`w-9 h-9 rounded-xl ${accentBadge} flex items-center justify-center font-black text-sm shadow-md shrink-0 group-hover:scale-105 transition-transform`}>
                M+
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black font-heading text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  MediCare+ SaaS
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {roleLabel}
                </p>
              </div>
            </button>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="p-2 rounded-xl border border-slate-200/80 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer mx-auto"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Assigned Tenant Card */}
        {(!sidebarCollapsed || isMobileDrawer) && (
          <div className="mx-3 mt-3 p-3 rounded-2xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-1">
            <div className="flex items-center justify-between gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5 min-w-0">
                <Building2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">{hospitalCode}</span>
              </span>
              {!isSuperAdmin && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 text-[9px] font-black shrink-0">
                  {resolvedPlan}
                </span>
              )}
            </div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{hospitalName}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email || user?.fullName}</p>
          </div>
        )}

        {/* Role Nav Groups with Collapsible Categories & Submenus */}
        <nav
          aria-label={`${workspaceTitle} Navigation`}
          className="flex-1 overflow-y-auto hide-scrollbar px-3 py-4 space-y-4"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {visibleNavGroups.map((group) => {
            const groupContainsActive = (group.items || []).some(
              (item) => item.id === activeTab || (item.children || []).some((c) => c.id === activeTab)
            );
            const isCategoryExpanded = groupContainsActive || !collapsedCategories[group.category];

            return (
              <div key={group.category} className="space-y-1">
                {(!sidebarCollapsed || isMobileDrawer) && (
                  <button
                    type="button"
                    onClick={() => toggleCategory(group.category)}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition cursor-pointer"
                  >
                    <span className="truncate">{group.category}</span>
                    <ChevronDown
                      className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
                        isCategoryExpanded ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </button>
                )}

                <MotionReveal open={isCategoryExpanded}>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                      const hasActiveChild = hasChildren && item.children.some((c) => c.id === activeTab);
                      const isActive = activeTab === item.id || hasActiveChild;
                      const isSubmenuOpen = hasActiveChild || Boolean(expandedSubmenus[item.id]);

                      return (
                        <div key={item.id} className="space-y-0.5">
                          <motion.button
                            type="button"
                            whileHover={!isActive ? { x: sidebarCollapsed && !isMobileDrawer ? 0 : 2 } : undefined}
                            whileTap={{ scale: 0.98 }}
                            transition={SPRING_CRISP}
                            onMouseEnter={(e) => {
                              if (sidebarCollapsed && !isMobileDrawer) {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setCollapsedTooltip({ label: item.label, top: rect.top + rect.height / 2, left: rect.right + 10 });
                              }
                            }}
                            onMouseLeave={() => setCollapsedTooltip(null)}
                            onFocus={(e) => {
                              if (sidebarCollapsed && !isMobileDrawer) {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setCollapsedTooltip({ label: item.label, top: rect.top + rect.height / 2, left: rect.right + 10 });
                              }
                            }}
                            onBlur={() => setCollapsedTooltip(null)}
                            onClick={() => {
                              setCollapsedTooltip(null);
                              if (hasChildren) {
                                if (!isSubmenuOpen) {
                                  toggleSubmenu(item.id, false);
                                  onSelectTab(item.id);
                                } else {
                                  toggleSubmenu(item.id, true);
                                }
                              } else {
                                onSelectTab(item.id);
                                setMobileOpen(false);
                              }
                            }}
                            title={sidebarCollapsed && !isMobileDrawer ? item.label : undefined}
                            className={`relative w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : 'justify-between'
                            } ${
                              isActive
                                ? 'text-white font-extrabold'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.06]'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId={`active-nav-pill-${workspaceTitle}`}
                                transition={SPRING_CRISP}
                                aria-hidden="true"
                                className={`absolute inset-0 rounded-xl ${accentBadge} shadow-md`}
                              />
                            )}
                            <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                              {Icon && <Icon className="w-4 h-4 shrink-0" />}
                              {(!sidebarCollapsed || isMobileDrawer) && <span className="truncate">{item.label}</span>}
                            </span>
                            {(!sidebarCollapsed || isMobileDrawer) && (
                              <span className="relative z-10 flex items-center gap-1 shrink-0">
                                {item.badge !== undefined && Number(item.badge) > 0 && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                                      isActive
                                        ? 'bg-white/25 text-white'
                                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                                {hasChildren && (
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                      isSubmenuOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                )}
                              </span>
                            )}
                          </motion.button>

                          <MotionReveal open={hasChildren && isSubmenuOpen && (!sidebarCollapsed || isMobileDrawer)}>
                            <div className="ml-6 pl-3 border-l border-slate-200/90 dark:border-white/10 space-y-0.5 py-0.5">
                              {(item.children || []).map((child) => {
                                const childActive = activeTab === child.id;
                                return (
                                  <button
                                    key={child.id}
                                    type="button"
                                    onClick={() => {
                                      onSelectTab(child.id);
                                      setMobileOpen(false);
                                    }}
                                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                      childActive
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                                    }`}
                                  >
                                    {child.label}
                                  </button>
                                );
                              })}
                            </div>
                          </MotionReveal>
                        </div>
                      );
                    })}
                  </div>
                </MotionReveal>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Pinned Bottom Navigation: Settings + Home Page + Sign Out */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/10 shrink-0 space-y-2">
        <motion.button
          type="button"
          whileHover={activeTab !== 'settings' ? { x: sidebarCollapsed && !isMobileDrawer ? 0 : 2 } : undefined}
          whileTap={{ scale: 0.98 }}
          transition={SPRING_CRISP}
          onMouseEnter={(e) => {
            if (sidebarCollapsed && !isMobileDrawer) {
              const rect = e.currentTarget.getBoundingClientRect();
              setCollapsedTooltip({ label: t('settings'), top: rect.top + rect.height / 2, left: rect.right + 10 });
            }
          }}
          onMouseLeave={() => setCollapsedTooltip(null)}
          onClick={() => {
            setCollapsedTooltip(null);
            onSelectTab('settings');
            setMobileOpen(false);
          }}
          title={sidebarCollapsed && !isMobileDrawer ? t('settings') : undefined}
          className={`relative w-full flex items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : 'justify-start'
          } ${
            activeTab === 'settings'
              ? 'text-white font-extrabold'
              : 'bg-slate-100/80 dark:bg-white/[0.04] hover:bg-slate-200/80 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
          }`}
        >
          {activeTab === 'settings' && (
            <motion.span
              layoutId={`active-nav-pill-${workspaceTitle}`}
              transition={SPRING_CRISP}
              aria-hidden="true"
              className={`absolute inset-0 rounded-xl ${accentBadge} shadow-md`}
            />
          )}
          <SETTINGS_NAV_ITEM.icon className="relative z-10 w-4 h-4 shrink-0" />
          {(!sidebarCollapsed || isMobileDrawer) && <span className="relative z-10">{t('settings')}</span>}
        </motion.button>

        <button
          type="button"
          onClick={handleGoHome}
          title={t('homePage')}
          className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer ${
            sidebarCollapsed && !isMobileDrawer ? 'px-2' : ''
          }`}
        >
          <Home className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>{t('homePage')}</span>}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          title={t('logout')}
          className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold transition cursor-pointer ${
            sidebarCollapsed && !isMobileDrawer ? 'px-2' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>{t('logout')}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Collapsible Sidebar (Spring Width Transition) */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 74 : 256 }}
        transition={SPRING_FLUID}
        className="hidden lg:flex flex-col sticky top-0 h-screen shrink-0 border-r border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-2xl z-30 overflow-hidden"
      >
        {renderSidebarContent(false)}
      </motion.aside>

      {/* Spring Floating Tooltip for Collapsed Sidebar Icons */}
      <AnimatePresence>
        {collapsedTooltip && sidebarCollapsed && (
          <motion.div
            key={collapsedTooltip.label}
            initial={{ opacity: 0, x: -6, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -4, scale: 0.96 }}
            transition={SPRING_CRISP}
            style={{ top: collapsedTooltip.top, left: collapsedTooltip.left, transform: 'translateY(-50%)' }}
            role="tooltip"
            className="hidden lg:block fixed z-[900] pointer-events-none px-3 py-1.5 rounded-xl bg-slate-900/95 dark:bg-slate-800/95 text-white text-[11px] font-bold whitespace-nowrap shadow-xl border border-white/15 backdrop-blur-md"
          >
            {collapsedTooltip.label}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gesture-Enabled Spring Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[1000] lg:hidden bg-black/55 backdrop-blur-sm flex"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={SPRING_FLUID}
              drag="x"
              dragConstraints={{ left: -280, right: 0 }}
              dragElastic={0.08}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -320) {
                  setMobileOpen(false);
                }
              }}
              className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#0b1120] border-r border-slate-200 dark:border-white/10 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Common Header (Logo + Dashboard Name + Hospital Name + Sidebar Toggle + Authorized Search + Controls) */}
        <header className="sticky top-0 z-30 h-16 px-2.5 sm:px-6 border-b border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#070b14]/90 backdrop-blur-xl flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
              aria-label="Open workspace navigation"
            >
              <Menu className="w-4 h-4" />
            </button>

            {sidebarCollapsed && (
              <button
                type="button"
                onClick={handleGoHome}
                className={`hidden lg:flex w-8 h-8 rounded-xl ${accentBadge} items-center justify-center font-black text-xs shadow-sm shrink-0 cursor-pointer`}
                title="MediCare+"
              >
                M+
              </button>
            )}

            {/* Dashboard Identity & Hierarchical Breadcrumbs */}
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
                <span className="hidden md:inline font-bold text-slate-400 dark:text-slate-500 truncate">
                  {workspaceTitle}
                </span>
                {parentItem && (
                  <>
                    <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="hidden sm:inline font-bold text-slate-500 dark:text-slate-400 truncate">
                      {parentItem.label}
                    </span>
                  </>
                )}
                <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-extrabold text-slate-900 dark:text-white truncate">
                  {activeTab === 'settings' ? t('settings') : activeItemObj?.label || t('dashboard')}
                </span>
              </nav>
              <p className="hidden sm:block text-[10px] font-bold text-slate-400 truncate">
                {hospitalName}
              </p>
            </div>
          </div>

          {/* Authorized Global Module Search */}
          <div ref={searchRef} className="hidden md:block relative w-56 lg:w-72 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={t('searchPlaceholder')}
              aria-label="Authorized workspace search"
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <AnimatePresence>
              {searchFocused && searchResults.length > 0 && (
                <motion.div
                  variants={POPOVER_VARIANTS}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5 max-h-64 overflow-y-auto"
                >
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(res.id);
                        setGlobalSearch('');
                        setSearchFocused(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between gap-2 text-xs cursor-pointer"
                    >
                      <span className="font-bold text-slate-800 dark:text-white truncate">{res.label}</span>
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">{res.category}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Common Header Controls */}
          <div ref={toolsRef} className="flex items-center gap-1 sm:gap-2 shrink-0">
            {headerActions}

            {/* Conditional Hospital Selector (Multi-hospital authorized users only) */}
            {canSwitchHospitals && (
              <div className="hidden sm:block">
                <HospitalSelector compact />
              </div>
            )}

            {/* Conditional Portal Switcher (Multi-role authorized users only) */}
            {canSwitchPortals && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setPortalSwitchOpen((o) => !o);
                    setNotifOpen(false);
                    setProfileMenuOpen(false);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                  title="Switch Authorized Console"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Portals</span>
                </button>
                <AnimatePresence>
                  {portalSwitchOpen && (
                    <motion.div
                      variants={POPOVER_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 z-50 space-y-1"
                    >
                    <p className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Switch Workspace
                    </p>
                    {[
                      { view: 'super-admin-dashboard', label: 'SaaS Super Admin' },
                      { view: 'admin-panel', label: 'Hospital Admin Console' },
                      { view: 'doctor-dashboard', label: 'Doctor Workstation' },
                      { view: 'staff-dashboard', label: 'Staff Care Portal' }
                    ].map((p) => (
                      <button
                        key={p.view}
                        type="button"
                        onClick={() => {
                          setPortalSwitchOpen(false);
                          dispatch(setView(p.view));
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Theme Toggle */}
            {setTheme && (
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                aria-label="Toggle Light/Dark Mode"
                title="Toggle Light/Dark Mode"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
              </button>
            )}

            {/* Notifications Center */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileMenuOpen(false);
                  setPortalSwitchOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    variants={POPOVER_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden z-50"
                  >
                  <div className="p-3 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark all read</span>
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-center text-xs text-slate-400">No active notifications.</p>
                    ) : (
                      notifications.map((n, idx) => (
                        <button
                          key={n._id || n.id || idx}
                          type="button"
                          onClick={() => handleMarkRead(n)}
                          className={`w-full text-left p-3 text-xs transition cursor-pointer ${
                            n.readStatus
                              ? 'opacity-65 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                              : 'bg-emerald-500/[0.06] hover:bg-emerald-500/12'
                          }`}
                        >
                          <p className="font-semibold text-slate-800 dark:text-slate-100 leading-snug">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Just now'}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Common Profile & Account Dropdown (My Profile, Account Settings, Change Password, Help & Support, Logout) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((o) => !o);
                  setNotifOpen(false);
                  setPortalSwitchOpen(false);
                }}
                className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                aria-label="Account Menu"
              >
                <div className={`w-7 h-7 rounded-lg ${accentBadge} flex items-center justify-center text-xs font-black shrink-0`}>
                  {userInitial}
                </div>
                <div className="hidden xl:block text-left leading-tight max-w-[100px]">
                  <p className="text-[11px] font-bold text-slate-800 dark:text-white truncate">{user?.fullName || roleLabel}</p>
                  <p className="text-[9px] font-bold uppercase text-slate-400 truncate">{roleLabel}</p>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${profileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    variants={POPOVER_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl p-2 z-50 space-y-1 text-left"
                  >
                  <div className="px-3 py-2 border-b border-slate-200/80 dark:border-white/10">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{user?.fullName || roleLabel}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email || ''}</p>
                    <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" /> {hospitalCode}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateToSettingsSection('profile')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition"
                  >
                    <User className="w-4 h-4 text-emerald-500" /> {t('myProfile')}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateToSettingsSection('appearance')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition"
                  >
                    <Settings className="w-4 h-4 text-sky-500" /> {t('settings')}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateToSettingsSection('security')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition"
                  >
                    <KeyRound className="w-4 h-4 text-indigo-500" /> {t('changePassword')}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setLockScreenOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition"
                  >
                    <Lock className="w-4 h-4 text-amber-500" /> {t('lockScreen')}
                  </button>

                  <div className="h-px bg-slate-200/80 dark:bg-white/10 my-1" />

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition"
                  >
                    <LogOut className="w-4 h-4" /> {t('logout')}
                  </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Workspace Body with Direction-Aware Spring Crossfade */}
        <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8">
          <AnimatePresence mode="wait" custom={tabDirection} initial={false}>
            <motion.div
              key={activeTab || 'workspace-tab'}
              custom={tabDirection}
              variants={TAB_CROSSFADE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <LockScreenOverlay
        isOpen={lockScreenOpen}
        user={user}
        roleLabel={roleLabel}
        onUnlock={() => setLockScreenOpen(false)}
        onSignOut={() => {
          setLockScreenOpen(false);
          handleSignOut();
        }}
      />
    </div>
  );
}

export default memo(DashboardShell);
