import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { tenantScope } from '../middleware/tenantMiddleware.js';
import {
  getRadiologyOrders,
  createRadiologyOrder,
  updateRadiologyOrder,
  getNursingLogs,
  createNursingLog,
  toggleNursingTask,
  getBillingOverview,
  createBillingInvoice,
  payBillingInvoice,
  refundBillingInvoice,
  updateInsuranceClaim,
  getPharmacyPrescriptions,
  dispensePrescription,
  getHRRecords,
  createHRRecord,
  updateHRStatus,
  getInventoryItems,
  createInventoryItem,
  adjustInventoryItem,
  getDepartments,
  createDepartment,
  getNotifications,
  markNotificationRead,
  getHospitalAuditLogs,
  getHospitalTickets,
  createHospitalTicket,
  dischargeBedWithInvoice
} from '../controllers/saasController.js';

const router = express.Router();

// Public Departments listing per hospital branch
router.get('/departments', getDepartments);

// Protected Multi-Tenant SaaS Operational Endpoints
router.use(protect);
router.use(tenantScope);

// Departments Admin creation
router.post('/departments', authorize('HOSPITAL_ADMIN', 'admin'), createDepartment);

// Radiology Workflow
router.get('/radiology', authorize('DOCTOR', 'RADIOLOGIST', 'HOSPITAL_ADMIN', 'PATIENT', 'admin'), getRadiologyOrders);
router.post('/radiology', authorize('DOCTOR', 'RADIOLOGIST', 'HOSPITAL_ADMIN', 'admin'), createRadiologyOrder);
router.put('/radiology/:id', authorize('RADIOLOGIST', 'DOCTOR', 'HOSPITAL_ADMIN', 'admin'), updateRadiologyOrder);

// Nursing Care & Vitals
router.get('/nursing', authorize('NURSE', 'DOCTOR', 'HOSPITAL_ADMIN', 'admin'), getNursingLogs);
router.post('/nursing', authorize('NURSE', 'DOCTOR', 'HOSPITAL_ADMIN', 'admin'), createNursingLog);
router.put('/nursing/:id/toggle', authorize('NURSE', 'DOCTOR', 'HOSPITAL_ADMIN', 'admin'), toggleNursingTask);

// Billing, Insurance & Refunds
router.get('/billing', authorize('ACCOUNTANT', 'HOSPITAL_ADMIN', 'RECEPTIONIST', 'PATIENT', 'admin'), getBillingOverview);
router.post('/billing', authorize('ACCOUNTANT', 'HOSPITAL_ADMIN', 'RECEPTIONIST', 'admin'), createBillingInvoice);
router.put('/billing/:id/pay', authorize('ACCOUNTANT', 'HOSPITAL_ADMIN', 'RECEPTIONIST', 'PATIENT', 'admin'), payBillingInvoice);
router.post('/billing/:id/refund', authorize('ACCOUNTANT', 'HOSPITAL_ADMIN', 'admin'), refundBillingInvoice);
router.put('/billing/:id/claim', authorize('ACCOUNTANT', 'HOSPITAL_ADMIN', 'admin'), updateInsuranceClaim);

// Connected Pharmacy Prescriptions & Dispense
router.get('/pharmacy/prescriptions', authorize('PHARMACIST', 'DOCTOR', 'HOSPITAL_ADMIN', 'admin'), getPharmacyPrescriptions);
router.post('/pharmacy/dispense', authorize('PHARMACIST', 'HOSPITAL_ADMIN', 'admin'), dispensePrescription);

// Admissions Discharge -> Billing Link
router.post('/admissions/discharge', authorize('RECEPTIONIST', 'NURSE', 'DOCTOR', 'HOSPITAL_ADMIN', 'admin'), dischargeBedWithInvoice);

// HR Attendance, Leaves & Payroll
router.get('/hr', authorize('HR_MANAGER', 'HOSPITAL_ADMIN', 'admin'), getHRRecords);
router.post('/hr', authorize('HR_MANAGER', 'HOSPITAL_ADMIN', 'admin'), createHRRecord);
router.put('/hr/:id/status', authorize('HR_MANAGER', 'HOSPITAL_ADMIN', 'admin'), updateHRStatus);

// Inventory Supplies & Equipment
router.get('/inventory', authorize('INVENTORY_MANAGER', 'PHARMACIST', 'LAB_TECHNICIAN', 'RADIOLOGIST', 'HOSPITAL_ADMIN', 'admin'), getInventoryItems);
router.post('/inventory', authorize('INVENTORY_MANAGER', 'HOSPITAL_ADMIN', 'admin'), createInventoryItem);
router.put('/inventory/:id', authorize('INVENTORY_MANAGER', 'HOSPITAL_ADMIN', 'admin'), adjustInventoryItem);

// Notifications, Audit Logs & Hospital Support Tickets
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);
router.get('/audit-logs', authorize('HOSPITAL_ADMIN', 'PLATFORM_SUPER_ADMIN', 'admin'), getHospitalAuditLogs);
router.get('/tickets', authorize('HOSPITAL_ADMIN', 'admin'), getHospitalTickets);
router.post('/tickets', authorize('HOSPITAL_ADMIN', 'admin'), createHospitalTicket);

export default router;
