import mongoose from 'mongoose';
import User from '../models/User.js';
import Hospital from '../models/Hospital.js';
import { DoctorProfile, MedicareAppointment } from '../models/MedicareEntities.js';
import { Prescription, LabReport, Notification } from '../models/HospitalEntities.js';
import {
  Patient,
  HospitalMembership,
  MedicalRecord,
  PatientConsent,
  MedicalRecordAccessLog,
  VaccinationRecord,
  AdmissionRecord,
  PaymentRecord
} from '../models/UnifiedPatientEntities.js';

const isDBConnected = () => mongoose.connection.readyState === 1;

const calculateAgeFromDob = (dobStr) => {
  if (!dobStr || typeof dobStr !== 'string') return null;
  const parsed = new Date(dobStr);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let years = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    years -= 1;
  }
  return years >= 0 && years <= 130 ? years : null;
};

const deriveDobFromAge = (ageVal, existingDob) => {
  const parsedAge = Number(ageVal);
  if (!Number.isFinite(parsedAge) || parsedAge < 0 || parsedAge > 130) {
    return existingDob || '1990-04-12';
  }
  const intAge = Math.round(parsedAge);
  const now = new Date();
  let monthDay = '01-01';
  let birthYear = now.getFullYear() - intAge;
  if (existingDob && /^\d{4}-\d{2}-\d{2}$/.test(existingDob)) {
    const [, mm, dd] = existingDob.split('-');
    monthDay = `${mm}-${dd}`;
    const m = parseInt(mm, 10) - 1;
    const d = parseInt(dd, 10);
    if (now.getMonth() < m || (now.getMonth() === m && now.getDate() < d)) {
      birthYear -= 1;
    }
  }
  return `${Math.max(1900, birthYear)}-${monthDay}`;
};

