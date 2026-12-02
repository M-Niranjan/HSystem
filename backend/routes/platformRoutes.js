import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  superAdminLogin,
  getPlatformDashboard,
  getHospitals,
  getHospitalById,
  approveHospital,
  rejectHospital,
  updateHospitalStatus,
  getSubscriptionPlans,
  updateHospitalSubscription,
  deleteHospital
} from '../controllers/platformController.js';

const router = express.Router();

// --- Public Platform Auth ---
router.post('/auth/login', superAdminLogin);

// --- Protected Platform Super Admin Routes ---
router.use(protect);
router.use(authorize('PLATFORM_SUPER_ADMIN'));

router.get('/dashboard', getPlatformDashboard);
router.get('/hospitals', getHospitals);
router.get('/hospitals/:id', getHospitalById);
router.put('/hospitals/:id/approve', approveHospital);
router.put('/hospitals/:id/reject', rejectHospital);
router.put('/hospitals/:id/status', updateHospitalStatus);
router.get('/subscriptions', getSubscriptionPlans);
router.put('/hospitals/:id/subscription', updateHospitalSubscription);
router.delete('/hospitals/:id', deleteHospital);

export default router;
