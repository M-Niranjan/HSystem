import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import {
  Menu,
  X,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Sun,
  Moon,
  LogOut,
  Building2,
  ShieldCheck,
  CheckCheck,
  Type,
  Home
} from 'lucide-react';
import { logout } from '../store/slices/authSlice';
import { triggerToast, setView } from '../store/slices/medicareSlice';
import { getApiUrl } from '../utils/api';
import { cachedGet, invalidateCache } from '../utils/requestCache';
import { getNotifications as getLocalNotifications, markAllNotificationsRead as markAllLocalRead } from '../utils/notifications';
import { applyFontSizePreset, FONT_SIZE_PRESETS, getSavedFontSizePreset } from '../utils/fontScale';
import { acquireManualScrollLock } from '../utils/scrollLock';

const API_URL = getApiUrl();

/**
 * Isolated Authenticated SaaS Dashboard Workspace Shell.
 * Keeps public website navigation completely separate from internal clinical & admin workspaces,
 * provides collapsible role sidebars, breadcrumbs, real-time notifications, theme & font controls.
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
  headerActions = null,
  children
}) {
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [fontOpen, setFontOpen] = useState(false);
  const [fontScale, setFontScale] = useState(() => getSavedFontSizePreset());
  const toolsRef = useRef(null);

  useEffect(() => {
    if (mobileOpen) {
      return acquireManualScrollLock();
    }
    return undefined;
  }, [mobileOpen]);

  // Close font/notification popovers on outside click or Escape key
  useEffect(() => {
    if (!fontOpen && !notifOpen) return undefined;
    const handleOutside = (e) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target)) {
        setFontOpen(false);
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setFontOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [fontOpen, notifOpen]);

  const loadNotifications = useCallback(async (force = false) => {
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
          `saas:notifications:${user?.hospitalId || 'default'}`,
          async () => {
            const res = await axios.get(`${API_URL}/saas/notifications`, {
              headers: {
                Authorization: `Bearer ${token}`,
                ...(user?.hospitalId ? { 'x-hospital-id': user.hospitalId } : {})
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
  }, [token, user]);

  useEffect(() => {
    loadNotifications(false);
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        loadNotifications(true);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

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

  const activeItemObj = navGroups
    .flatMap((g) => g.items || [])
    .find((it) => it.id === activeTab);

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
    dispatch(logout());
    dispatch(triggerToast(`Signed out of ${workspaceTitle}.`, 'info'));
  };

  const handleGoHome = () => {
    setMobileOpen(false);
    dispatch(setView('patient-home'));
  };

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full justify-between select-none">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
          {(!sidebarCollapsed || isMobileDrawer) && (
            <button
              type="button"
              onClick={handleGoHome}
              title="Return to MediCare+ Home Page"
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
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Building2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="truncate">{hospitalCode}</span>
            </div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{hospitalName}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email || user?.fullName}</p>
          </div>
        )}

        {/* Role Nav Groups */}
        <nav
          aria-label={`${workspaceTitle} Navigation`}
          className="flex-1 overflow-y-auto hide-scrollbar px-3 py-4 space-y-5"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {navGroups.map((group) => (
            <div key={group.category} className="space-y-1">
              {(!sidebarCollapsed || isMobileDrawer) && (
                <p className="px-2.5 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  {group.category}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        setMobileOpen(false);
                      }}
                      title={item.label}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : 'justify-between'
                      } ${
                        isActive
                          ? `${accentBadge} shadow-md font-extrabold`
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {Icon && <Icon className="w-4 h-4 shrink-0" />}
                        {(!sidebarCollapsed || isMobileDrawer) && <span className="truncate">{item.label}</span>}
                      </span>
                      {(!sidebarCollapsed || isMobileDrawer) && item.badge !== undefined && Number(item.badge) > 0 && (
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
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Navigation Footer: Back to Home + Sign Out */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/10 shrink-0 space-y-2">
        <button
          type="button"
          onClick={handleGoHome}
          title="Back to Home Page"
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
        >
          <Home className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>Home Page</span>}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-bold transition cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen shrink-0 border-r border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-2xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-30 ${
          sidebarCollapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[1000] lg:hidden bg-black/55 backdrop-blur-sm flex animate-in fade-in duration-200"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#0b1120] border-r border-slate-200 dark:border-white/10 shadow-2xl animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Workspace Header (Breadcrumbs + Tools + Notifications — NO Public Nav) */}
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

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              <span className="hidden sm:inline font-bold text-slate-400 dark:text-slate-500 truncate">
                {workspaceTitle}
              </span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-extrabold text-slate-900 dark:text-white truncate">
                {activeItemObj?.label || 'Overview'}
              </span>
            </nav>
          </div>

          {/* Right Workspace Actions */}
          <div ref={toolsRef} className="flex items-center gap-1 sm:gap-2 shrink-0">
            {headerActions}

            <button
              type="button"
              onClick={handleGoHome}
              title="Back to Home Page"
              aria-label="Back to Home Page"
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer transition shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>

            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="truncate max-w-[140px]">{hospitalCode}</span>
            </span>

            {/* Font Size Picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setFontOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                title="Display Font Size"
              >
                <Type className="w-4 h-4" />
              </button>
              {fontOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 z-50 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                  <p className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Font Size
                  </p>
                  {FONT_SIZE_PRESETS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        applyFontSizePreset(opt.id);
                        setFontScale(opt.id);
                        setFontOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        fontScale === opt.id
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="text-[10px] opacity-70">{opt.px}px</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            {setTheme && (
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                aria-label="Toggle color theme"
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
                  setFontOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="p-3 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Live Alerts ({unreadCount} unread)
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
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8">
          <div key={activeTab || 'workspace-tab'} className="tab-stage-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default memo(DashboardShell);
