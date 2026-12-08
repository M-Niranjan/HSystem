export const getUserRoleGroup = (role = '') => {
  const norm = String(role || '').toLowerCase();
  if (norm === 'platform_super_admin' || norm === 'super_admin' || norm === 'superadmin') return 'super_admin';
  if (norm === 'doctor') return 'doctor';
  if (norm === 'admin' || norm === 'hospital_admin') return 'admin';
  if (
    [
      'nurse',
      'receptionist',
      'pharmacist',
      'lab_technician',
      'radiologist',
      'accountant',
      'hr_manager',
      'hr',
      'inventory_manager',
      'inventory',
      'staff'
    ].includes(norm)
  ) {
    return 'staff';
  }
  return 'patient';
};

export const getRoleHomeView = (role = '') => {
  const group = getUserRoleGroup(role);
  if (group === 'super_admin') return 'super-admin-dashboard';
  if (group === 'doctor') return 'doctor-dashboard';
  if (group === 'admin') return 'admin-panel';
  if (group === 'staff') return 'staff-dashboard';
  return 'patient-dashboard';
};

export const getRoleDisplayName = (role = '') => {
  const norm = String(role || '').toLowerCase();
  if (norm === 'platform_super_admin' || norm === 'super_admin') return 'SaaS Super Admin';
  if (norm === 'admin' || norm === 'hospital_admin') return 'Hospital Admin';
  if (norm === 'doctor') return 'Doctor';
  if (norm === 'nurse') return 'Nurse';
  if (norm === 'receptionist') return 'Receptionist';
  if (norm === 'pharmacist') return 'Pharmacist';
  if (norm === 'lab_technician') return 'Lab Technician';
  if (norm === 'radiologist') return 'Radiologist';
  if (norm === 'accountant') return 'Accountant';
  if (norm === 'hr_manager' || norm === 'hr') return 'HR Manager';
  if (norm === 'inventory_manager' || norm === 'inventory') return 'Inventory Manager';
  if (norm === 'staff') return 'Hospital Staff';
  return 'Patient';
};

export const getPortalMeta = (viewId = '') => {
  const v = String(viewId || '').toLowerCase();
  if (['patient-dashboard', 'health-record', 'my-records', 'my-appointments'].includes(v)) {
    return { group: 'patient', title: 'Patient Health Portal' };
  }
  if (['doctor-dashboard', 'doctor-portal', 'doctor-login'].includes(v)) {
    return { group: 'doctor', title: 'Doctor Portal' };
  }
  if (['staff-dashboard', 'staff-portal', 'staff-login'].includes(v)) {
    return { group: 'staff', title: 'Staff Care Portal' };
  }
  if (['admin-panel', 'admin-login'].includes(v)) {
    return { group: 'admin', title: 'Hospital Admin Console' };
  }
  if (['super-admin-dashboard', 'super-admin'].includes(v)) {
    return { group: 'super_admin', title: 'SaaS Root Console' };
  }
  return null;
};

/**
 * True when logged-in user is a hospital-bound Admin, Doctor, or Staff account
 * (everyone except patients and Platform Super Admin).
 */
export const isSingleHospitalStaffSession = ({ isAuthenticated, role, user } = {}) => {
  if (!isAuthenticated || !user?.hospitalId) return false;
  const group = getUserRoleGroup(role || user?.role);
  return group === 'admin' || group === 'doctor' || group === 'staff';
};

/**
 * Blocks switching to another role's portal (or its login terminal) while signed in.
 * Public pages (Home, Doctors, Diagnostics, Hospital Registration) remain open.
 */
export const getCrossPortalBlock = ({ isAuthenticated, role, targetView }) => {
  if (!isAuthenticated) return null;
  const portal = getPortalMeta(targetView);
  if (!portal) return null;
  const activeGroup = getUserRoleGroup(role);
  if (portal.group === activeGroup) return null;
  return {
    targetView,
    targetTitle: portal.title,
    targetGroup: portal.group,
    activeGroup,
    activeHomeView: getRoleHomeView(role),
    activeRoleLabel: getRoleDisplayName(role)
  };
};