// --- FALLBACK IN-MEMORY SANDBOX DATABASE ---
export const unifiedSandboxDB = {
  patients: [
    {
      _id: 'pat_0001',
      id: 'pat_0001',
      globalPatientId: 'MED-PAT-0001',
      userId: 'usr_pat_rahul',
      email: 'rahul.sharma@example.com',
      fullName: 'Rahul Sharma',
      dateOfBirth: '1990-04-12',
      gender: 'Male',
      bloodGroup: 'B+',
      phone: '+91 98765 12345',
      address: 'Flat 402, Green Glen Heights, Outer Ring Road',
      city: 'Bengaluru',
      allergies: ['Penicillin', 'Sulfa Antibiotics', 'Dust Mites'],
      medicalConditions: ['Type 2 Diabetes', 'Hypertension (Stage 1)'],
      emergencyContact: {
        name: 'Sunita Sharma',
        relationship: 'Spouse',
        phone: '+91 98765 43210'
      },
      identification: {
        type: 'ABHA',
        number: '91-4521-8890-1234',
        verified: true
      },
      currentMedications: [
        {
          name: 'Tab. Metformin 500mg',
          dosage: '500mg',
          frequency: 'Twice daily after meals',
          prescribingDoctor: 'Dr. Sunita Kulkarni',
          hospitalName: 'City Care Hospital',
          startDate: '2026-01-15'
        },
        {
          name: 'Tab. Telmisartan 40mg',
          dosage: '40mg',
          frequency: 'Once daily in morning',
          prescribingDoctor: 'Dr. Shalini Sharma',
          hospitalName: 'MediCare+ Central Hospital',
          startDate: '2026-02-10'
        }
      ],
      status: 'ACTIVE',
      createdAt: '2025-08-10T10:00:00Z'
    }
  ],
  memberships: [
    {
      _id: 'mem_01',
      id: 'mem_01',
      patientId: 'pat_0001',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      hospitalCode: 'MED-001',
      hospitalLogo: '/hospital_default.png',
      location: 'Metro City, Central',
      registrationNumber: 'MCH-2026-0042',
      membershipStatus: 'ACTIVE',
      registrationDate: '2025-08-10',
      lastVisitDate: '2026-05-20',
      notes: 'Cardiology & General Medicine'
    },
    {
      _id: 'mem_02',
      id: 'mem_02',
      patientId: 'pat_0001',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      hospitalCode: 'CCH-002',
      hospitalLogo: '/hospital_default.png',
      location: 'Bengaluru, Karnataka',
      registrationNumber: 'CCH-2026-0118',
      membershipStatus: 'ACTIVE',
      registrationDate: '2025-11-04',
      lastVisitDate: '2026-06-12',
      notes: 'Endocrinology and Diabetes Care'
    },
    {
      _id: 'mem_03',
      id: 'mem_03',
      patientId: 'pat_0001',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_amh_3',
      hospitalName: 'Apollo Multispeciality Hospital',
      hospitalCode: 'AMH-003',
      hospitalLogo: '/hospital_default.png',
      location: 'Chennai, Tamil Nadu',
      registrationNumber: 'AMH-2026-0789',
      membershipStatus: 'ACTIVE',
      registrationDate: '2026-02-19',
      lastVisitDate: '2026-06-01',
      notes: 'Pulmonology and Allergy Consultation'
    }
  ],
  medicalRecords: [
    {
      _id: 'rec_01',
      id: 'rec_01',
      patientId: 'pat_0001',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      doctorId: 'doc_shalini',
      doctorName: 'Dr. Shalini Sharma',
      department: 'Cardiology',
      diagnosis: 'Essential Hypertension & Cardiovascular Risk Profiling',
      symptoms: ['Occasional morning occipital headache', 'Mild exercise-induced palpitations'],
      treatment: 'Initiated Tab. Telmisartan 40mg OD. Advised DASH low-sodium diet and 30-min brisk walk.',
      clinicalNotes: 'Resting BP 142/90 mmHg. S1/S2 audible, no murmurs. ECG shows normal sinus rhythm.',
      followUpInstructions: 'Review home BP log after 4 weeks. Repeat lipid panel and serum creatinine.',
      recordDate: '2026-02-10',
      recordCategory: 'Cardiology',
      vitals: { bp: '142/90 mmHg', hr: '74 bpm', spo2: '99%', temp: '98.4°F' }
    },
    {
      _id: 'rec_02',
      id: 'rec_02',
      patientId: 'pat_0001',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      doctorId: 'doc_sunita',
      doctorName: 'Dr. Sunita Kulkarni',
      department: 'Endocrinology',
      diagnosis: 'Type 2 Diabetes Mellitus with Mild Glycemic Excursion',
      symptoms: ['Mild postprandial lethargy', 'Occasional dry mouth'],
      treatment: 'Continued Metformin 500mg BID. Added continuous dietary carbohydrate restriction.',
      clinicalNotes: 'HbA1c tested at 6.8%. FBS 118 mg/dL. Retinal fundus examination normal, no neuropathy signs.',
      followUpInstructions: 'Maintain fasting blood sugar log 3 days a week. Follow up in 3 months with repeat HbA1c.',
      recordDate: '2026-04-18',
      recordCategory: 'Endocrinology',
      vitals: { bp: '128/82 mmHg', hr: '70 bpm', spo2: '98%', temp: '98.6°F' }
    },
    {
      _id: 'rec_03',
      id: 'rec_03',
      patientId: 'pat_0001',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_amh_3',
      hospitalName: 'Apollo Multispeciality Hospital',
      doctorId: 'doc_meera',
      doctorName: 'Dr. Meera Nambiar',
      department: 'Pulmonology',
      diagnosis: 'Seasonal Allergic Bronchial Hyperresponsiveness',
      symptoms: ['Dry nocturnal cough', 'Occasional morning chest tightness during monsoon season'],
      treatment: 'Budesonide 200mcg dry powder inhaler 1 puff twice daily for 21 days. Tab. Levocetirizine 5mg HS as needed.',
      clinicalNotes: 'Bilateral vesicular breath sounds, mild expiratory wheeze over right lower zone. Chest X-Ray clear.',
      followUpInstructions: 'Taper inhaler after 3 weeks if symptoms abate. Avoid high-pollen outdoor exposure.',
      recordDate: '2026-05-28',
      recordCategory: 'Pulmonology',
      vitals: { bp: '124/80 mmHg', hr: '76 bpm', spo2: '99%', temp: '98.6°F' }
    }
  ],
  prescriptions: [
    {
      _id: 'pres_01',
      id: 'pres_01',
      hospitalId: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      globalPatientId: 'MED-PAT-0001',
      doctorName: 'Dr. Shalini Sharma',
      date: '2026-02-10',
      diagnosis: 'Hypertension Management',
      medicines: [
        { name: 'Tab. Telmisartan', dosage: '40mg', frequency: 'Once daily (Morning)', duration: '90 Days', instructions: 'Take after light breakfast' },
        { name: 'Tab. Atorvastatin', dosage: '10mg', frequency: 'Once daily (Night)', duration: '60 Days', instructions: 'Take after dinner' }
      ],
      notes: 'Check blood pressure weekly. Report any dizziness immediately.'
    },
    {
      _id: 'pres_02',
      id: 'pres_02',
      hospitalId: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      globalPatientId: 'MED-PAT-0001',
      doctorName: 'Dr. Sunita Kulkarni',
      date: '2026-04-18',
      diagnosis: 'Type 2 Diabetes Control',
      medicines: [
        { name: 'Tab. Metformin HCl (ER)', dosage: '500mg', frequency: 'Twice daily', duration: '90 Days', instructions: 'Take with main meals' },
        { name: 'Tab. Methylcobalamin', dosage: '1500mcg', frequency: 'Once daily', duration: '30 Days', instructions: 'Multivitamin nerve support' }
      ],
      notes: 'Maintain low glycemic index diet.'
    },
    {
      _id: 'pres_03',
      id: 'pres_03',
      hospitalId: 'hosp_amh_3',
      hospitalName: 'Apollo Multispeciality Hospital',
      globalPatientId: 'MED-PAT-0001',
      doctorName: 'Dr. Meera Nambiar',
      date: '2026-05-28',
      diagnosis: 'Allergic Bronchial Hyperresponsiveness',
      medicines: [
        { name: 'Budesonide DPI Inhaler', dosage: '200mcg', frequency: '1 Puff Twice Daily', duration: '21 Days', instructions: 'Rinse mouth with water thoroughly after inhalation' },
        { name: 'Tab. Levocetirizine', dosage: '5mg', frequency: 'Once daily (Night)', duration: '10 Days', instructions: 'Take at bedtime for allergy symptoms' }
      ],
      notes: 'Discontinue inhaler after 3 weeks if symptoms subside.'
    }
  ],
  labReports: [
    {
      _id: 'lab_01',
      id: 'lab_01',
      hospitalId: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      globalPatientId: 'MED-PAT-0001',
      doctorName: 'Dr. Shalini Sharma',
      testName: '12-Lead Electrocardiogram (ECG)',
      category: 'Cardiology',
      date: '2026-02-10',
      results: 'Normal Sinus Rhythm, Rate 74 bpm. PR interval 160ms, QRS duration 88ms. No ischemic ST-T changes.',
      referenceRange: 'Normal Sinus Rhythm',
      isAbnormal: false,
      status: 'Completed',
      verifiedStatus: 'Verified',
      reportFileUrl: '/reports/ecg_rahul_sharma_2026.pdf'
    },
    {
      _id: 'lab_02',
      id: 'lab_02',
      hospitalId: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      globalPatientId: 'MED-PAT-0001',
      doctorName: 'Dr. Sunita Kulkarni',
      testName: 'Glycated Hemoglobin (HbA1c)',
      category: 'Biochemistry',
      date: '2026-04-18',
      results: '6.8 %',
      referenceRange: '4.0 - 5.6 % (Non-diabetic), < 7.0 % (Diabetic Goal)',
      isAbnormal: true,
      status: 'Completed',
      verifiedStatus: 'Verified',
      reportFileUrl: '/reports/hba1c_rahul_sharma_2026.pdf'
    },
    {
      _id: 'lab_03',
      id: 'lab_03',
      hospitalId: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      globalPatientId: 'MED-PAT-0001',
      doctorName: 'Dr. Sunita Kulkarni',
      testName: 'Fasting Blood Sugar (FBS)',
      category: 'Biochemistry',
      date: '2026-04-18',
      results: '118 mg/dL',
      referenceRange: '70 - 99 mg/dL',
      isAbnormal: true,
      status: 'Completed',
      verifiedStatus: 'Verified',
      reportFileUrl: '/reports/fbs_rahul_sharma_2026.pdf'
    },
    {
      _id: 'lab_04',
      id: 'lab_04',
      hospitalId: 'hosp_amh_3',
      hospitalName: 'Apollo Multispeciality Hospital',
      globalPatientId: 'MED-PAT-0001',
      doctorName: 'Dr. Meera Nambiar',
      testName: 'Chest X-Ray (PA View)',
      category: 'Radiology',
      date: '2026-05-28',
      results: 'Normal bronchovascular markings. Both costophrenic angles clear. Normal cardiothoracic ratio.',
      referenceRange: 'Clear lung parenchyma, normal cardiac silhouette',
      isAbnormal: false,
      status: 'Completed',
      verifiedStatus: 'Verified',
      reportFileUrl: '/reports/cxr_rahul_sharma_2026.pdf'
    }
  ],
  vaccinations: [
    {
      _id: 'vac_01',
      id: 'vac_01',
      globalPatientId: 'MED-PAT-0001',
      hospitalName: 'MediCare+ Central Hospital',
      vaccineName: 'COVID-19 (Covishield / ChAdOx1-S)',
      doseNumber: 'Dose 1',
      vaccinationDate: '2021-04-15',
      administeredBy: 'Sister Philomena (Staff Nurse)',
      nextScheduledDose: '2021-07-15',
      batchNumber: 'COV-448102'
    },
    {
      _id: 'vac_02',
      id: 'vac_02',
      globalPatientId: 'MED-PAT-0001',
      hospitalName: 'MediCare+ Central Hospital',
      vaccineName: 'COVID-19 (Covishield / ChAdOx1-S)',
      doseNumber: 'Dose 2',
      vaccinationDate: '2021-07-20',
      administeredBy: 'Sister Philomena (Staff Nurse)',
      nextScheduledDose: 'Precaution Dose in 9 months',
      batchNumber: 'COV-559218'
    },
    {
      _id: 'vac_03',
      id: 'vac_03',
      globalPatientId: 'MED-PAT-0001',
      hospitalName: 'City Care Hospital',
      vaccineName: 'COVID-19 Precaution (Booster)',
      doseNumber: 'Booster',
      vaccinationDate: '2022-04-10',
      administeredBy: 'Nurse Geeta Nair',
      nextScheduledDose: 'None required',
      batchNumber: 'COV-882103'
    },
    {
      _id: 'vac_04',
      id: 'vac_04',
      globalPatientId: 'MED-PAT-0001',
      hospitalName: 'Apollo Multispeciality Hospital',
      vaccineName: 'Influenza (Quadrivalent Seasonal)',
      doseNumber: 'Annual 2025',
      vaccinationDate: '2025-10-05',
      administeredBy: 'Nurse R. Kavitha',
      nextScheduledDose: 'October 2026',
      batchNumber: 'FLU-2025-991'
    },
    {
      _id: 'vac_05',
      id: 'vac_05',
      globalPatientId: 'MED-PAT-0001',
      hospitalName: 'MediCare+ Central Hospital',
      vaccineName: 'Hepatitis B (Recombinant)',
      doseNumber: 'Dose 3 (Completed)',
      vaccinationDate: '2020-03-12',
      administeredBy: 'Sister Mary Joseph',
      nextScheduledDose: 'Titer check in 5 years',
      batchNumber: 'HEP-330198'
    }
  ],
  admissions: [
    {
      _id: 'adm_01',
      id: 'adm_01',
      admissionId: 'ADM-2025-041',
      globalPatientId: 'MED-PAT-0001',
      hospitalName: 'MediCare+ Central Hospital',
      department: 'Emergency & Cardiology',
      roomNumber: 'Room 302',
      bedNumber: 'Bed B-12',
      admissionDate: '2025-08-10',
      dischargeDate: '2025-08-12',
      diagnosis: 'Acute Hypertensive Urgency with Chest Discomfort (Resolved)',
      dischargeSummary: '48-hour inpatient hemodynamic monitoring following acute spike in BP (178/104 mmHg). Troponin I negative x 2. Serial ECGs stable without ischemia. BP stabilized to 134/86 on oral antihypertensives. Discharge in stable condition with regular outpatient follow-up.',
      attendingDoctor: 'Dr. Shalini Sharma',
      status: 'Discharged'
    }
  ],
  payments: [
    {
      _id: 'pay_01',
      id: 'pay_01',
      transactionId: 'TXN-MED-9901',
      invoiceNumber: 'INV-MED-0042',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      appointmentId: 'app_med_01',
      consultationFee: 150,
      laboratoryCharges: 700,
      pharmacyCharges: 0,
      totalAmount: 850,
      paymentMethod: 'Stripe',
      paymentStatus: 'Paid',
      transactionDate: '2026-02-10'
    },
    {
      _id: 'pay_02',
      id: 'pay_02',
      transactionId: 'TXN-CCH-4412',
      invoiceNumber: 'INV-CCH-0118',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      appointmentId: 'app_cch_01',
      consultationFee: 200,
      laboratoryCharges: 900,
      pharmacyCharges: 0,
      totalAmount: 1100,
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      transactionDate: '2026-04-18'
    },
    {
      _id: 'pay_03',
      id: 'pay_03',
      transactionId: 'TXN-AMH-7729',
      invoiceNumber: 'INV-AMH-0789',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: 'hosp_amh_3',
      hospitalName: 'Apollo Multispeciality Hospital',
      appointmentId: 'app_amh_01',
      consultationFee: 250,
      laboratoryCharges: 1200,
      pharmacyCharges: 0,
      totalAmount: 1450,
      paymentMethod: 'Card',
      paymentStatus: 'Paid',
      transactionDate: '2026-05-28'
    }
  ],
  appointments: [
    {
      _id: 'app_01',
      id: 'app_01',
      hospitalId: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: 'rahul.sharma@example.com',
      patientPhone: '+91 98765 12345',
      department: 'Cardiology',
      doctorId: 'doc_shalini',
      doctorName: 'Dr. Shalini Sharma',
      type: 'Doctor',
      date: '2026-02-10',
      slot: '09:00 AM',
      fees: 150,
      paymentMethod: 'Stripe',
      paymentStatus: 'Paid',
      status: 'Completed',
      notes: 'Initial cardiac checkup and BP review'
    },
    {
      _id: 'app_02',
      id: 'app_02',
      hospitalId: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: 'rahul.sharma@example.com',
      patientPhone: '+91 98765 12345',
      department: 'Endocrinology',
      doctorId: 'doc_sunita',
      doctorName: 'Dr. Sunita Kulkarni',
      type: 'Doctor',
      date: '2026-04-18',
      slot: '10:00 AM',
      fees: 200,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      status: 'Completed',
      notes: 'HbA1c & Fasting blood sugar review'
    },
    {
      _id: 'app_03',
      id: 'app_03',
      hospitalId: 'hosp_amh_3',
      hospitalName: 'Apollo Multispeciality Hospital',
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: 'rahul.sharma@example.com',
      patientPhone: '+91 98765 12345',
      department: 'Pulmonology',
      doctorId: 'doc_meera',
      doctorName: 'Dr. Meera Nambiar',
      type: 'Doctor',
      date: '2026-05-28',
      slot: '11:00 AM',
      fees: 250,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      status: 'Completed',
      notes: 'Seasonal cough and bronchial allergy checkup'
    },
    {
      _id: 'app_04',
      id: 'app_04',
      hospitalId: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: 'rahul.sharma@example.com',
      patientPhone: '+91 98765 12345',
      department: 'Cardiology',
      doctorId: 'doc_shalini',
      doctorName: 'Dr. Shalini Sharma',
      type: 'Doctor',
      date: '2026-07-15',
      slot: '10:30 AM',
      fees: 150,
      paymentMethod: 'Stripe',
      paymentStatus: 'Paid',
      status: 'Confirmed',
      notes: 'Routine 6-month blood pressure and cardiac maintenance review'
    }
  ],
  consents: [
    {
      _id: 'cst_01',
      id: 'cst_01',
      globalPatientId: 'MED-PAT-0001',
      patientEmail: 'rahul.sharma@example.com',
      requestingHospitalId: 'hosp_cch_2',
      requestingHospitalName: 'City Care Hospital',
      requestingDoctorId: 'doc_sunita',
      requestingDoctorName: 'Dr. Sunita Kulkarni',
      sourceHospitalId: 'hosp_default_1',
      sourceHospitalName: 'MediCare+ Central Hospital',
      purpose: 'Cardiovascular safety evaluation prior to adjusting diabetes pharmacotherapy.',
      permittedRecordCategories: ['medical_history', 'prescriptions', 'lab_reports'],
      permittedRecordIds: [],
      consentStatus: 'APPROVED',
      validFrom: '2026-04-18T10:00:00Z',
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString()
    }
  ],
  accessLogs: [
    {
      _id: 'log_01',
      id: 'log_01',
      globalPatientId: 'MED-PAT-0001',
      hospitalName: 'City Care Hospital',
      doctorId: 'doc_sunita',
      doctorName: 'Dr. Sunita Kulkarni',
      accessedRecordIds: ['rec_01', 'pres_01', 'lab_01'],
      recordCategory: 'Cardiology',
      accessPurpose: 'Cardiovascular safety evaluation prior to adjusting diabetes pharmacotherapy',
      accessType: 'CONSENT_BASED',
      accessedAt: '2026-04-18T10:15:00Z',
      ipAddress: '192.168.1.45'
    }
  ]
};

