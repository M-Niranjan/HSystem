export const TOP_DOCTOR_SPECIALITIES = [
  { id: 'General Physician', label: 'General physician', specialty: 'General Physician', icon: 'stethoscope', symbol: '🩺', tone: 'blue' },
  { id: 'Dermatology', label: 'Skin & Hair', specialty: 'Dermatology', icon: 'sparkles', symbol: '✨', tone: 'rose' },
  { id: 'Gynecology', label: "Women's Health", specialty: 'Gynecology', icon: 'heart', symbol: '💗', tone: 'violet' },
  { id: 'Cardiology', label: 'Heart & Cardio', specialty: 'Cardiology', icon: 'activity', symbol: '❤️', tone: 'rose' },
  { id: 'Pediatrics', label: 'Child Specialist', specialty: 'Pediatrics', icon: 'baby', symbol: '🧒', tone: 'amber' },
  { id: 'Neurology', label: 'Brain & Nerves', specialty: 'Neurology', icon: 'brain', symbol: '🧠', tone: 'cyan' },
  { id: 'Orthopedics', label: 'Bones & Joints', specialty: 'Orthopedics', icon: 'bone', symbol: '🦴', tone: 'blue' },
  { id: 'All', label: 'Primary Care', specialty: 'All', icon: 'shield', symbol: '🏥', tone: 'emerald' }
];

export const ALL_DOCTOR_SPECIALITIES = [
  ...TOP_DOCTOR_SPECIALITIES,
  { id: 'Mental Wellness', label: 'Mental Wellness', specialty: 'Neurology', icon: 'smile', symbol: '😌', tone: 'rose', keyword: 'stress' },
  { id: 'Eye Care', label: 'Eye Specialist', specialty: 'General Physician', icon: 'eye', symbol: '👁️', tone: 'cyan', keyword: 'eye' },
  { id: 'Lungs & Breathing', label: 'Lungs & ENT', specialty: 'General Physician', icon: 'wind', symbol: '🫁', tone: 'blue', keyword: 'breath' },
  { id: 'Diabetes Care', label: 'Diabetes Care', specialty: 'General Physician', icon: 'droplets', symbol: '🩸', tone: 'violet', keyword: 'diabetes' },
  { id: 'Digestive Issues', label: 'Digestive Care', specialty: 'General Physician', icon: 'pill', symbol: '🤒', tone: 'amber', keyword: 'stomach' },
  { id: 'Thyroid & Hormones', label: 'Hormonal Health', specialty: 'Gynecology', icon: 'activity', symbol: '🌡️', tone: 'emerald', keyword: 'thyroid' },
  { id: 'Chronic Care', label: 'Chronic Wellness', specialty: 'Cardiology', icon: 'heart', symbol: '💊', tone: 'rose', keyword: 'bp' },
  { id: 'Preventive Check', label: 'Preventive Care', specialty: 'All', icon: 'stethoscope', symbol: '🛡️', tone: 'cyan' }
];

export const COMMON_SYMPTOMS = [
  { id: 'sym-fever', label: 'Fever & Flu', specialty: 'General Physician', query: 'fever', icon: 'thermometer', symbol: '🤒', tone: 'amber' },
  { id: 'sym-cough', label: 'Cold & Cough', specialty: 'General Physician', query: 'cough', icon: 'wind', symbol: '🫁', tone: 'blue' },
  { id: 'sym-headache', label: 'Headache', specialty: 'Neurology', query: 'headache', icon: 'brain', symbol: '🧠', tone: 'violet' },
  { id: 'sym-temp', label: 'High Temp', specialty: 'General Physician', query: 'temperature', icon: 'thermometer', symbol: '🌡️', tone: 'rose' },
  { id: 'sym-chest', label: 'Heart & BP', specialty: 'Cardiology', query: 'heart', icon: 'heart', symbol: '❤️', tone: 'rose' },
  { id: 'sym-joint', label: 'Joint Pain', specialty: 'Orthopedics', query: 'joint', icon: 'bone', symbol: '🦴', tone: 'blue' },
  { id: 'sym-blood', label: 'Sugar & CBC', specialty: 'General Physician', query: 'diabetes', icon: 'droplets', symbol: '🩸', tone: 'violet' },
  { id: 'sym-child', label: 'Child Fever', specialty: 'Pediatrics', query: 'child', icon: 'baby', symbol: '🧒', tone: 'emerald' }
];

