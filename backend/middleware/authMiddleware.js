import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { getTrackedTokenVersion } from '../utils/sessionRegistry.js';

// Canonical role mapping helper
export const normalizeRole = (role) => {
  if (!role) return 'PATIENT';
  const r = role.toString().toUpperCase();
  if (r === 'SUPERADMIN' || r === 'SUPER_ADMIN' || r === 'PLATFORM_SUPER_ADMIN') return 'PLATFORM_SUPER_ADMIN';
  if (r === 'ADMIN' || r === 'HOSPITAL_ADMIN') return 'HOSPITAL_ADMIN';
  if (r === 'DOCTOR') return 'DOCTOR';
  if (r === 'PATIENT') return 'PATIENT';
  if (r === 'RECEPTIONIST') return 'RECEPTIONIST';
  if (r === 'NURSE') return 'NURSE';
  if (r === 'PHARMACIST') return 'PHARMACIST';
  if (r === 'LAB_TECHNICIAN' || r === 'LAB' || r === 'LABTECH') return 'LAB_TECHNICIAN';
  if (r === 'RADIOLOGIST' || r === 'RADIOLOGY') return 'RADIOLOGIST';
  if (r === 'ACCOUNTANT' || r === 'FINANCE' || r === 'BILLING') return 'ACCOUNTANT';
  if (r === 'HR_MANAGER' || r === 'HR') return 'HR_MANAGER';
  if (r === 'INVENTORY_MANAGER' || r === 'INVENTORY') return 'INVENTORY_MANAGER';
  return r;
};

// Protect Routes - Strict JWT Signature Verification
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      if (!token || token === 'null' || token === 'undefined') {
        return res.status(401).json({ message: 'Not authorized, token is missing or malformed' });
      }

      // Verify JWT signature using server secret key
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'jwt_super_secret_123'
      );

      const userId = decoded.id || decoded._id || decoded.userId;
      if (!userId) {
        return res.status(401).json({ message: 'Token payload missing user identifier' });
      }

      // If MongoDB is connected, load fresh user record
      if (mongoose.connection.readyState === 1) {
        let user;
        if (mongoose.Types.ObjectId.isValid(userId)) {
          user = await User.findById(userId).select('-password');
        } else {
          user = await User.findOne({ email: decoded.email }).select('-password');
        }

        if (!user) {
          return res.status(401).json({ message: 'User belonging to this token no longer exists' });
        }

        // Account status guard
        if (user.status === 'suspended' || user.status === 'disabled') {
          return res.status(403).json({
            message: `Account is ${user.status}. Please contact system administration.`
          });
        }

        const activeVersion = Math.max(
          Number(user.tokenVersion || 0),
          getTrackedTokenVersion(user.email || user._id)
        );
        if (decoded.tokenVersion !== undefined && Number(decoded.tokenVersion) < activeVersion) {
          return res.status(401).json({
            message: 'Session revoked after signing out of all devices. Please sign in again.'
          });
        }

        req.user = {
          _id: user._id,
          id: user._id.toString(),
          email: user.email,
          fullName: user.fullName,
          role: normalizeRole(user.role),
          rawRole: user.role,
          hospitalId: user.hospitalId ? user.hospitalId.toString() : null,
          status: user.status,
          tokenVersion: activeVersion
        };
      } else {
        const trackedVersion = getTrackedTokenVersion(decoded.email || userId);
        if (decoded.tokenVersion !== undefined && Number(decoded.tokenVersion) < trackedVersion) {
          return res.status(401).json({
            message: 'Session revoked after signing out of all devices. Please sign in again.'
          });
        }
        // Fallback for offline dev/sandbox with decoded verified claims
        req.user = {
          _id: userId,
          id: userId,
          email: decoded.email,
          fullName: decoded.fullName || decoded.name || 'Sandbox User',
          role: normalizeRole(decoded.role),
          rawRole: decoded.role,
          hospitalId: decoded.hospitalId ? decoded.hospitalId.toString() : (decoded.role === 'PLATFORM_SUPER_ADMIN' ? null : 'hosp_default_1'),
          status: decoded.status || 'active',
          tokenVersion: trackedVersion
        };
      }

      return next();
    } catch (error) {
      console.error('JWT Token Verification Fail:', error.message);
      return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no authorization header provided' });
};

// Role Authorization Check - Supports canonical and legacy roles
export const authorize = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map(r => normalizeRole(r));

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized, session expired' });
    }

    const userRole = normalizeRole(req.user.role);

    // Check if role is authorized
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        message: `Forbidden: Access restricted. Required role: [${allowedRoles.join(', ')}]. Current role: [${req.user.role}]`
      });
    }

    next();
  };
};