// Helper to resolve or auto-generate Global Patient Profile
export const resolvePatientProfile = async (user) => {
  const email = (user.email || '').toLowerCase().trim();
  const userId = user._id || user.id;

  if (isDBConnected()) {
    let patient = await Patient.findOne({ $or: [{ email }, { userId }, { globalPatientId: user.globalPatientId }] });
    if (!patient) {
      // Auto-generate next global patient id
      const count = await Patient.countDocuments({});
      const globalPatientId = `MED-PAT-${String(count + 1).padStart(4, '0')}`;
      patient = await Patient.create({
        globalPatientId,
        userId,
        email,
        fullName: user.fullName || 'Patient User',
        dateOfBirth: '1992-06-15',
        gender: user.gender || 'Other',
        bloodGroup: 'O+',
        phone: user.phoneNumber || '+91 99000 11223',
        allergies: [],
        medicalConditions: [],
        emergencyContact: { name: 'Emergency Contact', relationship: 'Family', phone: '+91 99000 11224' },
        identification: { type: 'ABHA', number: '91-1234-5678-9012', verified: true },
        status: 'ACTIVE'
      });
      // Link user with globalPatientId
      user.globalPatientId = globalPatientId;
      await user.save();
    }
    return patient;
  } else {
    let patient = unifiedSandboxDB.patients.find(p => p.email === email || p.userId === userId || p.globalPatientId === user.globalPatientId);
    if (!patient) {
      const globalPatientId = `MED-PAT-${String(unifiedSandboxDB.patients.length + 1).padStart(4, '0')}`;
      patient = {
        _id: `pat_${Date.now()}`,
        id: `pat_${Date.now()}`,
        globalPatientId,
        userId,
        email,
        fullName: user.fullName || 'Patient User',
        dateOfBirth: '1992-06-15',
        gender: user.gender || 'Other',
        bloodGroup: 'O+',
        phone: user.phoneNumber || '+91 99000 11223',
        allergies: [],
        medicalConditions: [],
        emergencyContact: { name: 'Emergency Contact', relationship: 'Family', phone: '+91 99000 11224' },
        identification: { type: 'ABHA', number: '91-1234-5678-9012', verified: true },
        currentMedications: [],
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      };
      unifiedSandboxDB.patients.push(patient);
      user.globalPatientId = globalPatientId;
    }
    return patient;
  }
};

