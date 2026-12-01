import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { tenantScope } from '../middleware/tenantMiddleware.js';
import {
  registerHospital,
  getPublicHospitals,
  getHospitalBySlug,
  getHospitalProfile,
  updateHospitalProfile,
  getHospitalDashboardStats
} from '../controllers/hospitalController.js';

const router = express.Router();

// --- Public Endpoints ---
router.post('/register', registerHospital);
router.get('/public', getPublicHospitals);
router.get('/slug/:slug', getHospitalBySlug);

// --- Authenticated Hospital Admin Endpoints ---
router.get('/profile', protect, authorize('HOSPITAL_ADMIN', 'admin', 'PLATFORM_SUPER_ADMIN', 'platform_super_admin'), tenantScope, getHospitalProfile);
router.put('/profile', protect, authorize('HOSPITAL_ADMIN', 'admin', 'PLATFORM_SUPER_ADMIN', 'platform_super_admin'), tenantScope, updateHospitalProfile);
router.get('/dashboard', protect, authorize('HOSPITAL_ADMIN', 'admin', 'PLATFORM_SUPER_ADMIN', 'platform_super_admin'), tenantScope, getHospitalDashboardStats);

export default router;