export const DOCTOR_CATEGORIES = [
  {
    id: 'cat-primary',
    title: 'Primary & General Care',
    description: 'Consult doctors for fever, infections, cold & daily checkups',
    specialty: 'General Physician',
    icon: 'stethoscope',
    symbol: '🩺',
    tone: 'emerald',
    subCategories: [
      { id: 'sub-fever', label: 'Fever & Viral Flu', specialty: 'General Physician', query: 'fever', symbol: '🤒' },
      { id: 'sub-cold', label: 'Cold, Cough & Sinus', specialty: 'General Physician', query: 'cough', symbol: '🫁' },
      { id: 'sub-digest', label: 'Stomach & Digestion', specialty: 'General Physician', query: 'stomach', symbol: '💊' },
      { id: 'sub-checkup', label: 'Daily Health Checkup', specialty: 'General Physician', query: '', symbol: '🩺' }
    ]
  },
  {
    id: 'cat-women',
    title: "Women's Health",
    description: 'Gynecologists for PCOS, pregnancy & wellness checkups',
    specialty: 'Gynecology',
    icon: 'heart',
    symbol: '💗',
    tone: 'violet',
    subCategories: [
      { id: 'sub-pcos', label: 'PCOS & Irregular Cycles', specialty: 'Gynecology', query: 'pcos', symbol: '💗' },
      { id: 'sub-preg', label: 'Pregnancy & Prenatal', specialty: 'Gynecology', query: 'pregnancy', symbol: '🤰' },
      { id: 'sub-hormone', label: 'Thyroid & Hormones', specialty: 'Gynecology', query: 'hormone', symbol: '🌡️' },
      { id: 'sub-women-well', label: "Annual Women's Check", specialty: 'Gynecology', query: '', symbol: '🩺' }
    ]
  },
  {
    id: 'cat-chronic',
    title: 'Blood & Chronic Care',
    description: 'Manage blood sugar, BP, cholesterol & heart wellness',
    specialty: 'Cardiology',
    icon: 'activity',
    symbol: '🩸',
    tone: 'rose',
    subCategories: [
      { id: 'sub-sugar', label: 'Diabetes & Blood Sugar', specialty: 'General Physician', query: 'diabetes', symbol: '🩸' },
      { id: 'sub-bp', label: 'BP & Hypertension', specialty: 'Cardiology', query: 'bp', symbol: '❤️' },
      { id: 'sub-chol', label: 'Cholesterol & Lipid', specialty: 'Cardiology', query: 'cholesterol', symbol: '🫀' },
      { id: 'sub-chest', label: 'Chest & Cardiac Care', specialty: 'Cardiology', query: 'heart', symbol: '🩺' }
    ]
  },
  {
    id: 'cat-bones',
    title: 'Bone & Joint',
    description: 'Consult doctors for back pain, fractures & arthritis care',
    specialty: 'Orthopedics',
    icon: 'bone',
    symbol: '🦴',
    tone: 'blue',
    subCategories: [
      { id: 'sub-back', label: 'Back & Spine Pain', specialty: 'Orthopedics', query: 'back', symbol: '🦴' },
      { id: 'sub-knee', label: 'Knee & Joint Pain', specialty: 'Orthopedics', query: 'joint', symbol: '🦵' },
      { id: 'sub-fracture', label: 'Sports Injury & Fracture', specialty: 'Orthopedics', query: 'fracture', symbol: '🩹' },
      { id: 'sub-arthritis', label: 'Arthritis & Mobility', specialty: 'Orthopedics', query: '', symbol: '🩺' }
    ]
  },
  {
    id: 'cat-neuro',
    title: 'Brain & Nerves',
    description: 'Get care for migraines, vertigo, sleep & nerve issues',
    specialty: 'Neurology',
    icon: 'brain',
    symbol: '🧠',
    tone: 'cyan',
    subCategories: [
      { id: 'sub-migraine', label: 'Migraine & Headache', specialty: 'Neurology', query: 'migraine', symbol: '🧠' },
      { id: 'sub-vertigo', label: 'Vertigo & Dizziness', specialty: 'Neurology', query: 'vertigo', symbol: '💫' },
      { id: 'sub-sleep', label: 'Sleep & Stress Care', specialty: 'Neurology', query: 'sleep', symbol: '😌' },
      { id: 'sub-nerve', label: 'Nerve & Stroke Care', specialty: 'Neurology', query: '', symbol: '🩺' }
    ]
  },
  {
    id: 'cat-child',
    title: 'Child & Family',
    description: 'Pediatricians & specialists for complete child care',
    specialty: 'Pediatrics',
    icon: 'baby',
    symbol: '🧒',
    tone: 'amber',
    subCategories: [
      { id: 'sub-child-fever', label: 'Child Fever & Cold', specialty: 'Pediatrics', query: 'child', symbol: '🧒' },
      { id: 'sub-vaccine', label: 'Vaccination & Growth', specialty: 'Pediatrics', query: 'vaccine', symbol: '💉' },
      { id: 'sub-neonatal', label: 'Infant & Newborn Care', specialty: 'Pediatrics', query: 'infant', symbol: '🍼' },
      { id: 'sub-ped-all', label: 'All Pediatricians', specialty: 'Pediatrics', query: '', symbol: '🩺' }
    ]
  }
];

