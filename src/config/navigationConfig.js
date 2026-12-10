import {
  Activity,
  AlertTriangle,
  BarChart3,
  BedDouble,
  Building,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  DollarSign,
  FileText,
  FlaskConical,
  HeartPulse,
  History,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Package,
  Pill,
  Plus,
  Receipt,
  ScanLine,
  Server,
  Settings,
  ShieldCheck,
  Stethoscope,
  Truck,
  UserCheck,
  UserPlus,
  Users
} from 'lucide-react';

// =============================================================================
// SUBSCRIPTION ENTITLEMENT TIERS
// =============================================================================
export const PLAN_RANK = {
  BASIC: 1,
  PROFESSIONAL: 2,
  ENTERPRISE: 3
};

export const hasSubscriptionEntitlement = (hospitalPlan = 'ENTERPRISE', requiredPlan = 'BASIC') => {
  const activeRank = PLAN_RANK[String(hospitalPlan || 'ENTERPRISE').toUpperCase()] || 3;
  const neededRank = PLAN_RANK[String(requiredPlan || 'BASIC').toUpperCase()] || 1;
  return activeRank >= neededRank;
};

export const SETTINGS_NAV_ITEM = {
  id: 'settings',
  label: 'Settings',
  icon: Settings
};

// =============================================================================
// 1. PUBLIC HOSPITAL WEBSITE NAVIGATION
// =============================================================================
export const PUBLIC_NAV_ITEMS = [
  { id: 'home', label: 'Home', view: 'patient-home' },
  { id: 'doctors', label: 'Doctors', view: 'doctors' },
  { id: 'departments', label: 'Departments', view: 'departments' },
  { id: 'services', label: 'Services', view: 'diagnostics' },
  { id: 'appointments', label: 'Book Appointment', view: 'appointments' },
  { id: 'about', label: 'About Us', view: 'about' },
  { id: 'contact', label: 'Contact Us', view: 'contact' }
];

// =============================================================================
// 2. SAAS SUPER ADMIN DASHBOARD (10 scrollable + pinned Settings = 11)
// =============================================================================
export const buildSuperAdminNavGroups = ({ pendingCount = 0 } = {}) => [
  {
    category: 'Platform Control',
    defaultOpen: true,
    items: [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'health', label: 'System Health', icon: Server }
    ]
  },
  {
    category: 'Hospitals & Subscriptions',
    defaultOpen: true,
    items: [
      { id: 'hospitals', label: 'Hospital Management', icon: Building2 },
      { id: 'approvals', label: 'Registration Approvals', icon: CheckCircle2, badge: pendingCount },
      { id: 'plans', label: 'Subscription Plans', icon: ClipboardCheck },
      { id: 'revenue', label: 'Revenue & Billing', icon: DollarSign }
    ]
  },
  {
    category: 'Governance & Support',
    defaultOpen: true,
    items: [
      { id: 'users', label: 'Platform Users', icon: Users },
      { id: 'audit', label: 'Audit Logs', icon: FileText },
      { id: 'tickets', label: 'Support', icon: LifeBuoy }
    ]
  }
];

// =============================================================================
// 3. HOSPITAL ADMIN DASHBOARD (14 grouped + pinned Settings = 15)
// =============================================================================
export const buildHospitalAdminNavGroups = ({ unreadInbox = 0 } = {}) => [
  {
    category: 'Hospital Command',
    defaultOpen: true,
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'doctors', label: 'Doctors', icon: Stethoscope },
      { id: 'patients', label: 'Patients', icon: UserCheck },
      { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
      { id: 'departments', label: 'Departments', icon: Building },
      { id: 'staff', label: 'Staff Management', icon: Users }
    ]
  },
  {
    category: 'Inpatient, Pharmacy & Diagnostics',
    defaultOpen: true,
    items: [
      { id: 'admissions', label: 'Admissions & Discharge', icon: UserPlus },
      { id: 'beds', label: 'Beds & Wards', icon: BedDouble },
      { id: 'pharmacy', label: 'Pharmacy', icon: Pill },
      { id: 'lab', label: 'Laboratory', icon: FlaskConical },
      { id: 'radiology', label: 'Radiology', icon: ScanLine, minPlan: 'PROFESSIONAL' }
    ]
  },
  {
    category: 'Finance, Supply & Insights',
    defaultOpen: true,
    items: [
      { id: 'billing', label: 'Billing & Insurance', icon: CreditCard },
      { id: 'inventory', label: 'Inventory', icon: Package, minPlan: 'PROFESSIONAL' },
      { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, badge: unreadInbox > 0 ? unreadInbox : undefined }
    ]
  }
];

