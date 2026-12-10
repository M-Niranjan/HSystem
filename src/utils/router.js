/**
 * Centralized Route <-> Redux View/Tab Synchronizer
 * Preserves deep routes, browser back/forward history (popstate), and active tab across refreshes.
 */

export const PUBLIC_VIEWS = new Set([
  'patient-home',
  'patient-portal',
  'doctors',
  'doctor-profile',
  'diagnostics',
  'departments',
  'about',
  'contact',
  'hospital-registration',
  'register-hospital',
  'login',
  'register'
]);

export const DASHBOARD_VIEWS = new Set([
  'super-admin-dashboard',
  'super-admin',
  'admin-panel',
  'admin-login',
  'doctor-dashboard',
  'doctor-portal',
  'doctor-login',
  'staff-dashboard',
  'staff-portal',
  'staff-login',
  'patient-dashboard',
  'health-record',
  'my-records',
  'my-appointments'
]);

const PATH_TO_VIEW = [
  { match: /^\/super-admin(\/.*)?$/i, view: 'super-admin-dashboard' },
  { match: /^\/admin-panel(\/.*)?$/i, view: 'admin-panel' },
  { match: /^\/admin(-login)?(\/.*)?$/i, view: 'admin-panel' },
  { match: /^\/doctor-profile(\/.*)?$/i, view: 'doctor-profile' },
  { match: /^\/doctors(\/.*)?$/i, view: 'doctors' },
  { match: /^\/doctor(-dashboard|-portal|-login)?(\/.*)?$/i, view: 'doctor-dashboard' },
  { match: /^\/(diagnostics|services)(\/.*)?$/i, view: 'diagnostics' },
  { match: /^\/departments(\/.*)?$/i, view: 'departments' },
  { match: /^\/about(\/.*)?$/i, view: 'about' },
  { match: /^\/contact(\/.*)?$/i, view: 'contact' },
  { match: /^\/(hospital-registration|register-hospital)(\/.*)?$/i, view: 'hospital-registration' },
  { match: /^\/(patient-dashboard|health-record|my-records)(\/.*)?$/i, view: 'patient-dashboard' },
  { match: /^\/my-appointments(\/.*)?$/i, view: 'my-appointments' },
  { match: /^\/(staff|staff-dashboard|staff-portal|staff-login|nurse|receptionist|pharmacist|lab|radiology|accountant|hr|inventory)(\/.*)?$/i, view: 'staff-dashboard' },
  { match: /^\/login(\/.*)?$/i, view: 'login' },
  { match: /^\/register-doctor$/i, view: 'register-doctor' },
  { match: /^\/register-admin$/i, view: 'register-admin' },
  { match: /^\/register-staff$/i, view: 'register-staff' },
  { match: /^\/register(\/.*)?$/i, view: 'register' },
  { match: /^\/(patient-home|patient-portal)?$/i, view: 'patient-home' }
];

export const parseLocationToRoute = (pathname = '/', search = '') => {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const tab = params.get('tab') || '';

  for (const entry of PATH_TO_VIEW) {
    if (entry.match.test(cleanPath)) {
      return { view: entry.view, tab };
    }
  }
  return { view: 'not-found', tab: '' };
};

export const viewToPath = (view = 'patient-home', tab = '') => {
  const map = {
    'patient-home': '/',
    'patient-portal': '/',
    doctors: '/doctors',
    'doctor-profile': '/doctor-profile',
    diagnostics: '/services',
    departments: '/departments',
    about: '/about',
    contact: '/contact',
    'hospital-registration': '/hospital-registration',
    'register-hospital': '/hospital-registration',
    'patient-dashboard': '/patient-dashboard',
    'health-record': '/patient-dashboard',
    'my-records': '/patient-dashboard',
    'my-appointments': '/my-appointments',
    'doctor-dashboard': '/doctor-dashboard',
    'doctor-portal': '/doctor-dashboard',
    'doctor-login': '/doctor-dashboard',
    'staff-dashboard': '/staff-dashboard',
    'staff-portal': '/staff-dashboard',
    'staff-login': '/staff-dashboard',
    'admin-panel': '/admin-panel',
    'admin-login': '/admin-panel',
    'super-admin-dashboard': '/super-admin',
    'super-admin': '/super-admin',
    login: '/login',
    register: '/register',
    'register-doctor': '/register-doctor',
    'register-admin': '/register-admin',
    'register-staff': '/register-staff'
  };
  const base = map[view] || '/';
  if (tab && !PUBLIC_VIEWS.has(view)) {
    return `${base}?tab=${encodeURIComponent(tab)}`;
  }
  return base;
};

export const pushAppHistory = (view, tab = '') => {
  if (typeof window === 'undefined') return;
  try {
    const nextUrl = viewToPath(view, tab);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== nextUrl) {
      window.history.pushState({ view, tab }, '', nextUrl);
    }
  } catch {
    // Ignore history restrictions in embedded sandboxes
  }
};