export const SYMPTOM_KEYWORDS = {
  fever: 'General Physician',
  cold: 'General Physician',
  cough: 'General Physician',
  flu: 'General Physician',
  stomach: 'General Physician',
  diabetes: 'General Physician',
  sugar: 'General Physician',
  acne: 'Dermatology',
  hairfall: 'Dermatology',
  rash: 'Dermatology',
  skin: 'Dermatology',
  pcos: 'Gynecology',
  pregnancy: 'Gynecology',
  periods: 'Gynecology',
  women: 'Gynecology',
  heart: 'Cardiology',
  chest: 'Cardiology',
  bp: 'Cardiology',
  hypertension: 'Cardiology',
  migraine: 'Neurology',
  headache: 'Neurology',
  vertigo: 'Neurology',
  nerve: 'Neurology',
  child: 'Pediatrics',
  baby: 'Pediatrics',
  infant: 'Pediatrics',
  bone: 'Orthopedics',
  joint: 'Orthopedics',
  knee: 'Orthopedics',
  back: 'Orthopedics',
  fracture: 'Orthopedics'
};

export const DIAGNOSTIC_ICON_CATEGORIES = [
  { id: 'diag-all', label: 'All Tests', category: 'All', keywords: [], icon: 'flask', symbol: '🩺', tone: 'emerald' },
  { id: 'diag-blood', label: 'Blood Panel', category: 'Pathology', keywords: ['blood', 'cbc', 'sugar', 'lipid', 'cholesterol', 'vitamin'], icon: 'droplets', symbol: '🩸', tone: 'rose' },
  { id: 'diag-heart', label: 'Heart & ECG', category: 'Cardiology', keywords: ['ecg', 'heart', 'pulse', 'hypertension', 'lipid', 'cardiac'], icon: 'heart', symbol: '❤️', tone: 'rose' },
  { id: 'diag-brain', label: 'Brain MRI', category: 'Neurology', keywords: ['mri', 'brain', 'mental', 'neuro'], icon: 'brain', symbol: '🧠', tone: 'violet' },
  { id: 'diag-lungs', label: 'Lungs & X-Ray', category: 'Pulmonology', keywords: ['lung', 'pulmonary', 'x-ray', 'chest'], icon: 'wind', symbol: '🫁', tone: 'blue' },
  { id: 'diag-dna', label: 'Fever & Vitals', category: 'Basic Health Check-up', keywords: ['temperature', 'fever', 'bp', 'bmi', 'weight'], icon: 'thermometer', symbol: '🌡️', tone: 'amber' },
  { id: 'diag-scan', label: 'Bone & Scans', category: 'Radiology', keywords: ['scan', 'mri', 'ct ', 'x-ray', 'eye'], icon: 'scan', symbol: '🦴', tone: 'cyan' },
  { id: 'diag-micro', label: 'Pathology', category: 'Lab', keywords: ['pathology', 'cbc', 'lft', 'kft', 'urine', 'thyroid', 'vitamin'], icon: 'microscope', symbol: '🤒', tone: 'blue' }
];

export const buildDoctorGuideSteps = ({
  doctorCount = 10,
  specialtyCount = 7,
  minFee = 90,
  hospitalName = 'MediCare+ Central Hospital',
  city = 'Metro City'
} = {}) => [
  {
    title: 'Find your doctor, symptoms, speciality, or hospital branch',
    detail: `${doctorCount}+ qualified doctors across ${specialtyCount}+ specialities at ${hospitalName}`
  },
  {
    title: 'From our list of verified specialists, choose a suitable doctor',
    detail: `Compare patient ratings, verified experience & consultation fees starting at ₹${minFee}`
  },
  {
    title: 'Select an in-clinic consultation day & slot of your convenience',
    detail: `Real-time OPD slot scheduling at ${hospitalName} (${city})`
  },
  {
    title: "Confirm your appointment and we'll reserve your consultation slot",
    detail: 'Pay at clinic desk or Stripe online — synced straight to your Health Record'
  }
];

export const buildDiagnosticsGuideSteps = ({
  serviceCount = 35,
  categoryCount = 7,
  minFee = 5,
  hospitalName = 'MediCare+ Central Hospital'
} = {}) => [
  {
    title: 'Find blood tests, scans, MRI panels & health packages',
    detail: `${serviceCount}+ diagnostic procedures across ${categoryCount}+ clinical categories at ${hospitalName}`
  },
  {
    title: 'Review fee details and prep checklists for accurate results',
    detail: `Transparent screening pricing starting at ₹${minFee} with fasting & hydration tips`
  },
  {
    title: 'Select a morning, midday, or evening lab timing slot',
    detail: 'Quick sample collection & radiology slots tailored to your schedule'
  },
  {
    title: 'Confirm your screening and view reports in your Health Portal',
    detail: 'Pay at lab desk or Stripe online — verified reports sync to your Unified ID'
  }
];
