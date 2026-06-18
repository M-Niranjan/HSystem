import mongoose from 'mongoose';

// 1. Department Schema
const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String },
  head: { type: String } // e.g. "Dr. Sarah Jenkins"
}, { timestamps: true });

// 2. Appointment Schema
const appointmentSchema = new mongoose.Schema({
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

// 3. Prescription Schema
const prescriptionSchema = new mongoose.Schema({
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
    duration: { type: String, required: true } // e.g., "5 days"
  }],
  notes: { type: String }
}, { timestamps: true });

// 4. LabReport Schema
const labReportSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  patientName: { type: String, required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  doctorName: { type: String },
  testName: { type: String, required: true },
  date: { type: String, required: true },
  results: { type: String }, // e.g., "Normal count: 14.5 g/dL"
  status: { type: String, enum: ['Pending', 'Completed'], default: 'Pending' },
  reportFileUrl: { type: String }
}, { timestamps: true });

// 5. Medicine Schema
const medicineSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  manufacturer: { type: String },
  expiryDate: { type: String, required: true },
  price: { type: Number, required: true },
  stockQuantity: { type: Number, required: true, default: 0 },
  lowStockLimit: { type: Number, default: 10 }
}, { timestamps: true });

// 6. BedRoom Schema (Room Allocation & Beds tracking)
const bedRoomSchema = new mongoose.Schema({
  roomNumber: { type: String, required: true },
  wardName: { type: String, enum: ['General', 'ICU', 'Emergency', 'Pediatric'], required: true },
  bedNumber: { type: String, required: true },
  status: { type: String, enum: ['Available', 'Occupied'], default: 'Available' },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  patientName: { type: String, default: null }
}, { timestamps: true });

// 7. EmergencyCase Schema (ICU Bed trackers and ambulances)
const emergencyCaseSchema = new mongoose.Schema({
  patientName: { type: String, required: true },
  severity: { type: String, enum: ['Critical', 'Moderate', 'Minor'], default: 'Moderate' },
  bedAllocated: { type: String }, // e.g. "ICU-Bed-04"
  ambulanceAssigned: { type: String }, // e.g. "Ambulance #3"
  status: { type: String, enum: ['Admitted', 'Discharged', 'Observation'], default: 'Observation' },
  notes: { type: String }
}, { timestamps: true });

// 8. Ambulance Schema
const ambulanceSchema = new mongoose.Schema({
  vehicleNumber: { type: String, required: true, unique: true },
  driverName: { type: String, required: true },
  driverPhone: { type: String, required: true },
  status: { type: String, enum: ['Available', 'On Duty', 'Maintenance'], default: 'Available' }
}, { timestamps: true });

// 9. Notification Schema
const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Specific user (null if platform-wide)
  title: { type: String, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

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
