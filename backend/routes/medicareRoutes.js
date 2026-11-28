import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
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
router.post('/doctors/onboard', protect, authorize('admin'), onboardDoctor);
router.delete('/doctors/:id', protect, authorize('admin'), pruneDoctor);
router.put('/doctors/schedule/:id', protect, authorize('doctor'), updateDoctorSchedule);
router.put('/doctors/fees/:id', protect, authorize('doctor'), updateDoctorFees);

// --- Diagnostic Service Routes ---
router.get('/services', getServices);
router.post('/services/onboard', protect, authorize('admin'), onboardService);

// --- Appointment Routes ---
router.post('/appointments/book', protect, authorize('patient'), bookMedicareAppointment);
router.get('/appointments/patient', protect, authorize('patient'), getPatientAppointments);
router.get('/appointments/doctor', protect, authorize('doctor'), getDoctorAppointments);
router.put('/appointments/status/:id', protect, authorize('patient', 'doctor', 'admin'), updateAppointmentStatus);

// --- Admin Stats Route ---
router.get('/admin/stats', protect, authorize('admin'), getMedicareAdminStats);

export default router;
