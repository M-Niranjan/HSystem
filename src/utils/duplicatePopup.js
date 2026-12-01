// Shared helper to detect duplicate / already-existing errors across sections
// and normalize them into rich, section-aware payloads for DuplicateConflictModal.

const DUPLICATE_PATTERNS = [
  'already exists',
  'already registered',
  'already in use',
  'already booked',
  'already using',
  'already reserved',
  'already linked',
  'already assigned',
  'timeslot already',
  'time slot already',
  'overlapping',
  'email-already-in-use',
  'duplicate',
  'e11000',
  'same password'
];

export const isDuplicateErrorMessage = (msg) => {
  if (!msg || typeof msg !== 'string') return false;
  const lower = msg.toLowerCase();
  return DUPLICATE_PATTERNS.some((p) => lower.includes(p));
};

const inferFieldFromMessage = (msg = '', explicitField = '') => {
  if (explicitField) return explicitField;
  const lower = msg.toLowerCase();
  if (lower.includes('email') && lower.includes('password')) return 'Email & Password';
  if (lower.includes('password')) return 'Password';
  if (lower.includes('admin') && lower.includes('email')) return 'Administrator Email';
  if (lower.includes('email')) return 'Email Address';
  if (lower.includes('phone') || lower.includes('mobile') || lower.includes('contact number')) return 'Phone Number';
  if (lower.includes('registration number') || lower.includes('license')) return 'Medical License / Registration No.';
  if (lower.includes('employee id')) return 'Employee ID';
  if (lower.includes('timeslot') || lower.includes('time slot') || lower.includes('slot')) return 'Time Slot';
  if (lower.includes('medicine') || lower.includes('drug')) return 'Medicine Name';
  if (lower.includes('diagnostic') || lower.includes('service')) return 'Diagnostic Service Name';
  if (lower.includes('hospital') && lower.includes('name')) return 'Hospital Name';
  if (lower.includes('slug')) return 'Hospital Portal URL';
  return 'Unique Record';
};

const SECTION_SUGGESTIONS = {
  'Patient Registration': 'Sign in with your existing patient credentials, or register using a different email address and phone number.',
  'Quick Patient Portal': 'Switch to the Sign In tab using your registered email, or enter a new email address to create an account.',
  'Hospital Registration': 'Review your hospital contact email, main phone, and license number, or locate your already-registered hospital in the Hospital Switcher.',
  'Hospital Registration (Admin Account)': 'Use a distinct hospital administrator email, or sign in via the Admin Portal if this branch was already created.',
  'Admin Staff & Doctor Onboarding': 'Enter a unique Email Address, Employee ID, and Phone Number for this staff member, or manage their existing record in the directory table.',
  'Diagnostic Services Management': 'Give this diagnostic test a unique name or update the existing service entry in the catalog.',
  'Hospital Contact Settings': 'Each hospital branch requires a unique helpline phone number and official email address.',
  'Doctor Schedule & Availability': 'Pick a different consultation time (for example, 04:45 PM) that is not already listed in your active slots.',
  'Appointment Scheduling': 'This doctor slot is already reserved. Select an available time slot or another date to complete booking.',
  'Diagnostics Scheduling': 'You already have this screening reserved at the chosen date & time. Select another slot to book an additional test.',
  'Pharmacy Inventory': 'Update the stock quantity on the existing medicine row in the inventory table instead of creating a duplicate drug.',
  'Front Desk Patient Intake': 'Use "Search & Link Global Patient" to attach an already-registered patient to this hospital branch without duplicating their identity.'
};

export const buildDuplicateConflictPayload = ({
  section = 'Form Validation',
  field = '',
  value = '',
  message = '',
  title = '',
  suggestion = '',
  primaryActionLabel = '',
  primaryActionType = ''
}) => {
  const cleanMsg = (message || 'This value is already registered in the system.').trim();
  const resolvedField = inferFieldFromMessage(cleanMsg, field);

  const resolvedTitle =
    title ||
    (resolvedField === 'Email & Password'
      ? 'Email & Password Already Exist'
      : `${resolvedField} Already Exists`);

  const resolvedSuggestion =
    suggestion ||
    SECTION_SUGGESTIONS[section] ||
    `Please enter a unique ${resolvedField.toLowerCase()} for the ${section} section.`;

  return {
    section,
    field: resolvedField,
    value: value ? String(value) : '',
    title: resolvedTitle,
    message: cleanMsg,
    suggestion: resolvedSuggestion,
    primaryActionLabel,
    primaryActionType,
    timestamp: Date.now()
  };
};

export const extractAxiosDuplicatePayload = (error, fallbackSection, extra = {}) => {
  const data = error?.response?.data;
  const status = error?.response?.status;
  const msg = data?.message || error?.message || '';

  if (status === 409 || data?.code === 'DUPLICATE_ENTRY' || isDuplicateErrorMessage(msg)) {
    return buildDuplicateConflictPayload({
      section: data?.section || fallbackSection || 'Validation Check',
      field: data?.field || extra.field || '',
      value: data?.value || extra.value || '',
      message: msg,
      suggestion: extra.suggestion,
      primaryActionLabel: extra.primaryActionLabel,
      primaryActionType: extra.primaryActionType
    });
  }
  return null;
};
