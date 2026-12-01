// Persistent Hospital Notifications & Device Push Alert Helper

const STORAGE_KEY = 'medicare_notifications';

const DEFAULT_NOTIFICATIONS = [
  {
    id: 'notif_seed_1',
    title: 'ABDM Health Gateway Synchronized',
    message: 'Your electronic health records and multi-branch hospital connections are active.',
    type: 'success',
    channel: 'System',
    read: false,
    createdAt: new Date().toISOString()
  },
  {
    id: 'notif_seed_2',
    title: 'OPD & Diagnostic Desk Ready',
    message: 'Real-time consultation queue and digital lab reports are online.',
    type: 'info',
    channel: 'Clinical',
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString()
  }
];

const emitNotificationsUpdated = () => {
  try {
    window.dispatchEvent(new CustomEvent('medicare-notifications-updated'));
  } catch {
    // Ignored
  }
};

export const getNotifications = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
      return DEFAULT_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_NOTIFICATIONS;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
};

export const getUnreadNotificationCount = () =>
  getNotifications().filter((n) => !n.read).length;

export const addNotification = ({ title, message, type = 'info', channel = 'System' }) => {
  if (!title && !message) return null;
  const entry = {
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: title || 'Hospital Notification',
    message: message || '',
    type,
    channel,
    read: false,
    createdAt: new Date().toISOString()
  };

  try {
    const existing = getNotifications();
    const updated = [entry, ...existing].slice(0, 30);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    emitNotificationsUpdated();
  } catch {
    // Ignored
  }

  // Trigger browser / Android push notification when permission is granted & clinical alerts are enabled
  try {
    const alertsEnabled = localStorage.getItem('medicare_clinical_alerts') !== 'false';
    if (
      alertsEnabled &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification(entry.title, {
        body: entry.message,
        icon: '/favicon.ico',
        tag: entry.id
      });
    }
  } catch {
    // Ignored on platforms where constructor is restricted (e.g. Android WebView without SW)
  }

  return entry;
};

export const markAllNotificationsRead = () => {
  try {
    const updated = getNotifications().map((n) => ({ ...n, read: true }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    emitNotificationsUpdated();
    return updated;
  } catch {
    return [];
  }
};

export const clearAllNotifications = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    emitNotificationsUpdated();
  } catch {
    // Ignored
  }
};

export const requestNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || 'default';
  }
};

export const formatNotificationTime = (iso) => {
  if (!iso) return 'Just now';
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(iso).toLocaleDateString();
  } catch {
    return 'Recently';
  }
};
