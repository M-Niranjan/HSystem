import mongoose from 'mongoose';

// 1. Unified Patient Schema (Global Patient Identity)
const patientSchema = new mongoose.Schema({
  globalPatientId: { 
    type: String, 
    required: true, 
    unique: true, 
    uppercase: true, 
    trim: true, 
    index: true 
  }, // e.g., 'MED-PAT-0001'
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: false, 
    index: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true, 
    index: true 
  },
  fullName: { 
    type: String, 
    required: true, 
    trim: true 
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  dateOfBirth: { 
    type: String, 
    required: true // e.g. "1990-04-12"
  },
  age: {
    type: Number,
    min: 0,
    max: 130
  },
  gender: { 
    type: String, 
    enum: ['Male', 'Female', 'Other'], 
    default: 'Male' 
  },
  bloodGroup: { 
    type: String, 
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'], 
    default: 'O+' 
  },
  phone: { 
    type: String, 
    trim: true 
  },
  address: { 
    type: String, 
    trim: true 
  },
  city: { 
    type: String, 
    trim: true 
  },
  allergies: [{ 
    type: String 
  }],
  medicalConditions: [{ 
    type: String 
  }],
  emergencyContact: {
    name: { type: String, default: '' },
    relationship: { type: String, default: 'Spouse' },
    phone: { type: String, default: '' }
  },
  identification: {
    type: { 
      type: String, 
      enum: ['ABHA', 'Aadhaar', 'NationalID', 'Passport', 'VoterID', 'DrivingLicense'], 
      default: 'ABHA' 
    },
    number: { type: String, default: '' },
    verified: { type: Boolean, default: false }
  },
  currentMedications: [{
    name: { type: String, required: true },
    dosage: { type: String, required: true },
    frequency: { type: String, required: true },
    prescribingDoctor: { type: String },
    hospitalName: { type: String },
    startDate: { type: String }
  }],
  status: {
    type: String,
    enum: ['ACTIVE', 'SUSPENDED'],
    default: 'ACTIVE'
  }
}, { timestamps: true });

// 2. Hospital Membership Schema (One Patient -> Multiple Hospitals)
const hospitalMembershipSchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Patient', 
    required: true, 
    index: true 
  },
  globalPatientId: { 
    type: String, 
    required: true, 
    index: true 
  },
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  registrationNumber: { 
    type: String, 
    required: true // Hospital-specific MRN, e.g. "MCH-2026-0042"
  },
  membershipStatus: { 
    type: String, 
    enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'], 
    default: 'ACTIVE' 
  },
  registrationDate: { 
    type: Date, 
    default: Date.now 
  },
  lastVisitDate: { 
    type: Date, 
    default: Date.now 
  },
  primaryDoctorId: { 
    type: String 
  },
  notes: { 
    type: String 
  }
}, { timestamps: true });

// Prevent duplicate membership for same patient in same hospital
hospitalMembershipSchema.index({ hospitalId: 1, patientId: 1 }, { unique: true });
hospitalMembershipSchema.index({ hospitalId: 1, globalPatientId: 1 }, { unique: true });

// 3. Medical Record Schema (Cross-Hospital Medical History)
const medicalRecordSchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Patient', 
    required: true, 
    index: true 
  },
  globalPatientId: { 
    type: String, 
    required: true, 
    index: true 
  },
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  hospitalName: { 
    type: String, 
    required: true 
  },
  doctorId: { 
    type: String, 
    required: true 
  },
  doctorName: { 
    type: String, 
    required: true 
  },
  department: { 
    type: String, 
    required: true 
  },
  appointmentId: { 
    type: String 
  },
  diagnosis: { 
    type: String, 
    required: true 
  },
  symptoms: [{ 
    type: String 
  }],
  treatment: { 
    type: String, 
    required: true 
  },
  clinicalNotes: { 
    type: String 
  },
  followUpInstructions: { 
    type: String 
  },
  recordDate: { 
    type: String, 
    required: true // e.g. "2026-06-18"
  },
  recordCategory: { 
    type: String, 
    enum: [
      'Consultation', 
      'Cardiology', 
      'Neurology', 
      'Pediatrics', 
      'General', 
      'Emergency', 
      'Surgery', 
      'Diagnostics', 
      'Endocrinology', 
      'Pulmonology', 
      'Oncology', 
      'Orthopedics'
    ], 
    default: 'Consultation' 
  },
  vitals: {
    bp: { type: String, default: '120/80 mmHg' },
    hr: { type: String, default: '72 bpm' },
    spo2: { type: String, default: '98%' },
    temp: { type: String, default: '98.6°F' }
  },
  documentUrl: { 
    type: String 
  }
}, { timestamps: true });

medicalRecordSchema.index({ hospitalId: 1, patientId: 1 });
medicalRecordSchema.index({ globalPatientId: 1, recordDate: -1 });

