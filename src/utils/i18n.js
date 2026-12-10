// Real implemented translations for MediCare+ HMS (English, Kannada, Hindi)
// Only languages with complete implemented translations are exposed.

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' }
];

export const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];
export const TIME_FORMATS = [
  { id: '12h', label: '12-Hour (AM/PM)' },
  { id: '24h', label: '24-Hour (Military)' }
];
export const TIME_ZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Asia/Dubai',
  'Asia/Singapore'
];

const TRANSLATIONS = {
  en: {
    dashboard: 'Dashboard',
    settings: 'Settings',
    myProfile: 'My Profile',
    accountSecurity: 'Account & Security',
    appearanceTheme: 'Appearance & Theme',
    notifications: 'Notifications',
    languageRegional: 'Language & Regional',
    privacyAccessibility: 'Privacy & Accessibility',
    helpSupport: 'Help & Support',
    roleSettings: 'Role Preferences',
    changePassword: 'Change Password',
    lockScreen: 'Lock Screen',
    logout: 'Logout',
    searchPlaceholder: 'Search authorized modules...',
    homePage: 'Public Website',
    saveChanges: 'Save Changes',
    savedSuccessfully: 'Preferences saved successfully',
    resetDefault: 'Reset to Default Theme',
    languageLabel: 'Display Language',
    dateFormatLabel: 'Date Format',
    timeFormatLabel: 'Time Format',
    timeZoneLabel: 'Time Zone',
    preferencesHeading: 'Workspace Settings & Personalization'
  },
  kn: {
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    myProfile: 'ನನ್ನ ಪ್ರೊಫೈಲ್',
    accountSecurity: 'ಖಾತೆ ಮತ್ತು ಭದ್ರತೆ',
    appearanceTheme: 'ನೋಟ ಮತ್ತು ಥೀಮ್',
    notifications: 'ಸೂಚನೆಗಳು',
    languageRegional: 'ಭಾಷೆ ಮತ್ತು ಪ್ರಾದೇಶಿಕ',
    privacyAccessibility: 'ಗೌಪ್ಯತೆ ಮತ್ತು ಸುಲಭತೆ',
    helpSupport: 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
    roleSettings: 'ಪಾತ್ರದ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    changePassword: 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ',
    lockScreen: 'ಪರದೆ ಲಾಕ್',
    logout: 'ಲಾಗ್ ಔಟ್',
    searchPlaceholder: 'ಅಧಿಕೃತ ವಿಭಾಗಗಳನ್ನು ಹುಡುಕಿ...',
    homePage: 'ಸಾರ್ವಜನಿಕ ವೆಬ್‌ಸೈಟ್',
    saveChanges: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
    savedSuccessfully: 'ಆದ್ಯತೆಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ',
    resetDefault: 'ಡೀಫಾಲ್ಟ್ ಥೀಮ್‌ಗೆ ಮರುಹೊಂದಿಸಿ',
    languageLabel: 'ಪ್ರದರ್ಶನ ಭಾಷೆ',
    dateFormatLabel: 'ದಿನಾಂಕದ ಸ್ವರೂಪ',
    timeFormatLabel: 'ಸಮಯದ ಸ್ವರೂಪ',
    timeZoneLabel: 'ಸಮಯ ವಲಯ',
    preferencesHeading: 'ಕಾರ್ಯಕ್ಷೇತ್ರ ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಮತ್ತು ವೈಯಕ್ತೀಕರಣ'
  },
  hi: {
    dashboard: 'डैशबोर्ड',
    settings: 'सेटिंग्स',
    myProfile: 'मेरी प्रोफ़ाइल',
    accountSecurity: 'खाता और सुरक्षा',
    appearanceTheme: 'दिखावट और थीम',
    notifications: 'सूचनाएं',
    languageRegional: 'भाषा और क्षेत्रीय',
    privacyAccessibility: 'गोपनीयता और सुगम्यता',
    helpSupport: 'सहायता और समर्थन',
    roleSettings: 'भूमिका सेटिंग्स',
    changePassword: 'पासवर्ड बदलें',
    lockScreen: 'लॉक स्क्रीन',
    logout: 'लॉग आउट',
    searchPlaceholder: 'अधिकृत मॉड्यूल खोजें...',
    homePage: 'पब्लिक वेबसाइट',
    saveChanges: 'परिवर्तन सहेजें',
    savedSuccessfully: 'प्राथमिकताएं सफलतापूर्वक सहेजी गईं',
    resetDefault: 'डिफ़ॉल्ट थीम रीसेट करें',
    languageLabel: 'प्रदर्शन भाषा',
    dateFormatLabel: 'दिनांक प्रारूप',
    timeFormatLabel: 'समय प्रारूप',
    timeZoneLabel: 'समय क्षेत्र',
    preferencesHeading: 'वर्कस्पेस सेटिंग्स और निजीकरण'
  }
};

export const translate = (key, lang = 'en') => {
  const code = SUPPORTED_LANGUAGES.some((l) => l.code === lang) ? lang : 'en';
  return TRANSLATIONS[code]?.[key] || TRANSLATIONS.en[key] || key;
};

export const formatRegionalDateTime = (
  inputDate = new Date(),
  { dateFormat = 'DD/MM/YYYY', timeFormat = '12h', timeZone = 'Asia/Kolkata' } = {}
) => {
  const date = inputDate instanceof Date ? inputDate : new Date(inputDate);
  if (Number.isNaN(date.getTime())) return String(inputDate || '');

  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat === '12h'
    }).formatToParts(date);

    const getPart = (t) => parts.find((p) => p.type === t)?.value || '';
    const day = getPart('day');
    const month = getPart('month');
    const year = getPart('year');
    const hour = getPart('hour');
    const minute = getPart('minute');
    const dayPeriod = getPart('dayPeriod');

    let dateStr = `${day}/${month}/${year}`;
    if (dateFormat === 'MM/DD/YYYY') dateStr = `${month}/${day}/${year}`;
    else if (dateFormat === 'YYYY-MM-DD') dateStr = `${year}-${month}-${day}`;

    const timeStr = `${hour}:${minute}${dayPeriod ? ` ${dayPeriod.toUpperCase()}` : ''}`;
    return `${dateStr} • ${timeStr}`;
  } catch {
    return date.toLocaleString();
  }
};
