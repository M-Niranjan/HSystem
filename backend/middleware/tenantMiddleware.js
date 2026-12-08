import mongoose from 'mongoose';
import Hospital from '../models/Hospital.js';
import { sandboxDB } from '../controllers/apiController.js';

/**
 * Centralized Multi-Tenant Scoping Middleware
 * Enforces strict hospital data isolation across all hospital-specific endpoints.
 */
export const tenantScope = async (req, res, next) => {
  try {
    // 1. Platform Super Admin can bypass single-hospital restriction on platform routes
    if (req.user && req.user.role === 'PLATFORM_SUPER_ADMIN') {
      req.isPlatformSuperAdmin = true;
      // If a specific hospital query is provided, allow Super Admin to inspect it
      if (req.query.hospitalId || req.headers['x-hospital-id']) {
        req.hospitalId = req.query.hospitalId || req.headers['x-hospital-id'];
      }
      return next();
    }

    let targetHospitalId = null;

    // 2. For authenticated Hospital Staff & Admins:
    // hospitalId MUST come from verified req.user context, never trusted from frontend body or query
    if (req.user && [
      'HOSPITAL_ADMIN',
      'DOCTOR',
      'RECEPTIONIST',
      'NURSE',
      'PHARMACIST',
      'LAB_TECHNICIAN',
      'RADIOLOGIST',
      'ACCOUNTANT',
      'HR_MANAGER',
      'INVENTORY_MANAGER'
    ].includes(req.user.role)) {
      if (!req.user.hospitalId) {
        return res.status(403).json({ 
          message: 'Security error: User account is not assigned to any hospital.' 
        });
      }
      targetHospitalId = req.user.hospitalId;
    } 
    // 3. For Patients or Public operations (e.g. booking, viewing doctor schedules):
    else {
      targetHospitalId = req.headers['x-hospital-id'] || req.query.hospitalId || req.body?.hospitalId || req.user?.hospitalId;
    }

    // 4. Validate Hospital ID presence
    if (!targetHospitalId) {
      // In offline sandbox development mode, fallback to default sandbox hospital ID
      if (mongoose.connection.readyState !== 1) {
        req.hospitalId = 'hosp_default_1';
        return next();
      }
      return res.status(400).json({ 
        message: 'Hospital context is required. Please specify a valid hospital.' 
      });
    }

    // 5. Query and verify Hospital status in MongoDB
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(targetHospitalId)) {
      const hospital = await Hospital.findById(targetHospitalId);

      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found or has been removed.' });
      }

      // Check tenant operational status
      if (hospital.status !== 'ACTIVE') {
        return res.status(403).json({ 
          message: `Access denied. Hospital account status is ${hospital.status}. ${hospital.statusReason ? `Reason: ${hospital.statusReason}` : 'Please contact platform administration.'}` 
        });
      }

      // Check subscription expiry
      if (hospital.subscriptionExpiresAt && new Date(hospital.subscriptionExpiresAt) < new Date()) {
        return res.status(403).json({
          message: 'Access denied. Hospital subscription has expired. Please renew the subscription.'
        });
      }

      req.hospital = hospital;
      req.hospitalId = hospital._id;
    } else {
      // Sandbox / string ID tenant verification (prevent removed, pending, or suspended tenant access)
      const targetStr = targetHospitalId.toString();
      if (Array.isArray(sandboxDB.removedHospitalIds) && sandboxDB.removedHospitalIds.includes(targetStr)) {
        return res.status(404).json({ message: 'Hospital not found or has been removed.' });
      }
      const sandboxHospital = (sandboxDB.hospitals || []).find(
        (h) => h._id === targetStr || h.id === targetStr || h.hospitalCode === targetStr
      );
      if (sandboxHospital && sandboxHospital.status !== 'ACTIVE') {
        return res.status(403).json({
          message: `Access denied. Hospital account status is ${sandboxHospital.status}. ${sandboxHospital.statusReason || 'Please contact platform administration.'}`
        });
      }
      req.hospital = sandboxHospital || null;
      req.hospitalId = sandboxHospital ? sandboxHospital._id : targetHospitalId;
    }

    next();
  } catch (error) {
    console.error('Tenant Scoping Middleware Error:', error);
    return res.status(500).json({ message: 'Failed to verify tenant scope' });
  }
};

/**
 * Cross-Tenant Validation Helper
 * Ensures an entity belongs to the current hospital before allowing read/update/delete.
 */
export const assertTenantOwnership = (entity, hospitalId) => {
  if (!entity) return false;
  if (!entity.hospitalId) return false;
  return entity.hospitalId.toString() === hospitalId.toString();
};