// 4. Patient Consent Schema (Cross-Hospital Medical Record Sharing)
const patientConsentSchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Patient', 
    required: true, 
    index: true 
  },
  globalPatientId: { 
    type: String, 
    required: true, 
    index: true 
  },
  patientEmail: { 
    type: String, 
    required: true 
  },
  requestingHospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  requestingHospitalName: { 
    type: String, 
    required: true 
  },
  requestingDoctorId: { 
    type: String, 
    required: true 
  },
  requestingDoctorName: { 
    type: String, 
    required: true 
  },
  sourceHospitalId: { 
    type: mongoose.Schema.Types.Mixed, // ObjectId or 'ALL'
    default: 'ALL' 
  },
  sourceHospitalName: { 
    type: String, 
    default: 'All Linked Hospitals' 
  },
  purpose: { 
    type: String, 
    required: true 
  },
  permittedRecordCategories: [{ 
    type: String, 
    enum: ['medical_history', 'prescriptions', 'lab_reports', 'admissions', 'vaccinations', 'all'] 
  }],
  permittedRecordIds: [{ 
    type: String 
  }],
  consentStatus: { 
    type: String, 
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'REVOKED', 'EXPIRED'], 
    default: 'PENDING', 
    index: true 
  },
  validFrom: { 
    type: Date, 
    default: Date.now 
  },
  expiresAt: { 
    type: Date, 
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) 
  },
  revokedAt: { 
    type: Date 
  },
  rejectionReason: { 
    type: String 
  }
}, { timestamps: true });

patientConsentSchema.index({ requestingHospitalId: 1, globalPatientId: 1 });
patientConsentSchema.index({ patientId: 1, consentStatus: 1 });

// 5. Medical Record Access Log Schema (Audit Trail)
const medicalRecordAccessLogSchema = new mongoose.Schema({
  patientId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Patient', 
    required: true, 
    index: true 
  },
  globalPatientId: { 
    type: String, 
    required: true, 
    index: true 
  },
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  hospitalName: { 
    type: String, 
    required: true 
  },
  doctorId: { 
    type: String, 
    required: true 
  },
  doctorName: { 
    type: String, 
    required: true 
  },
  accessedRecordIds: [{ 
    type: String 
  }],
  recordCategory: { 
    type: String 
  },
  accessPurpose: { 
    type: String, 
    required: true 
  },
  accessType: { 
    type: String, 
    enum: ['CONSENT_BASED', 'EMERGENCY_OVERRIDE', 'DIRECT_HOSPITAL', 'PATIENT_SELF'], 
    default: 'DIRECT_HOSPITAL' 
  },
  emergencyJustification: { 
    type: String 
  },
  accessedAt: { 
    type: Date, 
    default: Date.now 
  },
  ipAddress: { 
    type: String 
  }
}, { timestamps: true });

medicalRecordAccessLogSchema.index({ patientId: 1, accessedAt: -1 });
medicalRecordAccessLogSchema.index({ hospitalId: 1, accessedAt: -1 });

// 6. Vaccination Record Schema
const vaccinationRecordSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  globalPatientId: { type: String, required: true, index: true },
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  hospitalName: { type: String, required: true },
  vaccineName: { type: String, required: true },
  doseNumber: { type: String, required: true }, // e.g. "Dose 1", "Dose 2", "Booster"
  vaccinationDate: { type: String, required: true },
  administeredBy: { type: String, required: true },
  nextScheduledDose: { type: String },
  batchNumber: { type: String }
}, { timestamps: true });

// 7. Admission Record Schema
const admissionRecordSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  globalPatientId: { type: String, required: true, index: true },
  admissionId: { type: String, required: true }, // e.g. "ADM-2026-081"
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  hospitalName: { type: String, required: true },
  department: { type: String, required: true },
  roomNumber: { type: String, required: true },
  bedNumber: { type: String, required: true },
  admissionDate: { type: String, required: true },
  dischargeDate: { type: String },
  diagnosis: { type: String, required: true },
  dischargeSummary: { type: String },
  attendingDoctor: { type: String, required: true },
  status: { type: String, enum: ['Admitted', 'Discharged', 'Transferred'], default: 'Discharged' }
}, { timestamps: true });

// 8. Payment Record Schema
const paymentRecordSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true, index: true }, // e.g. "TXN-8823910"
  invoiceNumber: { type: String, required: true }, // e.g. "INV-2026-0042"
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  globalPatientId: { type: String, required: true, index: true },
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  hospitalName: { type: String, required: true },
  appointmentId: { type: String },
  consultationFee: { type: Number, default: 0 },
  laboratoryCharges: { type: Number, default: 0 },
  pharmacyCharges: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['Cash', 'Stripe', 'Insurance', 'UPI', 'Card'], default: 'Cash' },
  paymentStatus: { type: String, enum: ['Paid', 'Pending', 'Refunded'], default: 'Paid' },
  transactionDate: { type: String, required: true }
}, { timestamps: true });

// Export Models
export const Patient = mongoose.models.Patient || mongoose.model('Patient', patientSchema);
export const HospitalMembership = mongoose.models.HospitalMembership || mongoose.model('HospitalMembership', hospitalMembershipSchema);
export const MedicalRecord = mongoose.models.MedicalRecord || mongoose.model('MedicalRecord', medicalRecordSchema);
export const PatientConsent = mongoose.models.PatientConsent || mongoose.model('PatientConsent', patientConsentSchema);
export const MedicalRecordAccessLog = mongoose.models.MedicalRecordAccessLog || mongoose.model('MedicalRecordAccessLog', medicalRecordAccessLogSchema);
export const VaccinationRecord = mongoose.models.VaccinationRecord || mongoose.model('VaccinationRecord', vaccinationRecordSchema);
export const AdmissionRecord = mongoose.models.AdmissionRecord || mongoose.model('AdmissionRecord', admissionRecordSchema);
export const PaymentRecord = mongoose.models.PaymentRecord || mongoose.model('PaymentRecord', paymentRecordSchema);