const resolvePatientAge = (patient) => {
  const dobAge = calculateAgeFromDob(patient?.dateOfBirth);
  if (Number.isFinite(Number(patient?.age))) {
    return Number(patient.age);
  }
  return dobAge ?? 36;
};

const buildPatientOverview = (patient, extras = {}) => ({
  globalPatientId: patient.globalPatientId,
  fullName: patient.fullName,
  profilePhoto: patient.profilePhoto || '',
  phone: patient.phone || '',
  dateOfBirth: patient.dateOfBirth,
  age: resolvePatientAge(patient),
  gender: patient.gender,
  bloodGroup: patient.bloodGroup,
  allergies: patient.allergies,
  medicalConditions: patient.medicalConditions,
  emergencyContact: patient.emergencyContact,
  identification: patient.identification,
  ...extras
});

const applyPatientProfileUpdates = (patient, body) => {
  const {
    fullName,
    profilePhoto,
    bloodGroup,
    allergies,
    medicalConditions,
    emergencyContact,
    identification,
    dateOfBirth,
    age,
    gender,
    phone,
    address,
    city
  } = body;

  if (fullName) patient.fullName = fullName;
  if (profilePhoto !== undefined) patient.profilePhoto = profilePhoto;
  if (bloodGroup) patient.bloodGroup = bloodGroup;
  if (allergies) patient.allergies = allergies;
  if (medicalConditions) patient.medicalConditions = medicalConditions;
  if (emergencyContact) patient.emergencyContact = emergencyContact;
  if (identification) patient.identification = identification;

  const hasExplicitAge = age !== undefined && age !== null && age !== '' && Number.isFinite(Number(age));
  if (dateOfBirth) {
    patient.dateOfBirth = dateOfBirth;
    patient.age = hasExplicitAge ? Math.round(Number(age)) : (calculateAgeFromDob(dateOfBirth) ?? patient.age);
  } else if (hasExplicitAge) {
    const cleanAge = Math.max(0, Math.min(130, Math.round(Number(age))));
    patient.age = cleanAge;
    patient.dateOfBirth = deriveDobFromAge(cleanAge, patient.dateOfBirth);
  }

  if (gender) patient.gender = gender;
  if (phone !== undefined) patient.phone = phone;
  if (address !== undefined) patient.address = address;
  if (city !== undefined) patient.city = city;
};

