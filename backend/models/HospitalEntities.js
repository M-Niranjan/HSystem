import mongoose from 'mongoose';

// 1. Department Schema
const departmentSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  name: { type: String, required: true },
  description: { type: String },
  head: { type: String } // e.g. "Dr. Sarah Jenkins"
}, { timestamps: true });

// Department name is unique per hospital
departmentSchema.index({ hospitalId: 1, name: 1 }, { unique: true });

// 2. Appointment Schema
const appointmentSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  patientName: { type: String, required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorName: { type: String, required: true },
  date: { type: String, required: true }, // e.g. "2026-06-18"
  slot: { type: String, required: true }, // e.g. "10:30 AM"
  type: { type: String, enum: ['Doctor', 'Diagnostics'], default: 'Doctor' },
  fees: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['Cash', 'Stripe'], default: 'Cash' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
  status: { type: String, enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled'], default: 'Pending' },
  notes: { type: String }
}, { timestamps: true });

appointmentSchema.index({ hospitalId: 1, doctor: 1, date: 1 });
appointmentSchema.index({ hospitalId: 1, patient: 1 });

// 3. Prescription Schema
const prescriptionSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  hospitalName: { type: String },
  globalPatientId: { type: String, index: true },
  appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorName: { type: String, required: true },
  date: { type: String, required: true },
  diagnosis: { type: String, required: true },
  medicines: [{
    name: { type: String, required: true },
    dosage: { type: String, required: true }, // e.g., "500mg"
    frequency: { type: String, required: true }, // e.g., "Twice a day"
    duration: { type: String, required: true }, // e.g., "5 days"
    instructions: { type: String } // e.g., "Take after meals"
  }],
  notes: { type: String }
}, { timestamps: true });

prescriptionSchema.index({ hospitalId: 1, patient: 1 });
prescriptionSchema.index({ globalPatientId: 1 });

// 4. LabReport Schema
const labReportSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  hospitalName: { type: String },
  globalPatientId: { type: String, index: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  patientName: { type: String, required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  doctorName: { type: String },
  testName: { type: String, required: true },
  category: { type: String, default: 'General' },
  date: { type: String, required: true },
  results: { type: String }, // e.g., "Normal count: 14.5 g/dL"
  referenceRange: { type: String, default: 'Normal' },
  isAbnormal: { type: Boolean, default: false },
  status: { type: String, enum: ['Pending', 'Completed', 'Verified'], default: 'Completed' },
  verifiedStatus: { type: String, enum: ['Pending', 'Verified'], default: 'Verified' },
  reportFileUrl: { type: String }
}, { timestamps: true });

labReportSchema.index({ hospitalId: 1, patient: 1 });
labReportSchema.index({ globalPatientId: 1 });

// 5. Medicine Schema
const medicineSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  name: { type: String, required: true },
  manufacturer: { type: String },
  expiryDate: { type: String, required: true },
  price: { type: Number, required: true },
  stockQuantity: { type: Number, required: true, default: 0 },
  lowStockLimit: { type: Number, default: 10 }
}, { timestamps: true });

// Medicine name unique per hospital
medicineSchema.index({ hospitalId: 1, name: 1 }, { unique: true });

// 6. BedRoom Schema (Room Allocation & Beds tracking)
const bedRoomSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  roomNumber: { type: String, required: true },
  wardName: { type: String, enum: ['General', 'ICU', 'Emergency', 'Pediatric'], required: true },
  bedNumber: { type: String, required: true },
  status: { type: String, enum: ['Available', 'Occupied'], default: 'Available' },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  patientName: { type: String, default: null }
}, { timestamps: true });

bedRoomSchema.index({ hospitalId: 1, roomNumber: 1, bedNumber: 1 }, { unique: true });

// 7. EmergencyCase Schema (ICU Bed trackers and ambulances)
const emergencyCaseSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  patientName: { type: String, required: true },
  severity: { type: String, enum: ['Critical', 'Moderate', 'Minor'], default: 'Moderate' },
  bedAllocated: { type: String }, // e.g. "ICU-Bed-04"
  ambulanceAssigned: { type: String }, // e.g. "Ambulance #3"
  status: { type: String, enum: ['Admitted', 'Discharged', 'Observation'], default: 'Observation' },
  notes: { type: String }
}, { timestamps: true });

emergencyCaseSchema.index({ hospitalId: 1, status: 1 });

// 8. Ambulance Schema
const ambulanceSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    required: true, 
    index: true 
  },
  vehicleNumber: { type: String, required: true },
  driverName: { type: String, required: true },
  driverPhone: { type: String, required: true },
  status: { type: String, enum: ['Available', 'On Duty', 'Maintenance'], default: 'Available' }
}, { timestamps: true });

ambulanceSchema.index({ hospitalId: 1, vehicleNumber: 1 }, { unique: true });

// 9. Notification Schema
const notificationSchema = new mongoose.Schema({
  hospitalId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Hospital', 
    index: true 
  },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Specific user (null if hospital-wide)
  title: { type: String, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

notificationSchema.index({ hospitalId: 1, user: 1 });

// 10. Inquiry & Inter-User Email/Message Log Schema
const hospitalMessageSchema = new mongoose.Schema({
  hospitalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: false,
    default: null,
    index: true
  },
  hospitalName: { type: String, default: 'MediCare+ Central Hospital' },
  senderName: { type: String, required: true, trim: true },
  senderEmail: { type: String, default: '', lowercase: true, trim: true },
  recipientName: { type: String, default: 'Support Desk', trim: true },
  recipientEmail: { type: String, default: '', lowercase: true, trim: true },
  subject: { type: String, default: 'MediCare+ Inquiry', trim: true },
  message: { type: String, required: true, trim: true },
  channel: { type: String, enum: ['email', 'whatsapp', 'query'], default: 'email' },
  emailDelivered: { type: Boolean, default: false },
  emailProvider: { type: String, default: '' },
  deliveryNote: { type: String, default: '' },
  status: { type: String, enum: ['Unread', 'Read', 'Replied'], default: 'Unread' }
}, { timestamps: true });

hospitalMessageSchema.index({ hospitalId: 1, createdAt: -1 });
hospitalMessageSchema.index({ recipientEmail: 1, createdAt: -1 });

// Export Models
export const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);
export const Appointment = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);
export const Prescription = mongoose.models.Prescription || mongoose.model('Prescription', prescriptionSchema);
export const LabReport = mongoose.models.LabReport || mongoose.model('LabReport', labReportSchema);
export const Medicine = mongoose.models.Medicine || mongoose.model('Medicine', medicineSchema);
export const BedRoom = mongoose.models.BedRoom || mongoose.model('BedRoom', bedRoomSchema);
export const EmergencyCase = mongoose.models.EmergencyCase || mongoose.model('EmergencyCase', emergencyCaseSchema);
export const Ambulance = mongoose.models.Ambulance || mongoose.model('Ambulance', ambulanceSchema);
export const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const HospitalMessage = mongoose.models.HospitalMessage || mongoose.model('HospitalMessage', hospitalMessageSchema);
