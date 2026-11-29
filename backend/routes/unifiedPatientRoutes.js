import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { tenantScope } from '../middleware/tenantMiddleware.js';
import {
  getGlobalPatientProfile,
  updateGlobalPatientProfile,
  getLinkedHospitals,
  linkHospitalWithVerification,
  getUnifiedDashboard,
  requestCrossHospitalConsent,
  respondToConsentRequest,
  revokeConsent,
  emergencyOverrideAccess,
  getDoctorCrossHospitalRecords,
  hospitalSearchPatient,
  hospitalLinkPatient
} from '../controllers/unifiedPatientController.js';

const router = express.Router();

// --- PATIENT SELF-MANAGEMENT ROUTES ---
router.get('/patient/global-profile', protect, getGlobalPatientProfile);
router.put('/patient/global-profile', protect, updateGlobalPatientProfile);
router.get('/patient/linked-hospitals', protect, getLinkedHospitals);
router.post('/patient/link-hospital', protect, linkHospitalWithVerification);
router.get('/patient/unified-dashboard', protect, getUnifiedDashboard);

// --- CONSENT & ACCESS MANAGEMENT ROUTES ---
router.post('/consent/request', protect, authorize('DOCTOR', 'doctor', 'HOSPITAL_ADMIN', 'admin'), tenantScope, requestCrossHospitalConsent);
router.put('/consent/respond/:id', protect, respondToConsentRequest);
router.put('/consent/revoke/:id', protect, revokeConsent);
router.post('/consent/emergency-override', protect, authorize('DOCTOR', 'doctor', 'HOSPITAL_ADMIN', 'admin'), tenantScope, emergencyOverrideAccess);

// --- DOCTOR CROSS-HOSPITAL RECORD ACCESS ---
router.get('/doctor/patient-cross-records/:globalPatientId', protect, authorize('DOCTOR', 'doctor', 'HOSPITAL_ADMIN', 'admin'), tenantScope, getDoctorCrossHospitalRecords);

// --- HOSPITAL-SIDE PATIENT DISCOVERY & LINKING ---
router.post('/hospital/search-patient', protect, authorize('DOCTOR', 'doctor', 'RECEPTIONIST', 'receptionist', 'NURSE', 'nurse', 'HOSPITAL_ADMIN', 'admin'), tenantScope, hospitalSearchPatient);
router.post('/hospital/link-patient', protect, authorize('DOCTOR', 'doctor', 'RECEPTIONIST', 'receptionist', 'NURSE', 'nurse', 'HOSPITAL_ADMIN', 'admin'), tenantScope, hospitalLinkPatient);

export default router;
