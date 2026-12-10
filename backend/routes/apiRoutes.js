import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { tenantScope } from '../middleware/tenantMiddleware.js';
import {
  registerUser,
  loginUser,
  getAdminStats,
  getStaff,
  deleteStaff,
  getDoctorDashboard,
  addPrescription,
  requestLabTest,
  getPatientDashboard,
  bookAppointment,
  cancelAppointment,
  getReceptionistStats,
  checkInPatient,
  checkOutPatient,
  getMedicines,
  updateMedicineStock,
  addMedicineStock,
  getLabReports,
  uploadLabResult,
  getEmergencyDashboard,
  createEmergencyCase,
  updateAmbulanceStatus,
  getRoomsBeds
} from '../controllers/apiController.js';
import {
  sendHospitalMessage,
  getHospitalMessages,
  markHospitalMessageRead
} from '../controllers/messageController.js';

const router = express.Router();

// --- Auth Routes ---
router.post('/auth/register', registerUser);
router.post('/auth/login', loginUser);

// --- Hospital Admin Panel Routes ---
router.get('/admin/stats', protect, authorize('HOSPITAL_ADMIN', 'admin'), tenantScope, getAdminStats);
router.get('/admin/staff', protect, authorize('HOSPITAL_ADMIN', 'admin'), tenantScope, getStaff);
router.delete('/admin/staff/:id', protect, authorize('HOSPITAL_ADMIN', 'admin'), tenantScope, deleteStaff);

// --- Doctor Panel Routes ---
router.get('/doctor/dashboard', protect, authorize('DOCTOR', 'doctor'), tenantScope, getDoctorDashboard);
router.post('/doctor/prescription', protect, authorize('DOCTOR', 'doctor'), tenantScope, addPrescription);
router.post('/doctor/lab-request', protect, authorize('DOCTOR', 'doctor'), tenantScope, requestLabTest);

// --- Patient Panel Routes ---
router.get('/patient/dashboard', protect, authorize('PATIENT', 'patient'), getPatientDashboard);
router.post('/patient/book', protect, authorize('PATIENT', 'patient'), tenantScope, bookAppointment);
router.put('/patient/cancel/:id', protect, authorize('PATIENT', 'patient', 'DOCTOR', 'doctor', 'HOSPITAL_ADMIN', 'admin'), cancelAppointment);

// --- Receptionist & Ward Intake Routes ---
router.get('/receptionist/stats', protect, authorize('RECEPTIONIST', 'receptionist', 'NURSE', 'nurse', 'HOSPITAL_ADMIN', 'admin'), tenantScope, getReceptionistStats);
router.post('/receptionist/check-in', protect, authorize('RECEPTIONIST', 'receptionist', 'NURSE', 'nurse', 'HOSPITAL_ADMIN', 'admin'), tenantScope, checkInPatient);
router.post('/receptionist/check-out', protect, authorize('RECEPTIONIST', 'receptionist', 'NURSE', 'nurse', 'HOSPITAL_ADMIN', 'admin'), tenantScope, checkOutPatient);

// --- Pharmacy Module Routes ---
router.get('/pharmacy/medicines', protect, authorize('PHARMACIST', 'pharmacist', 'HOSPITAL_ADMIN', 'admin', 'DOCTOR', 'doctor', 'NURSE', 'nurse', 'INVENTORY_MANAGER', 'inventory_manager'), tenantScope, getMedicines);
router.put('/pharmacy/stock/:id', protect, authorize('PHARMACIST', 'pharmacist', 'HOSPITAL_ADMIN', 'admin'), tenantScope, updateMedicineStock);
router.post('/pharmacy/add', protect, authorize('PHARMACIST', 'pharmacist', 'HOSPITAL_ADMIN', 'admin'), tenantScope, addMedicineStock);

// --- Laboratory Module Routes ---
router.get('/lab/reports', protect, authorize('LAB_TECHNICIAN', 'lab_technician', 'lab', 'HOSPITAL_ADMIN', 'admin', 'DOCTOR', 'doctor', 'NURSE', 'nurse'), tenantScope, getLabReports);
router.put('/lab/report/:id', protect, authorize('LAB_TECHNICIAN', 'lab_technician', 'lab', 'HOSPITAL_ADMIN', 'admin'), tenantScope, uploadLabResult);

// --- Emergency Management Routes ---
router.get('/emergency/dashboard', protect, authorize('HOSPITAL_ADMIN', 'admin', 'DOCTOR', 'doctor', 'NURSE', 'nurse', 'RECEPTIONIST', 'receptionist', 'STAFF', 'staff'), tenantScope, getEmergencyDashboard);
router.post('/emergency/case', protect, authorize('RECEPTIONIST', 'receptionist', 'NURSE', 'nurse', 'HOSPITAL_ADMIN', 'admin'), tenantScope, createEmergencyCase);
router.put('/emergency/ambulance/:id', protect, authorize('RECEPTIONIST', 'receptionist', 'NURSE', 'nurse', 'HOSPITAL_ADMIN', 'admin'), tenantScope, updateAmbulanceStatus);

// --- Beds and Rooms Management Routes ---
router.get('/beds', protect, authorize('HOSPITAL_ADMIN', 'admin', 'RECEPTIONIST', 'receptionist', 'STAFF', 'staff', 'NURSE', 'nurse', 'DOCTOR', 'doctor'), tenantScope, getRoomsBeds);

// --- Inquiry & Email Messaging Routes ---
router.post('/messages/send', sendHospitalMessage);
router.get('/messages', protect, authorize('HOSPITAL_ADMIN', 'admin', 'PLATFORM_SUPER_ADMIN', 'platform_super_admin', 'DOCTOR', 'doctor', 'RECEPTIONIST', 'receptionist'), tenantScope, getHospitalMessages);
router.put('/messages/:id/read', protect, authorize('HOSPITAL_ADMIN', 'admin', 'PLATFORM_SUPER_ADMIN', 'platform_super_admin', 'DOCTOR', 'doctor', 'RECEPTIONIST', 'receptionist'), tenantScope, markHospitalMessageRead);

export default router;