// =============================================================================
// 4. DOCTOR DASHBOARD (9 scrollable + pinned Settings = 10)
// =============================================================================
export const buildDoctorNavGroups = ({ activeQueueCount = 0, patientsCount = 0, labCount = 0 } = {}) => [
  {
    category: 'Clinical Practice',
    defaultOpen: true,
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'appointments', label: 'My Appointments', icon: Calendar, badge: activeQueueCount },
      { id: 'patients', label: 'My Patients', icon: Users, badge: patientsCount },
      { id: 'consultations', label: 'Consultations', icon: Stethoscope },
      { id: 'medical-records', label: 'Medical Records', icon: FileText },
      { id: 'prescriptions', label: 'Prescriptions', icon: Pill }
    ]
  },
  {
    category: 'Diagnostics & Schedule',
    defaultOpen: true,
    items: [
      { id: 'diagnostic-requests', label: 'Diagnostic Requests', icon: FlaskConical },
      { id: 'diagnostic-reports', label: 'Lab & Radiology Reports', icon: ScanLine, badge: labCount },
      { id: 'schedule', label: 'My Schedule', icon: Activity }
    ]
  }
];

// =============================================================================
// 5. PATIENT DASHBOARD (8 grouped + pinned Settings = 9)
// =============================================================================
export const buildPatientNavGroups = ({
  appointmentsCount = 0,
  recordsCount = 0,
  prescriptionsCount = 0,
  diagnosticsCount = 0,
  paymentsCount = 0
} = {}) => [
  {
    category: 'Care & Visits',
    defaultOpen: true,
    items: [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'find-doctors', label: 'Find Doctors', icon: Stethoscope, routeView: 'doctors' },
      { id: 'book-appointment', label: 'Book Appointment', icon: Plus, routeView: 'doctors' },
      { id: 'appointments', label: 'My Appointments', icon: Calendar, badge: appointmentsCount }
    ]
  },
  {
    category: 'Health Records & Billing',
    defaultOpen: true,
    items: [
      { id: 'medical-records', label: 'Medical History', icon: History, badge: recordsCount },
      { id: 'prescriptions', label: 'My Prescriptions', icon: Pill, badge: prescriptionsCount },
      { id: 'diagnostic-reports', label: 'My Diagnostic Reports', icon: FlaskConical, badge: diagnosticsCount },
      { id: 'payments', label: 'Bills & Payments', icon: CreditCard, badge: paymentsCount }
    ]
  }
];

export const buildPatientNavItems = (counts = {}) =>
  buildPatientNavGroups(counts).flatMap((g) => g.items);

