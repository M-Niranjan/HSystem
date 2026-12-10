import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { tenantScope } from '../middleware/tenantMiddleware.js';
import { registerUser, loginUser } from '../controllers/apiController.js';
import {
  getDoctors,
  onboardDoctor,
  pruneDoctor,
  updateDoctorSchedule,
  updateDoctorFees,
  getServices,
  onboardService,
  getPatientAppointments,
  getDoctorAppointments,
  bookMedicareAppointment,
  updateAppointmentStatus,
  getMedicareAdminStats
} from '../controllers/medicareController.js';

const router = express.Router();

// --- Auth Routes ---
router.post('/auth/register', registerUser);
router.post('/auth/login', loginUser);

// --- Doctor Routes ---
router.get('/doctors', getDoctors);
router.post('/doctors/onboard', protect, authorize('HOSPITAL_ADMIN', 'admin'), tenantScope, onboardDoctor);
router.delete('/doctors/:id', protect, authorize('HOSPITAL_ADMIN', 'admin'), tenantScope, pruneDoctor);
router.put('/doctors/schedule/:id', protect, authorize('DOCTOR', 'doctor'), tenantScope, updateDoctorSchedule);
router.put('/doctors/fees/:id', protect, authorize('DOCTOR', 'doctor'), tenantScope, updateDoctorFees);

// --- Diagnostic Service Routes ---
router.get('/services', getServices);
router.post('/services/onboard', protect, authorize('HOSPITAL_ADMIN', 'admin'), tenantScope, onboardService);

// --- Appointment Routes ---
router.post('/appointments/book', protect, authorize('PATIENT', 'patient'), tenantScope, bookMedicareAppointment);
router.get('/appointments/patient', protect, authorize('PATIENT', 'patient'), getPatientAppointments);
router.get('/appointments/doctor', protect, authorize('DOCTOR', 'doctor'), tenantScope, getDoctorAppointments);
router.put('/appointments/status/:id', protect, authorize('PATIENT', 'patient', 'DOCTOR', 'doctor', 'HOSPITAL_ADMIN', 'admin', 'RECEPTIONIST', 'receptionist'), tenantScope, updateAppointmentStatus);

// --- Hospital Admin Stats Route ---
router.get('/admin/stats', protect, authorize('HOSPITAL_ADMIN', 'admin'), tenantScope, getMedicareAdminStats);

export default router;
