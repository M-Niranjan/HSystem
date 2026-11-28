import mongoose from 'mongoose';

// 1. Doctor Profile Schema
const doctorProfileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
  specialty: { type: String, required: true },
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 1 },
  successRate: { type: String, default: "95%" },
  fees: { type: Number, required: true },
  image: { type: String },
  email: { type: String, required: true },
  bio: { type: String },
  availableDays: [{ type: String }], // e.g. ["Monday", "Wednesday"]
  availableSlots: [{ type: String }], // e.g. ["09:00 AM", "10:30 AM"]
  reviews: [{
    name: { type: String },
    rating: { type: Number },
    comment: { type: String }
  }]
}, { timestamps: true });

// 2. Diagnostic Service Schema
const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: { type: String, required: true },
  fees: { type: Number, required: true },
  description: { type: String },
  image: { type: String },
  checklist: [{ type: String }] // e.g. ["Fast for 12 hours"]
}, { timestamps: true });

// 3. Appointment Schema
const appointmentSchema = new mongoose.Schema({
  patientName: { type: String, required: true },
  patientEmail: { type: String, required: true },
  patientPhone: { type: String, required: true },
  doctorId: { type: String }, // Can be doctor profile id
  doctorName: { type: String },
  serviceId: { type: String }, // For diagnostics
  serviceName: { type: String },
  type: { type: String, enum: ['Doctor', 'Diagnostics'], default: 'Doctor' },
  date: { type: String, required: true }, // e.g. "2026-06-18"
  slot: { type: String, required: true }, // e.g. "10:30 AM"
  fees: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['Cash', 'Stripe'], default: 'Cash' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
  status: { type: String, enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled'], default: 'Pending' },
  notes: { type: String }
}, { timestamps: true });

// Export Models
export const DoctorProfile = mongoose.models.DoctorProfile || mongoose.model('DoctorProfile', doctorProfileSchema);
export const Service = mongoose.models.Service || mongoose.model('Service', serviceSchema);
export const MedicareAppointment = mongoose.models.MedicareAppointment || mongoose.model('MedicareAppointment', appointmentSchema);