// =============================================================================
// 6-13. INDEPENDENT ROLE-BASED STAFF PORTAL CONFIGURATIONS (+ pinned Settings)
// =============================================================================
export const getStaffRoleNavGroups = (rawRole = '') => {
  const role = String(rawRole || '').toLowerCase();

  // 6. Receptionist Dashboard (9 + Settings = 10)
  if (role === 'receptionist') {
    return [
      {
        category: 'Front Desk Overview',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'registration', label: 'Patient Registration', icon: UserPlus },
          { id: 'patients', label: 'Patient Directory', icon: Users },
          { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
          { id: 'doctor-availability', label: 'Doctor Availability', icon: Stethoscope }
        ]
      },
      {
        category: 'Check-In, Admissions & Billing',
        defaultOpen: true,
        items: [
          { id: 'check-in', label: 'Patient Check-in', icon: ClipboardCheck },
          { id: 'queue', label: 'Queue Management', icon: Activity },
          { id: 'admissions', label: 'Admissions', icon: BedDouble },
          { id: 'billing', label: 'Billing Desk', icon: CreditCard }
        ]
      }
    ];
  }

  // 7. Nurse Dashboard (9 + Settings = 10)
  if (role === 'nurse') {
    return [
      {
        category: 'Nursing Station',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'patients', label: 'Assigned Patients', icon: Users },
          { id: 'beds', label: 'Beds & Wards', icon: BedDouble },
          { id: 'vitals', label: 'Vital Signs', icon: HeartPulse },
          { id: 'medications', label: 'Medication Administration', icon: Pill }
        ]
      },
      {
        category: 'Ward Care & Shifts',
        defaultOpen: true,
        items: [
          { id: 'notes', label: 'Nursing Notes', icon: FileText },
          { id: 'tasks', label: 'Patient Care Tasks', icon: ClipboardCheck },
          { id: 'schedule', label: 'Shift Schedule', icon: Calendar },
          { id: 'handover', label: 'Patient Handover', icon: Inbox }
        ]
      }
    ];
  }

  // 8. Pharmacist Dashboard (9 + Settings = 10)
  if (role === 'pharmacist') {
    return [
      {
        category: 'Dispensary Operations',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'orders', label: 'Prescription Orders', icon: FileText },
          { id: 'dispense', label: 'Dispense Medicines', icon: ClipboardCheck },
          { id: 'inventory', label: 'Medicine Inventory', icon: Pill }
        ]
      },
      {
        category: 'Procurement, Alerts & Billing',
        defaultOpen: true,
        items: [
          { id: 'purchase-orders', label: 'Purchase Orders', icon: Package },
          { id: 'suppliers', label: 'Suppliers', icon: Truck },
          { id: 'expiry', label: 'Stock & Expiry Alerts', icon: AlertTriangle },
          { id: 'billing', label: 'Pharmacy Billing', icon: CreditCard },
          { id: 'reports', label: 'Reports', icon: BarChart3 }
        ]
      }
    ];
  }

  // 9. Laboratory Dashboard (8 + Settings = 9)
  if (role === 'lab_technician' || role === 'lab' || role === 'labtech') {
    return [
      {
        category: 'Diagnostic Workflow',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'requests', label: 'Test Requests', icon: Inbox },
          { id: 'samples', label: 'Sample Collection', icon: FlaskConical },
          { id: 'processing', label: 'Test Processing', icon: Activity },
          { id: 'results', label: 'Test Results', icon: ClipboardCheck }
        ]
      },
      {
        category: 'Reports & Lab Assets',
        defaultOpen: true,
        items: [
          { id: 'reports', label: 'Lab Reports', icon: FileText },
          { id: 'catalog', label: 'Test Catalog', icon: CheckCircle2 },
          { id: 'equipment', label: 'Equipment', icon: Settings }
        ]
      }
    ];
  }

  // 10. Radiology Dashboard (6 main items + 4 modal submenus + Settings = 7 top + Settings)
  if (role === 'radiologist' || role === 'radiology') {
    return [
      {
        category: 'Imaging Operations',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'requests', label: 'Imaging Requests', icon: Inbox },
          { id: 'appointments', label: 'Scan Appointments', icon: CalendarCheck },
          {
            id: 'procedures',
            label: 'Imaging Procedures',
            icon: ScanLine,
            children: [
              { id: 'procedures-xray', label: 'X-Ray' },
              { id: 'procedures-mri', label: 'MRI' },
              { id: 'procedures-ct', label: 'CT Scan' },
              { id: 'procedures-ultrasound', label: 'Ultrasound' }
            ]
          },
          { id: 'reports', label: 'Imaging Reports', icon: FileText },
          { id: 'equipment', label: 'Equipment', icon: Settings }
        ]
      }
    ];
  }

  // 11. Accountant Dashboard (8 + Settings = 9)
  if (role === 'accountant' || role === 'finance' || role === 'billing') {
    return [
      {
        category: 'Patient Billing & Revenue',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'patient-billing', label: 'Patient Billing', icon: CreditCard },
          { id: 'invoices', label: 'Invoices', icon: Receipt },
          { id: 'payments', label: 'Payments', icon: DollarSign },
          { id: 'claims', label: 'Insurance Claims', icon: ShieldCheck }
        ]
      },
      {
        category: 'Expenses, Refunds & Reports',
        defaultOpen: true,
        items: [
          { id: 'expenses', label: 'Expenses', icon: FileText },
          { id: 'refunds', label: 'Refunds', icon: AlertTriangle },
          { id: 'reports', label: 'Financial Reports', icon: BarChart3 }
        ]
      }
    ];
  }

  // 12. HR Dashboard (9 + Settings = 10)
  if (role === 'hr_manager' || role === 'hr') {
    return [
      {
        category: 'Workforce Management',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'employees', label: 'Employees', icon: Users },
          { id: 'recruitment', label: 'Recruitment', icon: UserPlus },
          { id: 'attendance', label: 'Attendance', icon: CheckCircle2 },
          { id: 'shifts', label: 'Shift Management', icon: Calendar }
        ]
      },
      {
        category: 'Leaves, Payroll & Performance',
        defaultOpen: true,
        items: [
          { id: 'leave', label: 'Leave Management', icon: CalendarCheck },
          { id: 'payroll', label: 'Payroll', icon: DollarSign },
          { id: 'performance', label: 'Performance Management', icon: Activity },
          { id: 'reports', label: 'Reports', icon: BarChart3 }
        ]
      }
    ];
  }

  // 13. Inventory Manager Dashboard (9 + Settings = 10)
  if (role === 'inventory_manager' || role === 'inventory') {
    return [
      {
        category: 'Stock & Supplies',
        defaultOpen: true,
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'stock', label: 'Stock Management', icon: Package },
          { id: 'supplies', label: 'Medical Supplies', icon: Pill },
          { id: 'equipment', label: 'Equipment', icon: Settings },
          { id: 'alerts', label: 'Stock Alerts', icon: AlertTriangle }
        ]
      },
      {
        category: 'Suppliers, POs & Transfers',
        defaultOpen: true,
        items: [
          { id: 'suppliers', label: 'Suppliers', icon: Truck },
          { id: 'purchase-orders', label: 'Purchase Orders', icon: ClipboardCheck },
          { id: 'transfers', label: 'Stock Transfers', icon: Building2 },
          { id: 'reports', label: 'Inventory Reports', icon: BarChart3 }
        ]
      }
    ];
  }

  // Fallback for generic 'staff' role -> Receptionist Front Desk
  return getStaffRoleNavGroups('receptionist');
};

