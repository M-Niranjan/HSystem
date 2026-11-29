import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import Hospital from '../models/Hospital.js';
import User from '../models/User.js';
import { DoctorProfile, MedicareAppointment } from '../models/MedicareEntities.js';
import { Prescription, LabReport } from '../models/HospitalEntities.js';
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

dotenv.config();

export const seedUnifiedPatientData = async () => {
  console.log('🔄 Seeding Connected Multi-Hospital Unified Patient Health Records...');

  // 1. Ensure 3 Active Hospitals Exist
  const hospitalsData = [
    {
      hospitalName: 'MediCare+ Central Hospital',
      hospitalCode: 'MED-001',
      slug: 'medicare-central',
      email: 'contact@medicare.com',
      phone: '+91-11-5550-0101',
      address: '100 Medical Center Blvd, Health District',
      city: 'Metro City',
      state: 'Central',
      country: 'India',
      postalCode: '110001',
      registrationNumber: 'MED-REG-2026-001',
      hospitalType: 'Multispecialty Hospital',
      logo: '/hospital_default.png',
      adminInfo: { fullName: 'Central Hospital Administrator', email: 'admin@medicare.com', phone: '+91-98111-00101' },
      status: 'ACTIVE',
      subscriptionPlan: 'ENTERPRISE',
      subscriptionStatus: 'ACTIVE'
    },
    {
      hospitalName: 'City Care Hospital',
      hospitalCode: 'CCH-002',
      slug: 'city-care',
      email: 'contact@citycare.org',
      phone: '+91-80-2222-3344',
      address: '45 Residency Road, Ashok Nagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560025',
      registrationNumber: 'CCH-REG-2026-002',
      hospitalType: 'Multispecialty Hospital',
      logo: '/hospital_default.png',
      adminInfo: { fullName: 'City Care Administrator', email: 'admin@citycare.org', phone: '+91-98800-22334' },
      status: 'ACTIVE',
      subscriptionPlan: 'PROFESSIONAL',
      subscriptionStatus: 'ACTIVE'
    },
    {
      hospitalName: 'Apollo Multispeciality Hospital',
      hospitalCode: 'AMH-003',
      slug: 'apollo-multispeciality',
      email: 'contact@apollomulti.org',
      phone: '+91-44-2829-0200',
      address: '21 Greams Lane, Off Greams Road',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      postalCode: '600006',
      registrationNumber: 'AMH-REG-2026-003',
      hospitalType: 'Super Specialty Clinic',
      logo: '/hospital_default.png',
      adminInfo: { fullName: 'Apollo Administrator', email: 'admin@apollomulti.org', phone: '+91-98400-11223' },
      status: 'ACTIVE',
      subscriptionPlan: 'ENTERPRISE',
      subscriptionStatus: 'ACTIVE'
    }
  ];

  const hospitals = [];
  for (const hData of hospitalsData) {
    let hosp = await Hospital.findOne({ 
      $or: [{ slug: hData.slug }, { hospitalCode: hData.hospitalCode }] 
    });
    if (!hosp) {
      hosp = await Hospital.create(hData);
      console.log(`✅ Created Hospital: ${hosp.hospitalName} [${hosp.hospitalCode}]`);
    } else {
      if (hosp.status !== 'ACTIVE') {
        hosp.status = 'ACTIVE';
        await hosp.save();
      }
    }
    hospitals.push(hosp);
  }

  const [hosp1, hosp2, hosp3] = hospitals;

  // 2. Provision Doctors across all 3 hospitals
  const doctorsToSeed = [
    // Hospital 1 (MediCare+ Central)
    {
      hospitalId: hosp1._id,
      name: 'Dr. Shalini Sharma',
      specialty: 'Cardiology',
      fees: 150,
      email: 'shalini.sharma@medicare.com',
      image: '/doctor_shalini_sharma.jpg',
      bio: 'Senior Consultant Cardiologist specializing in preventive cardiology and hypertension.',
      availableDays: ['Monday', 'Wednesday', 'Friday'],
      availableSlots: ['09:00 AM', '10:30 AM', '02:00 PM']
    },
    {
      hospitalId: hosp1._id,
      name: 'Dr. Rajesh Malhotra',
      specialty: 'Neurology',
      fees: 180,
      email: 'rajesh.malhotra@medicare.com',
      image: '/doctor_rajesh_malhotra.jpg',
      bio: 'Neurologist with expertise in stroke management and chronic headache disorders.',
      availableDays: ['Tuesday', 'Thursday'],
      availableSlots: ['10:00 AM', '11:30 AM', '03:00 PM']
    },
    // Hospital 2 (City Care)
    {
      hospitalId: hosp2._id,
      name: 'Dr. Sunita Kulkarni',
      specialty: 'Endocrinology',
      fees: 200,
      email: 'sunita.kulkarni@citycare.org',
      image: '/doctor_female_default.jpg',
      bio: 'Leading endocrinologist focused on diabetes reversal, thyroid disorders, and metabolic health.',
      availableDays: ['Monday', 'Tuesday', 'Thursday'],
      availableSlots: ['10:00 AM', '11:30 AM', '04:00 PM']
    },
    {
      hospitalId: hosp2._id,
      name: 'Dr. Vikramaditya Rao',
      specialty: 'Orthopedics',
      fees: 180,
      email: 'vikram.rao@citycare.org',
      image: '/doctor_male_default.jpg',
      bio: 'Orthopedic specialist in joint preservation and sports injury rehabilitation.',
      availableDays: ['Wednesday', 'Friday'],
      availableSlots: ['09:30 AM', '11:00 AM', '02:30 PM']
    },
    // Hospital 3 (Apollo Multispeciality)
    {
      hospitalId: hosp3._id,
      name: 'Dr. Meera Nambiar',
      specialty: 'Pulmonology',
      fees: 250,
      email: 'meera.nambiar@apollomulti.org',
      image: '/doctor_female_default.jpg',
      bio: 'Consultant Pulmonologist with special focus on asthma, COPD, and allergic bronchial conditions.',
      availableDays: ['Monday', 'Thursday', 'Saturday'],
      availableSlots: ['11:00 AM', '01:00 PM', '03:30 PM']
    },
    {
      hospitalId: hosp3._id,
      name: 'Dr. Arvind Swamy',
      specialty: 'Oncology',
      fees: 300,
      email: 'arvind.swamy@apollomulti.org',
      image: '/doctor_male_default.jpg',
      bio: 'Surgical and Medical Oncologist dedicated to early cancer screening and personalized therapy.',
      availableDays: ['Tuesday', 'Friday'],
      availableSlots: ['10:00 AM', '02:00 PM', '04:30 PM']
    }
  ];

  for (const docData of doctorsToSeed) {
    const existing = await DoctorProfile.findOne({ email: docData.email, hospitalId: docData.hospitalId });
    if (!existing) {
      await DoctorProfile.create(docData);
    }
    // Also ensure User account exists for the doctor
    const docUser = await User.findOne({ email: docData.email });
    if (!docUser) {
      await User.create({
        email: docData.email,
        password: 'password',
        role: 'DOCTOR',
        fullName: docData.name,
        hospitalId: docData.hospitalId,
        specialization: docData.specialty,
        status: 'active'
      });
    }
  }

  // 3. Provision Verified Global Patient: Rahul Sharma (MED-PAT-0001)
  const patientEmail = 'rahul.sharma@example.com';
  let patientUser = await User.findOne({ email: patientEmail });
  if (!patientUser) {
    patientUser = await User.create({
      email: patientEmail,
      password: 'password',
      role: 'PATIENT',
      fullName: 'Rahul Sharma',
      phoneNumber: '+91 98765 12345',
      gender: 'Male',
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp1._id,
      status: 'active'
    });
    console.log(`✅ Provisioned Patient User: ${patientEmail} (MED-PAT-0001)`);
  } else if (!patientUser.globalPatientId) {
    patientUser.globalPatientId = 'MED-PAT-0001';
    await patientUser.save();
  }

  // 4. Create or Update Global Patient Profile
  let patientProfile = await Patient.findOne({ 
    $or: [{ globalPatientId: 'MED-PAT-0001' }, { email: patientEmail }] 
  });

  const patientProfileData = {
    globalPatientId: 'MED-PAT-0001',
    userId: patientUser._id,
    email: patientEmail,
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
    status: 'ACTIVE'
  };

  if (!patientProfile) {
    patientProfile = await Patient.create(patientProfileData);
    console.log(`✅ Created Global Patient Profile: ${patientProfile.fullName} [${patientProfile.globalPatientId}]`);
  } else {
    Object.assign(patientProfile, patientProfileData);
    await patientProfile.save();
  }

  // 5. Link Patient to ALL THREE HOSPITALS via HospitalMemberships
  const membershipsData = [
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp1._id,
      registrationNumber: 'MCH-2026-0042',
      membershipStatus: 'ACTIVE',
      registrationDate: new Date('2025-08-10'),
      lastVisitDate: new Date('2026-05-20'),
      notes: 'Registered for Cardiology & Primary Care'
    },
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp2._id,
      registrationNumber: 'CCH-2026-0118',
      membershipStatus: 'ACTIVE',
      registrationDate: new Date('2025-11-04'),
      lastVisitDate: new Date('2026-06-12'),
      notes: 'Registered for Endocrinology and Diabetes management'
    },
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp3._id,
      registrationNumber: 'AMH-2026-0789',
      membershipStatus: 'ACTIVE',
      registrationDate: new Date('2026-02-19'),
      lastVisitDate: new Date('2026-06-01'),
      notes: 'Registered for Pulmonology and Allergy consultation'
    }
  ];

  for (const mData of membershipsData) {
    const existing = await HospitalMembership.findOne({
      hospitalId: mData.hospitalId,
      patientId: mData.patientId
    });
    if (!existing) {
      await HospitalMembership.create(mData);
    }
  }

  // 6. Medical Records across all 3 hospitals
  const medicalRecordsData = [
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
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
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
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
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp3._id,
      hospitalName: hosp3.hospitalName,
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
  ];

  for (const rData of medicalRecordsData) {
    const existing = await MedicalRecord.findOne({
      globalPatientId: rData.globalPatientId,
      hospitalId: rData.hospitalId,
      recordDate: rData.recordDate
    });
    if (!existing) {
      await MedicalRecord.create(rData);
    }
  }

  // 7. Prescriptions across all 3 hospitals
  const prescriptionsData = [
    {
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patient: patientUser._id,
      doctor: patientUser._id,
      doctorName: 'Dr. Shalini Sharma',
      date: '2026-02-10',
      diagnosis: 'Hypertension Management',
      medicines: [
        { name: 'Tab. Telmisartan', dosage: '40mg', frequency: 'Once daily (Morning)', duration: '90 Days', instructions: 'Take on empty stomach or after light breakfast' },
        { name: 'Tab. Atorvastatin', dosage: '10mg', frequency: 'Once daily (Night)', duration: '60 Days', instructions: 'Take after dinner' }
      ],
      notes: 'Check blood pressure weekly. Report any dizziness immediately.'
    },
    {
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patient: patientUser._id,
      doctor: patientUser._id,
      doctorName: 'Dr. Sunita Kulkarni',
      date: '2026-04-18',
      diagnosis: 'Type 2 Diabetes Control',
      medicines: [
        { name: 'Tab. Metformin HCl (ER)', dosage: '500mg', frequency: 'Twice daily', duration: '90 Days', instructions: 'Take with main meals to prevent gastrointestinal upset' },
        { name: 'Tab. Methylcobalamin', dosage: '1500mcg', frequency: 'Once daily', duration: '30 Days', instructions: 'Multivitamin nerve support' }
      ],
      notes: 'Maintain low glycemic index diet. Limit sugar and processed carbohydrates.'
    },
    {
      hospitalId: hosp3._id,
      hospitalName: hosp3.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patient: patientUser._id,
      doctor: patientUser._id,
      doctorName: 'Dr. Meera Nambiar',
      date: '2026-05-28',
      diagnosis: 'Allergic Bronchial Hyperresponsiveness',
      medicines: [
        { name: 'Budesonide DPI Inhaler', dosage: '200mcg', frequency: '1 Puff Twice Daily', duration: '21 Days', instructions: 'Rinse mouth with water thoroughly after inhalation' },
        { name: 'Tab. Levocetirizine', dosage: '5mg', frequency: 'Once daily (Night)', duration: '10 Days', instructions: 'Take at bedtime for allergy symptoms' }
      ],
      notes: 'Discontinue inhaler after 3 weeks if symptoms subside.'
    }
  ];

  for (const pData of prescriptionsData) {
    const existing = await Prescription.findOne({
      hospitalId: pData.hospitalId,
      date: pData.date,
      doctorName: pData.doctorName
    });
    if (!existing) {
      await Prescription.create(pData);
    }
  }

  // 8. Laboratory Reports across all 3 hospitals
  const labReportsData = [
    {
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patient: patientUser._id,
      patientName: 'Rahul Sharma',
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
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patient: patientUser._id,
      patientName: 'Rahul Sharma',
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
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patient: patientUser._id,
      patientName: 'Rahul Sharma',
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
      hospitalId: hosp3._id,
      hospitalName: hosp3.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patient: patientUser._id,
      patientName: 'Rahul Sharma',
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
  ];

  for (const lData of labReportsData) {
    const existing = await LabReport.findOne({
      hospitalId: lData.hospitalId,
      testName: lData.testName,
      date: lData.date
    });
    if (!existing) {
      await LabReport.create(lData);
    }
  }

  // 9. Vaccination Records
  const vaccinationsData = [
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
      vaccineName: 'COVID-19 (Covishield / ChAdOx1-S)',
      doseNumber: 'Dose 1',
      vaccinationDate: '2021-04-15',
      administeredBy: 'Sister Philomena (Staff Nurse)',
      nextScheduledDose: '2021-07-15',
      batchNumber: 'COV-448102'
    },
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
      vaccineName: 'COVID-19 (Covishield / ChAdOx1-S)',
      doseNumber: 'Dose 2',
      vaccinationDate: '2021-07-20',
      administeredBy: 'Sister Philomena (Staff Nurse)',
      nextScheduledDose: 'Precaution Dose in 9 months',
      batchNumber: 'COV-559218'
    },
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
      vaccineName: 'COVID-19 Precaution (Booster)',
      doseNumber: 'Booster',
      vaccinationDate: '2022-04-10',
      administeredBy: 'Nurse Geeta Nair',
      nextScheduledDose: 'None required',
      batchNumber: 'COV-882103'
    },
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp3._id,
      hospitalName: hosp3.hospitalName,
      vaccineName: 'Influenza (Quadrivalent Seasonal)',
      doseNumber: 'Annual 2025',
      vaccinationDate: '2025-10-05',
      administeredBy: 'Nurse R. Kavitha',
      nextScheduledDose: 'October 2026',
      batchNumber: 'FLU-2025-991'
    },
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
      vaccineName: 'Hepatitis B (Recombinant)',
      doseNumber: 'Dose 3 (Completed)',
      vaccinationDate: '2020-03-12',
      administeredBy: 'Sister Mary Joseph',
      nextScheduledDose: 'Titer check in 5 years',
      batchNumber: 'HEP-330198'
    }
  ];

  for (const vData of vaccinationsData) {
    const existing = await VaccinationRecord.findOne({
      globalPatientId: vData.globalPatientId,
      vaccineName: vData.vaccineName,
      doseNumber: vData.doseNumber
    });
    if (!existing) {
      await VaccinationRecord.create(vData);
    }
  }

  // 10. Admission & Discharge History
  const admissionsData = [
    {
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      admissionId: 'ADM-2025-041',
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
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
  ];

  for (const aData of admissionsData) {
    const existing = await AdmissionRecord.findOne({ admissionId: aData.admissionId });
    if (!existing) {
      await AdmissionRecord.create(aData);
    }
  }

  // 11. Payments across all 3 hospitals
  const paymentsData = [
    {
      transactionId: 'TXN-MED-9901',
      invoiceNumber: 'INV-MED-0042',
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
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
      transactionId: 'TXN-CCH-4412',
      invoiceNumber: 'INV-CCH-0118',
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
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
      transactionId: 'TXN-AMH-7729',
      invoiceNumber: 'INV-AMH-0789',
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp3._id,
      hospitalName: hosp3.hospitalName,
      appointmentId: 'app_amh_01',
      consultationFee: 250,
      laboratoryCharges: 1200,
      pharmacyCharges: 0,
      totalAmount: 1450,
      paymentMethod: 'Card',
      paymentStatus: 'Paid',
      transactionDate: '2026-05-28'
    }
  ];

  for (const pData of paymentsData) {
    const existing = await PaymentRecord.findOne({ transactionId: pData.transactionId });
    if (!existing) {
      await PaymentRecord.create(pData);
    }
  }

  // 12. Cross-Hospital Appointments
  const appointmentsData = [
    {
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: patientEmail,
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
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: patientEmail,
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
      hospitalId: hosp3._id,
      hospitalName: hosp3.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: patientEmail,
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
      hospitalId: hosp1._id,
      hospitalName: hosp1.hospitalName,
      globalPatientId: 'MED-PAT-0001',
      patientName: 'Rahul Sharma',
      patientEmail: patientEmail,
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
  ];

  for (const aData of appointmentsData) {
    const existing = await MedicareAppointment.findOne({
      hospitalId: aData.hospitalId,
      patientEmail: aData.patientEmail,
      date: aData.date,
      doctorName: aData.doctorName
    });
    if (!existing) {
      await MedicareAppointment.create(aData);
    }
  }

  // 13. Cross-Hospital Patient Consent (Dr. Sunita Kulkarni @ City Care requested access to MediCare Central records)
  let existingConsent = await PatientConsent.findOne({
    globalPatientId: 'MED-PAT-0001',
    requestingHospitalId: hosp2._id
  });

  if (!existingConsent) {
    existingConsent = await PatientConsent.create({
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      patientEmail: patientEmail,
      requestingHospitalId: hosp2._id,
      requestingHospitalName: hosp2.hospitalName,
      requestingDoctorId: 'doc_sunita',
      requestingDoctorName: 'Dr. Sunita Kulkarni',
      sourceHospitalId: hosp1._id,
      sourceHospitalName: hosp1.hospitalName,
      purpose: 'Cardiovascular safety evaluation prior to adjusting diabetes pharmacotherapy.',
      permittedRecordCategories: ['medical_history', 'prescriptions', 'lab_reports'],
      permittedRecordIds: [],
      consentStatus: 'APPROVED',
      validFrom: new Date('2026-04-18'),
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // 60 days
    });
    console.log(`✅ Seeded Patient Consent: City Care -> MediCare Central records (APPROVED)`);
  }

  // 14. Seed Access Audit Log for this access
  const existingLog = await MedicalRecordAccessLog.findOne({
    globalPatientId: 'MED-PAT-0001',
    doctorId: 'doc_sunita'
  });

  if (!existingLog) {
    await MedicalRecordAccessLog.create({
      patientId: patientProfile._id,
      globalPatientId: 'MED-PAT-0001',
      hospitalId: hosp2._id,
      hospitalName: hosp2.hospitalName,
      doctorId: 'doc_sunita',
      doctorName: 'Dr. Sunita Kulkarni',
      accessedRecordIds: ['rec_cardio_01', 'pres_telmisartan_01', 'lab_ecg_01'],
      recordCategory: 'Cardiology',
      accessPurpose: 'Cardiovascular safety evaluation prior to adjusting diabetes pharmacotherapy',
      accessType: 'CONSENT_BASED',
      accessedAt: new Date('2026-04-18T10:15:00Z'),
      ipAddress: '192.168.1.45'
    });
    console.log(`✅ Seeded Access Audit Log entry for Dr. Sunita Kulkarni`);
  }

  console.log('🎉 Unified Multi-Hospital Patient Health Record seeding completed successfully!');
  return {
    success: true,
    patientId: patientProfile._id,
    globalPatientId: 'MED-PAT-0001',
    hospitals: hospitals.map(h => ({ id: h._id, code: h.hospitalCode, name: h.hospitalName }))
  };
};

// Standalone execution: node backend/migrations/seedUnifiedPatientData.js
if (process.argv[1] && process.argv[1].endsWith('seedUnifiedPatientData.js')) {
  const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smarthospital';
  mongoose.connect(mongoURI)
    .then(async () => {
      console.log('Connected to MongoDB for unified patient data seeding.');
      await seedUnifiedPatientData();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seeding failed:', err.message);
      process.exit(1);
    });
}
