import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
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

const router = express.Router();

// --- Auth Routes ---
router.post('/auth/register', registerUser);
router.post('/auth/login', loginUser);

// --- Admin Panel Routes ---
router.get('/admin/stats', protect, authorize('admin'), getAdminStats);
router.get('/admin/staff', protect, authorize('admin'), getStaff);
router.delete('/admin/staff/:id', protect, authorize('admin'), deleteStaff);

// --- Doctor Panel Routes ---
router.get('/doctor/dashboard', protect, authorize('doctor'), getDoctorDashboard);
router.post('/doctor/prescription', protect, authorize('doctor'), addPrescription);
router.post('/doctor/lab-request', protect, authorize('doctor'), requestLabTest);

// --- Patient Panel Routes ---
router.get('/patient/dashboard', protect, authorize('patient'), getPatientDashboard);
router.post('/patient/book', protect, authorize('patient'), bookAppointment);
router.put('/patient/cancel/:id', protect, authorize('patient'), cancelAppointment);

// --- Receptionist Panel Routes ---
router.get('/receptionist/stats', protect, authorize('receptionist', 'admin'), getReceptionistStats);
router.post('/receptionist/check-in', protect, authorize('receptionist', 'admin'), checkInPatient);
router.post('/receptionist/check-out', protect, authorize('receptionist', 'admin'), checkOutPatient);

// --- Pharmacy Module Routes ---
router.get('/pharmacy/medicines', protect, getMedicines); // Checked by many roles
router.put('/pharmacy/stock/:id', protect, authorize('pharmacist', 'admin'), updateMedicineStock);
router.post('/pharmacy/add', protect, authorize('pharmacist', 'admin'), addMedicineStock);

// --- Laboratory Module Routes ---
router.get('/lab/reports', protect, getLabReports); // Available for Doctor, Admin, LabTech
router.put('/lab/report/:id', protect, authorize('lab_technician', 'admin'), uploadLabResult);

// --- Emergency Management Routes ---
router.get('/emergency/dashboard', protect, getEmergencyDashboard);
router.post('/emergency/case', protect, authorize('receptionist', 'admin'), createEmergencyCase);
router.put('/emergency/ambulance/:id', protect, authorize('receptionist', 'admin'), updateAmbulanceStatus);

// --- Beds and Rooms Management Routes ---
router.get('/beds', protect, getRoomsBeds);

export default router;