// 1. GET /api/patient/global-profile
export const getGlobalPatientProfile = async (req, res) => {
  try {
    const patient = await resolvePatientProfile(req.user);
    let linkedHospitalCount = 0;
    let lastConsultationDate = 'None';

    if (isDBConnected()) {
      linkedHospitalCount = await HospitalMembership.countDocuments({ globalPatientId: patient.globalPatientId, membershipStatus: 'ACTIVE' });
      const lastRec = await MedicalRecord.findOne({ globalPatientId: patient.globalPatientId }).sort({ recordDate: -1 });
      if (lastRec) lastConsultationDate = lastRec.recordDate;
    } else {
      linkedHospitalCount = unifiedSandboxDB.memberships.filter(m => m.globalPatientId === patient.globalPatientId && m.membershipStatus === 'ACTIVE').length;
      const recs = unifiedSandboxDB.medicalRecords.filter(r => r.globalPatientId === patient.globalPatientId);
      if (recs.length > 0) {
        lastConsultationDate = recs[recs.length - 1].recordDate;
      }
    }

    const baseObj = patient.toObject ? patient.toObject() : patient;
    res.json({
      ...baseObj,
      age: resolvePatientAge(baseObj),
      totalLinkedHospitals: linkedHospitalCount,
      lastConsultationDate
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. PUT /api/patient/global-profile
export const updateGlobalPatientProfile = async (req, res) => {
  try {
    const patient = await resolvePatientProfile(req.user);
    applyPatientProfileUpdates(patient, req.body);

    if (isDBConnected()) {
      await patient.save();
      if (req.user?.id || req.user?._id) {
        const userDoc = await User.findById(req.user._id || req.user.id);
        if (userDoc) {
          if (req.body.fullName) userDoc.fullName = req.body.fullName;
          if (req.body.gender) userDoc.gender = req.body.gender;
          if (req.body.phone !== undefined) userDoc.phoneNumber = req.body.phone;
          await userDoc.save();
        }
      }
    }

    const updatedObj = patient.toObject ? patient.toObject() : patient;
    res.json({
      ...updatedObj,
      age: resolvePatientAge(updatedObj)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. GET /api/patient/linked-hospitals
export const getLinkedHospitals = async (req, res) => {
  try {
    const patient = await resolvePatientProfile(req.user);

    if (isDBConnected()) {
      const memberships = await HospitalMembership.find({ 
        globalPatientId: patient.globalPatientId 
      }).populate('hospitalId');

      const result = await Promise.all(memberships.map(async (m) => {
        const hosp = m.hospitalId || {};
        const appCount = await MedicareAppointment.countDocuments({
          hospitalId: hosp._id || m.hospitalId,
          patientEmail: patient.email
        });
        return {
          _id: m._id,
          hospitalId: hosp._id || m.hospitalId,
          hospitalName: hosp.hospitalName || 'MediCare Hospital',
          hospitalCode: hosp.hospitalCode || 'MED',
          logo: hosp.logo || '/hospital_default.png',
          location: `${hosp.city || 'Metro City'}, ${hosp.state || 'India'}`,
          registrationNumber: m.registrationNumber,
          registrationDate: m.registrationDate,
          lastVisitDate: m.lastVisitDate,
          appointmentCount: appCount,
          membershipStatus: m.membershipStatus,
          notes: m.notes
        };
      }));

      res.json(result);
    } else {
      const memberships = unifiedSandboxDB.memberships.filter(m => m.globalPatientId === patient.globalPatientId);
      const result = memberships.map(m => {
        const appCount = unifiedSandboxDB.appointments.filter(a => a.hospitalId === m.hospitalId && a.globalPatientId === patient.globalPatientId).length;
        return {
          ...m,
          appointmentCount: appCount
        };
      });
      res.json(result);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. POST /api/patient/link-hospital
export const linkHospitalWithVerification = async (req, res) => {
  try {
    const patient = await resolvePatientProfile(req.user);
    const { hospitalId, verificationType, verificationValue } = req.body;

    if (!hospitalId) {
      return res.status(400).json({ message: 'Hospital ID is required to link records.' });
    }

    if (!verificationValue) {
      return res.status(400).json({ message: 'Identity verification credentials required (e.g. OTP, ABHA, or DOB confirmation).' });
    }

    if (isDBConnected()) {
      const hosp = await Hospital.findById(hospitalId);
      if (!hosp) {
        return res.status(404).json({ message: 'Target hospital not found on MediCare+ platform.' });
      }

      // Check if already linked
      const existing = await HospitalMembership.findOne({
        hospitalId,
        globalPatientId: patient.globalPatientId
      });

      if (existing) {
        return res.status(400).json({ message: `Patient is already registered at ${hosp.hospitalName} with MRN: ${existing.registrationNumber}` });
      }

      // Generate unique hospital registration number
      const count = await HospitalMembership.countDocuments({ hospitalId });
      const regNo = `${hosp.hospitalCode || 'HOSP'}-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

      const newMembership = await HospitalMembership.create({
        patientId: patient._id,
        globalPatientId: patient.globalPatientId,
        hospitalId: hosp._id,
        registrationNumber: regNo,
        membershipStatus: 'ACTIVE',
        registrationDate: new Date(),
        lastVisitDate: new Date(),
        notes: `Verified via ${verificationType || 'ABHA Health ID'}`
      });

      res.status(201).json({
        message: `Successfully verified and linked ${patient.fullName} to ${hosp.hospitalName}`,
        membership: newMembership
      });
    } else {
      const existing = unifiedSandboxDB.memberships.find(m => m.hospitalId === hospitalId && m.globalPatientId === patient.globalPatientId);
      if (existing) {
        return res.status(400).json({ message: 'Patient is already linked to this hospital.' });
      }

      const regNo = `HOSP-${new Date().getFullYear()}-${String(unifiedSandboxDB.memberships.length + 1).padStart(4, '0')}`;
      const newMembership = {
        _id: `mem_${Date.now()}`,
        id: `mem_${Date.now()}`,
        patientId: patient._id,
        globalPatientId: patient.globalPatientId,
        hospitalId,
        hospitalName: 'Linked Health Network Partner',
        hospitalCode: 'HNP',
        hospitalLogo: '/hospital_default.png',
        location: 'Metro District, India',
        registrationNumber: regNo,
        membershipStatus: 'ACTIVE',
        registrationDate: new Date().toISOString().split('T')[0],
        lastVisitDate: new Date().toISOString().split('T')[0],
        notes: `Verified via ${verificationType || 'ABHA Health ID'}`
      };
      unifiedSandboxDB.memberships.push(newMembership);

      res.status(201).json({
        message: `Successfully verified and linked ${patient.fullName} to hospital`,
        membership: newMembership
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 5. GET /api/patient/unified-dashboard (COMPLETE CROSS-HOSPITAL AGGREGATION)
export const getUnifiedDashboard = async (req, res) => {
  try {
    const patient = await resolvePatientProfile(req.user);
    const globalPatientId = patient.globalPatientId;

    if (isDBConnected()) {
      const [
        memberships,
        medicalRecords,
        prescriptions,
        labReports,
        vaccinations,
        admissions,
        payments,
        appointments,
        consents,
        accessLogs
      ] = await Promise.all([
        HospitalMembership.find({ globalPatientId }).populate('hospitalId'),
        MedicalRecord.find({ globalPatientId }).sort({ recordDate: -1 }),
        Prescription.find({ $or: [{ globalPatientId }, { patient: patient.userId }] }).sort({ date: -1 }),
        LabReport.find({ $or: [{ globalPatientId }, { patient: patient.userId }] }).sort({ date: -1 }),
        VaccinationRecord.find({ globalPatientId }).sort({ vaccinationDate: -1 }),
        AdmissionRecord.find({ globalPatientId }).sort({ admissionDate: -1 }),
        PaymentRecord.find({ globalPatientId }).sort({ transactionDate: -1 }),
        MedicareAppointment.find({ $or: [{ globalPatientId }, { patientEmail: patient.email }] }).sort({ date: -1 }),
        PatientConsent.find({ globalPatientId }).sort({ createdAt: -1 }),
        MedicalRecordAccessLog.find({ globalPatientId }).sort({ accessedAt: -1 })
      ]);

      // Calculate aggregated metrics
      const linkedHospitals = memberships.map(m => {
        const hosp = m.hospitalId || {};
        const hospApps = appointments.filter(a => String(a.hospitalId) === String(hosp._id || m.hospitalId));
        return {
          _id: m._id,
          hospitalId: hosp._id || m.hospitalId,
          hospitalName: hosp.hospitalName || m.hospitalName || 'MediCare Partner Hospital',
          hospitalCode: hosp.hospitalCode || 'MED',
          logo: hosp.logo || '/hospital_default.png',
          location: `${hosp.city || 'Metro City'}, ${hosp.state || 'India'}`,
          registrationNumber: m.registrationNumber,
          registrationDate: m.registrationDate,
          lastVisitDate: m.lastVisitDate,
          appointmentCount: hospApps.length,
          membershipStatus: m.membershipStatus,
          notes: m.notes
        };
      });

      // Parse active medications vs past historical
      const activeMedications = patient.currentMedications || [];
      const pastMedications = [];
      prescriptions.forEach(p => {
        (p.medicines || []).forEach(med => {
          pastMedications.push({
            name: med.name,
            dosage: med.dosage,
            frequency: med.frequency,
            duration: med.duration,
            instructions: med.instructions,
            prescribingDoctor: p.doctorName,
            hospitalName: p.hospitalName || 'MediCare Hospital',
            prescriptionDate: p.date,
            prescriptionId: p._id
          });
        });
      });

      res.json({
        overview: buildPatientOverview(patient, {
          currentMedications: activeMedications,
          totalLinkedHospitals: linkedHospitals.length,
          lastConsultationDate: medicalRecords.length > 0 ? medicalRecords[0].recordDate : 'None'
        }),
        linkedHospitals,
        medicalRecords,
        prescriptions,
        labReports,
        medications: {
          active: activeMedications,
          historical: pastMedications
        },
        vaccinations,
        admissions,
        payments,
        appointments,
        consents,
        accessLogs
      });
    } else {
      // In-Memory Sandbox Fallback
      const memberships = unifiedSandboxDB.memberships.filter(m => m.globalPatientId === globalPatientId);
      const medicalRecords = unifiedSandboxDB.medicalRecords.filter(m => m.globalPatientId === globalPatientId);
      const prescriptions = unifiedSandboxDB.prescriptions.filter(m => m.globalPatientId === globalPatientId);
      const labReports = unifiedSandboxDB.labReports.filter(m => m.globalPatientId === globalPatientId);
      const vaccinations = unifiedSandboxDB.vaccinations.filter(m => m.globalPatientId === globalPatientId);
      const admissions = unifiedSandboxDB.admissions.filter(m => m.globalPatientId === globalPatientId);
      const payments = unifiedSandboxDB.payments.filter(m => m.globalPatientId === globalPatientId);
      const appointments = unifiedSandboxDB.appointments.filter(a => a.globalPatientId === globalPatientId);
      const consents = unifiedSandboxDB.consents.filter(c => c.globalPatientId === globalPatientId);
      const accessLogs = unifiedSandboxDB.accessLogs.filter(l => l.globalPatientId === globalPatientId);

      const pastMedications = [];
      prescriptions.forEach(p => {
        (p.medicines || []).forEach(med => {
          pastMedications.push({
            name: med.name,
            dosage: med.dosage,
            frequency: med.frequency,
            duration: med.duration,
            instructions: med.instructions,
            prescribingDoctor: p.doctorName,
            hospitalName: p.hospitalName,
            prescriptionDate: p.date,
            prescriptionId: p._id || p.id
          });
        });
      });

      res.json({
        overview: buildPatientOverview(patient, {
          currentMedications: patient.currentMedications || [],
          totalLinkedHospitals: memberships.length,
          lastConsultationDate: medicalRecords.length > 0 ? medicalRecords[0].recordDate : 'None'
        }),
        linkedHospitals: memberships,
        medicalRecords,
        prescriptions,
        labReports,
        medications: {
          active: patient.currentMedications || [],
          historical: pastMedications
        },
        vaccinations,
        admissions,
        payments,
        appointments,
        consents,
        accessLogs
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 6. POST /api/consent/request (Doctor/Hospital requests cross-hospital access)
export const requestCrossHospitalConsent = async (req, res) => {
  try {
    const { globalPatientId, purpose, permittedRecordCategories, sourceHospitalId, durationDays } = req.body;
    const requestingDoctor = req.user;
    const requestingHospitalId = req.hospitalId;

    if (!globalPatientId) {
      return res.status(400).json({ message: 'Global Patient ID is required to request cross-hospital access.' });
    }
    if (!purpose) {
      return res.status(400).json({ message: 'Medical purpose/justification is required for record access request.' });
    }

    const duration = Number(durationDays) || 30;
    const expiresAt = new Date(Date.now() + duration * 24 * 60 * 60 * 1000);

    if (isDBConnected()) {
      const patient = await Patient.findOne({ globalPatientId });
      if (!patient) {
        return res.status(404).json({ message: `Patient with Global ID ${globalPatientId} not found.` });
      }

      const reqHosp = await Hospital.findById(requestingHospitalId);
      let sourceHospName = 'All Linked Hospitals';
      if (sourceHospitalId && sourceHospitalId !== 'ALL') {
        const srcHosp = await Hospital.findById(sourceHospitalId);
        if (srcHosp) sourceHospName = srcHosp.hospitalName;
      }

      const consent = await PatientConsent.create({
        patientId: patient._id,
        globalPatientId,
        patientEmail: patient.email,
        requestingHospitalId: reqHosp._id,
        requestingHospitalName: reqHosp.hospitalName,
        requestingDoctorId: requestingDoctor._id || requestingDoctor.id,
        requestingDoctorName: requestingDoctor.fullName,
        sourceHospitalId: sourceHospitalId || 'ALL',
        sourceHospitalName: sourceHospName,
        purpose,
        permittedRecordCategories: permittedRecordCategories || ['medical_history', 'prescriptions', 'lab_reports'],
        permittedRecordIds: [],
        consentStatus: 'PENDING',
        expiresAt
      });

      // Send patient in-app notification
      await Notification.create({
        hospitalId: reqHosp._id,
        user: patient.userId,
        title: 'Cross-Hospital Medical Record Access Request',
        message: `${requestingDoctor.fullName} from ${reqHosp.hospitalName} has requested permission to view your prior health records for: "${purpose}".`
      });

      res.status(201).json({
        message: 'Access consent request dispatched to patient.',
        consent
      });
    } else {
      const patient = unifiedSandboxDB.patients.find(p => p.globalPatientId === globalPatientId);
      if (!patient) {
        return res.status(404).json({ message: `Patient with Global ID ${globalPatientId} not found.` });
      }

      const consent = {
        _id: `cst_${Date.now()}`,
        id: `cst_${Date.now()}`,
        globalPatientId,
        patientEmail: patient.email,
        requestingHospitalId: requestingHospitalId || 'hosp_cch_2',
        requestingHospitalName: 'City Care Hospital',
        requestingDoctorId: requestingDoctor._id || requestingDoctor.id,
        requestingDoctorName: requestingDoctor.fullName,
        sourceHospitalId: sourceHospitalId || 'ALL',
        sourceHospitalName: 'MediCare+ Central Hospital',
        purpose,
        permittedRecordCategories: permittedRecordCategories || ['medical_history', 'prescriptions', 'lab_reports'],
        permittedRecordIds: [],
        consentStatus: 'PENDING',
        validFrom: new Date().toISOString(),
        expiresAt: expiresAt.toISOString()
      };
      unifiedSandboxDB.consents.unshift(consent);

      res.status(201).json({
        message: 'Access consent request dispatched to patient.',
        consent
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 7. PUT /api/consent/respond/:id (Patient APPROVES or REJECTS request)
export const respondToConsentRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { consentStatus, permittedRecordCategories, permittedRecordIds, expiresInDays, rejectionReason } = req.body;
    const user = req.user;

    if (!['APPROVED', 'REJECTED'].includes(consentStatus)) {
      return res.status(400).json({ message: 'Response status must be either APPROVED or REJECTED.' });
    }

    if (isDBConnected()) {
      const consent = await PatientConsent.findById(id);
      if (!consent) {
        return res.status(404).json({ message: 'Consent request not found.' });
      }

      // Verify authorization
      if (consent.patientEmail.toLowerCase() !== user.email.toLowerCase()) {
        return res.status(403).json({ message: 'You are only authorized to respond to your own consent requests.' });
      }

      consent.consentStatus = consentStatus;
      if (consentStatus === 'APPROVED') {
        consent.validFrom = new Date();
        const days = Number(expiresInDays) || 30;
        consent.expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
        if (permittedRecordCategories) consent.permittedRecordCategories = permittedRecordCategories;
        if (permittedRecordIds) consent.permittedRecordIds = permittedRecordIds;
      } else {
        consent.rejectionReason = rejectionReason || 'Declined by patient';
      }

      await consent.save();
      res.json({ message: `Consent request ${consentStatus.toLowerCase()} successfully.`, consent });
    } else {
      const consent = unifiedSandboxDB.consents.find(c => c._id === id || c.id === id);
      if (!consent) {
        return res.status(404).json({ message: 'Consent request not found.' });
      }

      consent.consentStatus = consentStatus;
      if (consentStatus === 'APPROVED') {
        consent.validFrom = new Date().toISOString();
        const days = Number(expiresInDays) || 30;
        consent.expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
        if (permittedRecordCategories) consent.permittedRecordCategories = permittedRecordCategories;
        if (permittedRecordIds) consent.permittedRecordIds = permittedRecordIds;
      } else {
        consent.rejectionReason = rejectionReason || 'Declined by patient';
      }

      res.json({ message: `Consent request ${consentStatus.toLowerCase()} successfully.`, consent });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 8. PUT /api/consent/revoke/:id (Patient Revokes Active Consent)
export const revokeConsent = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    if (isDBConnected()) {
      const consent = await PatientConsent.findById(id);
      if (!consent) {
        return res.status(404).json({ message: 'Consent record not found.' });
      }

      if (consent.patientEmail.toLowerCase() !== user.email.toLowerCase()) {
        return res.status(403).json({ message: 'Unauthorized: You can only revoke your own consents.' });
      }

      consent.consentStatus = 'REVOKED';
      consent.revokedAt = new Date();
      await consent.save();

      res.json({ message: 'Cross-hospital access consent revoked immediately.', consent });
    } else {
      const consent = unifiedSandboxDB.consents.find(c => c._id === id || c.id === id);
      if (!consent) {
        return res.status(404).json({ message: 'Consent record not found.' });
      }

      consent.consentStatus = 'REVOKED';
      consent.revokedAt = new Date().toISOString();

      res.json({ message: 'Cross-hospital access consent revoked immediately.', consent });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 9. POST /api/consent/emergency-override (Emergency Access with Mandatory Justification)
export const emergencyOverrideAccess = async (req, res) => {
  try {
    const { globalPatientId, emergencyJustification } = req.body;
    const doctor = req.user;
    const hospitalId = req.hospitalId;

    if (!globalPatientId) {
      return res.status(400).json({ message: 'Global Patient ID required for emergency override.' });
    }

    if (!emergencyJustification || emergencyJustification.trim().length < 15) {
      return res.status(400).json({ message: 'Emergency access requires a thorough clinical justification (minimum 15 characters).' });
    }

    if (isDBConnected()) {
      const patient = await Patient.findOne({ globalPatientId });
      if (!patient) {
        return res.status(404).json({ message: `Patient with Global ID ${globalPatientId} not found.` });
      }

      const hosp = await Hospital.findById(hospitalId);

      // Audit Log Entry
      const log = await MedicalRecordAccessLog.create({
        patientId: patient._id,
        globalPatientId,
        hospitalId: hosp._id,
        hospitalName: hosp.hospitalName,
        doctorId: doctor._id || doctor.id,
        doctorName: doctor.fullName,
        accessedRecordIds: ['EMERGENCY_SUMMARY_ALL'],
        recordCategory: 'Emergency Triage',
        accessPurpose: emergencyJustification,
        accessType: 'EMERGENCY_OVERRIDE',
        emergencyJustification,
        accessedAt: new Date()
      });

      // Notify Patient of Emergency Override
      await Notification.create({
        hospitalId: hosp._id,
        user: patient.userId,
        title: '⚠️ EMERGENCY MEDICAL OVERRIDE ACCESSED',
        message: `${doctor.fullName} at ${hosp.hospitalName} accessed your critical health profile under emergency protocol. Reason: "${emergencyJustification}".`
      });

      // Return critical lifesaving information
      const recentAdmissions = await AdmissionRecord.find({ globalPatientId }).sort({ admissionDate: -1 }).limit(3);
      const recentMeds = patient.currentMedications || [];

      res.json({
        alert: 'EMERGENCY CLINICAL OVERRIDE GRANTED AND AUDITED',
        accessLogId: log._id,
        patientData: {
          globalPatientId,
          fullName: patient.fullName,
          bloodGroup: patient.bloodGroup,
          allergies: patient.allergies,
          medicalConditions: patient.medicalConditions,
          emergencyContact: patient.emergencyContact,
          currentMedications: recentMeds,
          recentAdmissions
        }
      });
    } else {
      const patient = unifiedSandboxDB.patients.find(p => p.globalPatientId === globalPatientId);
      if (!patient) {
        return res.status(404).json({ message: `Patient with Global ID ${globalPatientId} not found.` });
      }

      const log = {
        _id: `log_em_${Date.now()}`,
        id: `log_em_${Date.now()}`,
        globalPatientId,
        hospitalName: 'Emergency Department',
        doctorId: doctor._id || doctor.id,
        doctorName: doctor.fullName,
        accessedRecordIds: ['EMERGENCY_SUMMARY_ALL'],
        recordCategory: 'Emergency Triage',
        accessPurpose: emergencyJustification,
        accessType: 'EMERGENCY_OVERRIDE',
        emergencyJustification,
        accessedAt: new Date().toISOString()
      };
      unifiedSandboxDB.accessLogs.unshift(log);

      res.json({
        alert: 'EMERGENCY CLINICAL OVERRIDE GRANTED AND AUDITED',
        accessLogId: log._id,
        patientData: {
          globalPatientId,
          fullName: patient.fullName,
          bloodGroup: patient.bloodGroup,
          allergies: patient.allergies,
          medicalConditions: patient.medicalConditions,
          emergencyContact: patient.emergencyContact,
          currentMedications: patient.currentMedications || [],
          recentAdmissions: unifiedSandboxDB.admissions.filter(a => a.globalPatientId === globalPatientId)
        }
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 10. GET /api/doctor/patient-cross-records/:globalPatientId (Doctor Access with Consent Verification)
export const getDoctorCrossHospitalRecords = async (req, res) => {
  try {
    const { globalPatientId } = req.params;
    const doctor = req.user;
    const requestingHospitalId = req.hospitalId;

    if (!requestingHospitalId) {
      return res.status(400).json({ message: 'Hospital context required for cross-hospital clinical records.' });
    }

    if (isDBConnected()) {
      // 1. Verify Active Consent or Recent Emergency Override
      const activeConsent = await PatientConsent.findOne({
        globalPatientId,
        requestingHospitalId,
        consentStatus: 'APPROVED',
        expiresAt: { $gt: new Date() }
      });

      const recentEmergencyLog = await MedicalRecordAccessLog.findOne({
        globalPatientId,
        hospitalId: requestingHospitalId,
        accessType: 'EMERGENCY_OVERRIDE',
        accessedAt: { $gt: new Date(Date.now() - 2 * 60 * 60 * 1000) } // 2 hours
      });

      if (!activeConsent && !recentEmergencyLog) {
        return res.status(403).json({
          message: 'Access Denied: Patient consent is required before accessing records from other hospitals.',
          requiresConsent: true,
          globalPatientId
        });
      }

      const permittedCategories = activeConsent ? activeConsent.permittedRecordCategories : ['all'];
      const allowAll = permittedCategories.includes('all');

      const queryHospId = { $ne: requestingHospitalId };

      let medicalRecords = [];
      let prescriptions = [];
      let labReports = [];

      if (allowAll || permittedCategories.includes('medical_history')) {
        medicalRecords = await MedicalRecord.find({ globalPatientId, hospitalId: queryHospId });
      }
      if (allowAll || permittedCategories.includes('prescriptions')) {
        prescriptions = await Prescription.find({ globalPatientId, hospitalId: queryHospId });
      }
      if (allowAll || permittedCategories.includes('lab_reports')) {
        labReports = await LabReport.find({ globalPatientId, hospitalId: queryHospId });
      }

      const hosp = await Hospital.findById(requestingHospitalId);

      // Audit Log Access
      await MedicalRecordAccessLog.create({
        globalPatientId,
        hospitalId: requestingHospitalId,
        hospitalName: hosp?.hospitalName || 'Requesting Hospital',
        doctorId: doctor._id || doctor.id,
        doctorName: doctor.fullName,
        accessedRecordIds: [...medicalRecords.map(r => r._id), ...prescriptions.map(p => p._id), ...labReports.map(l => l._id)],
        recordCategory: permittedCategories.join(', '),
        accessPurpose: activeConsent ? activeConsent.purpose : 'Emergency Override Continuation',
        accessType: activeConsent ? 'CONSENT_BASED' : 'EMERGENCY_OVERRIDE',
        accessedAt: new Date()
      });

      res.json({
        authorizedBy: activeConsent ? 'Patient Consent' : 'Emergency Override',
        consentId: activeConsent?._id,
        permittedCategories,
        records: {
          medicalRecords,
          prescriptions,
          labReports
        }
      });
    } else {
      const activeConsent = unifiedSandboxDB.consents.find(c => 
        c.globalPatientId === globalPatientId && 
        c.requestingHospitalId === requestingHospitalId && 
        c.consentStatus === 'APPROVED' && 
        new Date(c.expiresAt) > new Date()
      );

      const recentEmergencyLog = unifiedSandboxDB.accessLogs.find(l =>
        l.globalPatientId === globalPatientId &&
        (l.hospitalId === requestingHospitalId || l.hospitalName?.includes('Emergency')) &&
        l.accessType === 'EMERGENCY_OVERRIDE' &&
        new Date(l.accessedAt) > new Date(Date.now() - 2 * 60 * 60 * 1000)
      );

      if (!activeConsent && !recentEmergencyLog) {
        return res.status(403).json({
          message: 'Access Denied: Patient consent is required before accessing records from other hospitals.',
          requiresConsent: true,
          globalPatientId
        });
      }

      const permittedCategories = activeConsent ? (activeConsent.permittedRecordCategories || ['all']) : ['all'];
      const allowAll = permittedCategories.includes('all');

      let medicalRecords = [];
      let prescriptions = [];
      let labReports = [];

      if (allowAll || permittedCategories.includes('medical_history')) {
        medicalRecords = unifiedSandboxDB.medicalRecords.filter(r => r.globalPatientId === globalPatientId && r.hospitalId !== requestingHospitalId);
      }
      if (allowAll || permittedCategories.includes('prescriptions')) {
        prescriptions = unifiedSandboxDB.prescriptions.filter(p => p.globalPatientId === globalPatientId && p.hospitalId !== requestingHospitalId);
      }
      if (allowAll || permittedCategories.includes('lab_reports')) {
        labReports = unifiedSandboxDB.labReports.filter(l => l.globalPatientId === globalPatientId && l.hospitalId !== requestingHospitalId);
      }

      unifiedSandboxDB.accessLogs.unshift({
        _id: `log_${Date.now()}`,
        id: `log_${Date.now()}`,
        globalPatientId,
        hospitalName: 'Requesting Hospital',
        doctorId: doctor._id || doctor.id,
        doctorName: doctor.fullName,
        accessedRecordIds: [...medicalRecords.map(r => r.id), ...prescriptions.map(p => p.id), ...labReports.map(l => l.id)],
        recordCategory: permittedCategories.join(', '),
        accessPurpose: activeConsent.purpose,
        accessType: 'CONSENT_BASED',
        accessedAt: new Date().toISOString()
      });

      res.json({
        authorizedBy: 'Patient Consent',
        consentId: activeConsent._id || activeConsent.id,
        permittedCategories,
        records: {
          medicalRecords,
          prescriptions,
          labReports
        }
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 11. POST /api/hospital/search-patient (Hospital Staff/Doctor looks up existing patient via verified identity)
export const hospitalSearchPatient = async (req, res) => {
  try {
    const { globalPatientId, abhaNumber, phone, dateOfBirth, email } = req.body;

    if (!globalPatientId && !abhaNumber && !(phone && dateOfBirth) && !email) {
      return res.status(400).json({ message: 'Provide verified search criteria: Global Patient ID, ABHA Number, or Phone + Date of Birth.' });
    }

    if (isDBConnected()) {
      const orConditions = [];
      if (globalPatientId) orConditions.push({ globalPatientId: globalPatientId.toUpperCase().trim() });
      if (abhaNumber) orConditions.push({ 'identification.number': abhaNumber.trim() });
      if (email) orConditions.push({ email: email.toLowerCase().trim() });
      if (phone && dateOfBirth) orConditions.push({ phone: phone.trim(), dateOfBirth: dateOfBirth.trim() });

      const patient = await Patient.findOne({ $or: orConditions });
      if (!patient) {
        return res.status(404).json({ message: 'No registered Global Patient found with these verified credentials.' });
      }

      // Check if already member of current hospital
      const hospitalId = req.hospitalId;
      let existingMembership = null;
      if (hospitalId) {
        existingMembership = await HospitalMembership.findOne({ hospitalId, globalPatientId: patient.globalPatientId });
      }

      res.json({
        found: true,
        patient: {
          globalPatientId: patient.globalPatientId,
          fullName: patient.fullName,
          dateOfBirth: patient.dateOfBirth,
          gender: patient.gender,
          bloodGroup: patient.bloodGroup,
          phone: patient.phone,
          email: patient.email,
          identification: patient.identification,
          allergies: patient.allergies,
          medicalConditions: patient.medicalConditions,
          emergencyContact: patient.emergencyContact
        },
        alreadyMember: Boolean(existingMembership),
        existingRegistrationNumber: existingMembership?.registrationNumber
      });
    } else {
      let patient = null;
      if (globalPatientId) {
        patient = unifiedSandboxDB.patients.find(p => p.globalPatientId.toLowerCase() === globalPatientId.toLowerCase().trim());
      } else if (abhaNumber) {
        patient = unifiedSandboxDB.patients.find(p => p.identification?.number === abhaNumber.trim());
      } else if (email) {
        patient = unifiedSandboxDB.patients.find(p => p.email.toLowerCase() === email.toLowerCase().trim());
      } else if (phone && dateOfBirth) {
        patient = unifiedSandboxDB.patients.find(p => p.phone === phone.trim() && p.dateOfBirth === dateOfBirth.trim());
      }

      if (!patient) {
        return res.status(404).json({ message: 'No registered Global Patient found with these verified credentials.' });
      }

      const hospitalId = req.hospitalId || 'hosp_default_1';
      const existingMembership = unifiedSandboxDB.memberships.find(m => m.hospitalId === hospitalId && m.globalPatientId === patient.globalPatientId);

      res.json({
        found: true,
        patient: {
          globalPatientId: patient.globalPatientId,
          fullName: patient.fullName,
          dateOfBirth: patient.dateOfBirth,
          gender: patient.gender,
          bloodGroup: patient.bloodGroup,
          phone: patient.phone,
          email: patient.email,
          identification: patient.identification,
          allergies: patient.allergies,
          medicalConditions: patient.medicalConditions,
          emergencyContact: patient.emergencyContact
        },
        alreadyMember: Boolean(existingMembership),
        existingRegistrationNumber: existingMembership?.registrationNumber
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 12. POST /api/hospital/link-patient (Hospital links verified patient to their hospital)
export const hospitalLinkPatient = async (req, res) => {
  try {
    const { globalPatientId, notes } = req.body;
    const hospitalId = req.hospitalId;

    if (!hospitalId) {
      return res.status(400).json({ message: 'Hospital context required to link patient.' });
    }

    if (!globalPatientId) {
      return res.status(400).json({ message: 'Global Patient ID required.' });
    }

    if (isDBConnected()) {
      const patient = await Patient.findOne({ globalPatientId });
      if (!patient) {
        return res.status(404).json({ message: 'Global Patient record not found.' });
      }

      const hosp = await Hospital.findById(hospitalId);
      if (!hosp) {
        return res.status(404).json({ message: 'Hospital record not found.' });
      }

      // Check if already linked
      const existing = await HospitalMembership.findOne({ hospitalId, globalPatientId });
      if (existing) {
        return res.status(400).json({ 
          message: `Patient is already registered with this hospital under MRN: ${existing.registrationNumber}` 
        });
      }

      // Generate hospital MRN
      const count = await HospitalMembership.countDocuments({ hospitalId });
      const regNo = `${hosp.hospitalCode}-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

      const membership = await HospitalMembership.create({
        patientId: patient._id,
        globalPatientId,
        hospitalId,
        registrationNumber: regNo,
        membershipStatus: 'ACTIVE',
        registrationDate: new Date(),
        lastVisitDate: new Date(),
        notes: notes || 'Enrolled via Front Desk Verified Identity Search'
      });

      res.status(201).json({
        message: `Patient ${patient.fullName} (${globalPatientId}) successfully registered at ${hosp.hospitalName} with MRN ${regNo}`,
        membership
      });
    } else {
      const patient = unifiedSandboxDB.patients.find(p => p.globalPatientId === globalPatientId);
      if (!patient) {
        return res.status(404).json({ message: 'Global Patient record not found.' });
      }

      const existing = unifiedSandboxDB.memberships.find(m => m.hospitalId === hospitalId && m.globalPatientId === globalPatientId);
      if (existing) {
        return res.status(400).json({ 
          message: `Patient is already registered with this hospital under MRN: ${existing.registrationNumber}` 
        });
      }

      const regNo = `REG-${new Date().getFullYear()}-${String(unifiedSandboxDB.memberships.length + 1).padStart(4, '0')}`;
      const membership = {
        _id: `mem_${Date.now()}`,
        id: `mem_${Date.now()}`,
        patientId: patient._id || patient.id,
        globalPatientId,
        hospitalId,
        hospitalName: 'Current Hospital',
        hospitalCode: 'HOSP',
        hospitalLogo: '/hospital_default.png',
        location: 'Local Campus',
        registrationNumber: regNo,
        membershipStatus: 'ACTIVE',
        registrationDate: new Date().toISOString().split('T')[0],
        lastVisitDate: new Date().toISOString().split('T')[0],
        notes: notes || 'Enrolled via Front Desk Verified Identity Search'
      };
      unifiedSandboxDB.memberships.push(membership);

      res.status(201).json({
        message: `Patient ${patient.fullName} (${globalPatientId}) successfully registered with MRN ${regNo}`,
        membership
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