export const getDefaultTabForStaffRole = (rawRole = '') => {
  const groups = getStaffRoleNavGroups(rawRole);
  return groups[0]?.items?.[0]?.id || 'dashboard';
};

export const getAllowedTabsForGroups = (groups = [], includeSettings = true) => {
  const ids = new Set();
  groups.forEach((g) => {
    (g.items || []).forEach((item) => {
      ids.add(item.id);
      if (Array.isArray(item.children)) {
        item.children.forEach((child) => ids.add(child.id));
      }
    });
  });
  if (includeSettings) ids.add('settings');
  return ids;
};

export const filterNavGroupsByEntitlements = (groups = [], subscriptionPlan = 'ENTERPRISE') =>
  groups
    .map((group) => ({
      ...group,
      items: (group.items || []).filter((item) =>
        hasSubscriptionEntitlement(subscriptionPlan, item.minPlan || 'BASIC')
      )
    }))
    .filter((group) => group.items.length > 0);

export const findActiveNavTrail = (groups = [], activeId = '') => {
  if (activeId === 'settings') {
    return {
      category: 'Preferences',
      parentItem: null,
      activeItem: SETTINGS_NAV_ITEM
    };
  }
  for (const group of groups) {
    for (const item of group.items || []) {
      if (item.id === activeId) {
        return { category: group.category, parentItem: null, activeItem: item };
      }
      if (Array.isArray(item.children)) {
        const child = item.children.find((c) => c.id === activeId);
        if (child) {
          return { category: group.category, parentItem: item, activeItem: child };
        }
      }
    }
  }
  return { category: groups[0]?.category || '', parentItem: null, activeItem: groups[0]?.items?.[0] || null };
};
