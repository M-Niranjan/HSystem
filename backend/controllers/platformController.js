import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Hospital from '../models/Hospital.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import User from '../models/User.js';
import { DoctorProfile, Service, MedicareAppointment } from '../models/MedicareEntities.js';
import {
  Appointment,
  Department,
  Medicine,
  LabReport,
  BedRoom,
  EmergencyCase,
  Ambulance,
  Notification,
  HospitalMessage,
  Prescription
} from '../models/HospitalEntities.js';
import { HospitalMembership } from '../models/UnifiedPatientEntities.js';
import { AuditLog, SupportTicket } from '../models/SaaSEntities.js';
import { ensureSandboxSaaS, recordAudit } from './saasController.js';
import { sandboxDB } from './apiController.js';
import { saveSandboxStore } from '../utils/sandboxStore.js';
import { getTrackedTokenVersion } from '../utils/sessionRegistry.js';

// --- Token Generator Helper ---
const generatePlatformToken = (user) => {
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      role: 'PLATFORM_SUPER_ADMIN',
      fullName: user.fullName,
      tokenVersion: getTrackedTokenVersion(user.email || user._id || user.id)
    },
    process.env.JWT_SECRET || 'jwt_super_secret_123',
    { expiresIn: '30d' }
  );
};

// --- In-Memory Activity Log ---
const platformActivityLogs = [
  { id: 'act_1', action: 'System Initialization', target: 'MediCare+ SaaS Platform Online', timestamp: new Date(Date.now() - 3600000).toISOString(), performedBy: 'System' },
  { id: 'act_2', action: 'Hospital Active', target: 'MediCare+ Central Hospital (MED-001)', timestamp: new Date(Date.now() - 1800000).toISOString(), performedBy: 'Super Admin' }
];

export const logPlatformActivity = (action, target, performedBy = 'Super Admin') => {
  platformActivityLogs.unshift({
    id: `act_${Date.now()}`,
    action,
    target,
    timestamp: new Date().toISOString(),
    performedBy
  });
  if (platformActivityLogs.length > 50) platformActivityLogs.pop();
};

// 1. Super Admin Login
export const superAdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check MongoDB
    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.status(401).json({ message: 'Invalid Super Admin credentials' });
      }

      if (user.role !== 'PLATFORM_SUPER_ADMIN') {
        return res.status(403).json({ message: 'Access denied: Account lacks Platform Super Admin privileges' });
      }

      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid Super Admin credentials' });
      }

      const token = generatePlatformToken(user);
      logPlatformActivity('Super Admin Login', cleanEmail, user.fullName);

      return res.json({
        token,
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          role: 'PLATFORM_SUPER_ADMIN'
        }
      });
    } else {
      // Sandbox fallback
      if (cleanEmail === 'superadmin@medicare.com' && (password === 'SuperAdmin@2026!' || password === 'SuperAdmin@2025!' || password === 'admin123')) {
        const token = jwt.sign(
          { id: 'usr_superadmin', email: cleanEmail, role: 'PLATFORM_SUPER_ADMIN', fullName: 'SaaS Platform Owner' },
          process.env.JWT_SECRET || 'jwt_super_secret_123',
          { expiresIn: '30d' }
        );
        return res.json({
          token,
          user: {
            id: 'usr_superadmin',
            email: cleanEmail,
            fullName: 'SaaS Platform Owner',
            role: 'PLATFORM_SUPER_ADMIN'
          }
        });
      }
      return res.status(401).json({ message: 'Invalid Super Admin credentials' });
    }
  } catch (error) {
    console.error('Super Admin Login Error:', error);
    return res.status(500).json({ message: 'Internal server error during Super Admin login' });
  }
};

// 2. Get Platform Dashboard Metrics
export const getPlatformDashboard = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const [
        totalHospitals,
        activeHospitals,
        pendingHospitals,
        suspendedHospitals,
        rejectedHospitals,
        totalUsers,
        totalDoctors,
        totalPatients,
        hospitalsList
      ] = await Promise.all([
        Hospital.countDocuments({}),
        Hospital.countDocuments({ status: 'ACTIVE' }),
        Hospital.countDocuments({ status: 'PENDING' }),
        Hospital.countDocuments({ status: 'SUSPENDED' }),
        Hospital.countDocuments({ status: 'REJECTED' }),
        User.countDocuments({ role: { $ne: 'PLATFORM_SUPER_ADMIN' } }),
        User.countDocuments({ role: { $in: ['DOCTOR', 'doctor'] } }),
        User.countDocuments({ role: { $in: ['PATIENT', 'patient'] } }),
        Hospital.find({}).sort({ createdAt: -1 }).limit(10)
      ]);

      // Calculate subscription revenue
      const plans = await Hospital.aggregate([
        { $match: { status: 'ACTIVE' } },
        { $group: { _id: '$subscriptionPlan', count: { $sum: 1 } } }
      ]);

      const planRevenueMap = { BASIC: 99, PROFESSIONAL: 249, ENTERPRISE: 599 };
      let monthlyRevenue = 0;
      plans.forEach(p => {
        monthlyRevenue += (planRevenueMap[p._id] || 99) * p.count;
      });

      return res.json({
        kpis: {
          totalHospitals,
          activeHospitals,
          pendingHospitals,
          suspendedHospitals,
          rejectedHospitals,
          totalUsers,
          totalDoctors,
          totalPatients,
          monthlyRevenue,
          annualProjectedRevenue: monthlyRevenue * 12
        },
        subscriptionStats: plans,
        recentRegistrations: hospitalsList,
        activityLogs: platformActivityLogs.slice(0, 15)
      });
    } else {
      // Sandbox fallback metrics computed from shared sandboxDB
      const all = sandboxDB.hospitals;
      const activeHospitals = all.filter((h) => h.status === 'ACTIVE').length;
      const pendingHospitals = all.filter((h) => h.status === 'PENDING').length;
      const suspendedHospitals = all.filter((h) => h.status === 'SUSPENDED').length;
      const rejectedHospitals = all.filter((h) => h.status === 'REJECTED').length;
      const planRevenueMap = { BASIC: 99, PROFESSIONAL: 249, ENTERPRISE: 599 };
      const monthlyRevenue = all
        .filter((h) => h.status === 'ACTIVE')
        .reduce((sum, h) => sum + (planRevenueMap[h.subscriptionPlan] || 99), 0);

      return res.json({
        kpis: {
          totalHospitals: all.length,
          activeHospitals,
          pendingHospitals,
          suspendedHospitals,
          rejectedHospitals,
          totalUsers: sandboxDB.users.length,
          totalDoctors: sandboxDB.users.filter((u) => u.role === 'doctor').length,
          totalPatients: sandboxDB.users.filter((u) => u.role === 'patient').length,
          monthlyRevenue,
          annualProjectedRevenue: monthlyRevenue * 12
        },
        subscriptionStats: ['BASIC', 'PROFESSIONAL', 'ENTERPRISE'].map((code) => ({
          _id: code,
          count: all.filter((h) => h.status === 'ACTIVE' && h.subscriptionPlan === code).length
        })),
        recentRegistrations: all.slice(0, 10),
        activityLogs: platformActivityLogs.slice(0, 15)
      });
    }
  } catch (error) {
    console.error('Get Platform Dashboard Error:', error);
    return res.status(500).json({ message: 'Failed to retrieve platform dashboard' });
  }
};

// 3. List All Registered Hospitals (with filters & search)
export const getHospitals = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;

    const query = {};
    if (status && status !== 'ALL') {
      query.status = status.toUpperCase();
    }
    if (search) {
      query.$or = [
        { hospitalName: { $regex: search, $options: 'i' } },
        { hospitalCode: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (mongoose.connection.readyState === 1) {
      const skip = (Number(page) - 1) * Number(limit);
      const [hospitals, total] = await Promise.all([
        Hospital.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
        Hospital.countDocuments(query)
      ]);

      return res.json({
        hospitals,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      });
    } else {
      // Sandbox fallback from shared sandboxDB
      const filtered = sandboxDB.hospitals.filter((h) => {
        if (status && status !== 'ALL' && h.status !== status.toUpperCase()) return false;
        if (search) {
          const s = search.toLowerCase();
          return (
            (h.hospitalName || '').toLowerCase().includes(s) ||
            (h.hospitalCode || '').toLowerCase().includes(s) ||
            (h.city || '').toLowerCase().includes(s) ||
            (h.email || '').toLowerCase().includes(s)
          );
        }
        return true;
      });
      return res.json({ hospitals: filtered, total: filtered.length, page: 1, pages: 1 });
    }
  } catch (error) {
    console.error('Get Hospitals Error:', error);
    return res.status(500).json({ message: 'Failed to fetch hospitals' });
  }
};

// 4. Get Hospital Details by ID
export const getHospitalById = async (req, res) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const hospital = await Hospital.findById(id);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      // Operational counts for this specific hospital
      const [doctorsCount, staffCount, appointmentsCount] = await Promise.all([
        DoctorProfile.countDocuments({ hospitalId: id }),
        User.countDocuments({ hospitalId: id, role: { $in: ['RECEPTIONIST', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'receptionist', 'nurse', 'pharmacist', 'lab_technician'] } }),
        MedicareAppointment.countDocuments({ hospitalId: id })
      ]);

      return res.json({
        hospital,
        stats: {
          doctorsCount,
          staffCount,
          appointmentsCount
        }
      });
    } else {
      const hosp = sandboxDB.hospitals.find((h) => h._id === id) || sandboxDB.hospitals[0];
      return res.json({
        hospital: hosp,
        stats: { doctorsCount: 6, staffCount: 4, appointmentsCount: 15 }
      });
    }
  } catch (error) {
    console.error('Get Hospital Details Error:', error);
    return res.status(500).json({ message: 'Failed to fetch hospital details' });
  }
};

// 5. Approve Pending Hospital Registration
export const approveHospital = async (req, res) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const hospital = await Hospital.findById(id);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      hospital.status = 'ACTIVE';
      hospital.statusReason = 'Approved by Platform Super Administrator';
      hospital.subscriptionStatus = 'ACTIVE';
      await hospital.save();

      // Activate the hospital's admin user account
      if (hospital.adminInfo?.email) {
        await User.updateMany(
          { email: hospital.adminInfo.email.toLowerCase() },
          { $set: { status: 'active', hospitalId: hospital._id } }
        );
      }

      logPlatformActivity('Hospital Approved', `${hospital.hospitalName} (${hospital.hospitalCode})`, req.user?.fullName);

      return res.json({
        message: `Hospital '${hospital.hospitalName}' approved and activated successfully.`,
        hospital
      });
    } else {
      const hosp = sandboxDB.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Hospital not found' });
      hosp.status = 'ACTIVE';
      hosp.statusReason = 'Approved by Platform Super Administrator';
      hosp.subscriptionStatus = 'ACTIVE';
      if (hosp.adminInfo?.email) {
        sandboxDB.users.forEach((u) => {
          if (u.email?.toLowerCase() === hosp.adminInfo.email.toLowerCase()) {
            u.status = 'active';
            u.hospitalId = hosp._id;
          }
        });
      }
      logPlatformActivity('Hospital Approved', `${hosp.hospitalName} (${hosp.hospitalCode})`, req.user?.fullName);
      saveSandboxStore(sandboxDB);
      return res.json({ message: `Hospital '${hosp.hospitalName}' approved and activated successfully.`, hospital: hosp });
    }
  } catch (error) {
    console.error('Approve Hospital Error:', error);
    return res.status(500).json({ message: 'Failed to approve hospital' });
  }
};

// 6. Reject Pending Hospital Registration
export const rejectHospital = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const hospital = await Hospital.findById(id);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      hospital.status = 'REJECTED';
      hospital.statusReason = reason || 'Application did not meet accreditation criteria.';
      await hospital.save();

      // Deactivate associated admin user account
      if (hospital.adminInfo?.email) {
        await User.updateMany(
          { email: hospital.adminInfo.email.toLowerCase() },
          { $set: { status: 'disabled' } }
        );
      }

      logPlatformActivity('Hospital Rejected', `${hospital.hospitalName} - Reason: ${hospital.statusReason}`, req.user?.fullName);

      return res.json({
        message: `Hospital '${hospital.hospitalName}' rejected.`,
        hospital
      });
    } else {
      const hosp = sandboxDB.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Hospital not found' });
      hosp.status = 'REJECTED';
      hosp.statusReason = reason || 'Application did not meet accreditation criteria.';
      if (hosp.adminInfo?.email) {
        sandboxDB.users.forEach((u) => {
          if (u.email?.toLowerCase() === hosp.adminInfo.email.toLowerCase()) {
            u.status = 'disabled';
          }
        });
      }
      logPlatformActivity('Hospital Rejected', `${hosp.hospitalName}`, req.user?.fullName);
      saveSandboxStore(sandboxDB);
      return res.json({ message: `Hospital '${hosp.hospitalName}' rejected.`, hospital: hosp });
    }
  } catch (error) {
    console.error('Reject Hospital Error:', error);
    return res.status(500).json({ message: 'Failed to reject hospital' });
  }
};

// 7. Update Hospital Status (Activate or Suspend)
export const updateHospitalStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    if (!['ACTIVE', 'SUSPENDED', 'PENDING'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be ACTIVE, SUSPENDED, or PENDING' });
    }

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const hospital = await Hospital.findById(id);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      hospital.status = status;
      hospital.statusReason = reason || `Status set to ${status} by Platform Super Administrator`;
      await hospital.save();

      // If suspended, suspend associated admin user account
      if (status === 'SUSPENDED' && hospital.adminInfo?.email) {
        await User.updateMany(
          { email: hospital.adminInfo.email.toLowerCase() },
          { $set: { status: 'suspended' } }
        );
      } else if (status === 'ACTIVE' && hospital.adminInfo?.email) {
        await User.updateMany(
          { email: hospital.adminInfo.email.toLowerCase() },
          { $set: { status: 'active' } }
        );
      }

      logPlatformActivity(`Hospital ${status}`, `${hospital.hospitalName} (${hospital.hospitalCode})`, req.user?.fullName);

      return res.json({
        message: `Hospital '${hospital.hospitalName}' status updated to ${status}.`,
        hospital
      });
    } else {
      const hosp = sandboxDB.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Hospital not found' });
      hosp.status = status;
      hosp.statusReason = reason || `Status set to ${status} by Platform Super Administrator`;
      if (hosp.adminInfo?.email) {
        sandboxDB.users.forEach((u) => {
          if (u.email?.toLowerCase() === hosp.adminInfo.email.toLowerCase()) {
            u.status = status === 'ACTIVE' ? 'active' : status === 'SUSPENDED' ? 'suspended' : 'pending';
          }
        });
      }
      logPlatformActivity(`Hospital ${status}`, `${hosp.hospitalName} (${hosp.hospitalCode})`, req.user?.fullName);
      saveSandboxStore(sandboxDB);
      return res.json({ message: `Hospital '${hosp.hospitalName}' status updated to ${status}.`, hospital: hosp });
    }
  } catch (error) {
    console.error('Update Hospital Status Error:', error);
    return res.status(500).json({ message: 'Failed to update hospital status' });
  }
};

// 8. Manage Subscription Tiers
export const getSubscriptionPlans = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const plans = await SubscriptionPlan.find({ isActive: true });
      return res.json({ plans });
    } else {
      return res.json({
        plans: [
          { code: 'BASIC', name: 'Basic Clinic', priceMonthly: 99, maxDoctors: 10, maxStaff: 20 },
          { code: 'PROFESSIONAL', name: 'Professional Hospital', priceMonthly: 249, maxDoctors: 35, maxStaff: 75 },
          { code: 'ENTERPRISE', name: 'Enterprise Medical Center', priceMonthly: 599, maxDoctors: 150, maxStaff: 300 }
        ]
      });
    }
  } catch (error) {
    console.error('Get Subscription Plans Error:', error);
    return res.status(500).json({ message: 'Failed to retrieve subscription plans' });
  }
};

// 9. Update Hospital Subscription
export const updateHospitalSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { subscriptionPlan, subscriptionStatus, durationMonths = 12 } = req.body;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const hospital = await Hospital.findById(id);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      if (subscriptionPlan) hospital.subscriptionPlan = subscriptionPlan;
      if (subscriptionStatus) hospital.subscriptionStatus = subscriptionStatus;

      const newExpiry = new Date();
      newExpiry.setMonth(newExpiry.getMonth() + Number(durationMonths));
      hospital.subscriptionExpiresAt = newExpiry;

      await hospital.save();

      logPlatformActivity('Subscription Updated', `${hospital.hospitalName} -> Plan: ${hospital.subscriptionPlan}`, req.user?.fullName);

      return res.json({
        message: `Subscription for '${hospital.hospitalName}' updated to ${hospital.subscriptionPlan}.`,
        hospital
      });
    } else {
      const hosp = sandboxDB.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Hospital not found' });
      if (subscriptionPlan) hosp.subscriptionPlan = subscriptionPlan;
      if (subscriptionStatus) hosp.subscriptionStatus = subscriptionStatus;
      logPlatformActivity('Subscription Updated', `${hosp.hospitalName} -> Plan: ${hosp.subscriptionPlan}`, req.user?.fullName);
      saveSandboxStore(sandboxDB);
      return res.json({ message: `Subscription for '${hosp.hospitalName}' updated to ${hosp.subscriptionPlan}.`, hospital: hosp });
    }
  } catch (error) {
    console.error('Update Hospital Subscription Error:', error);
    return res.status(500).json({ message: 'Failed to update hospital subscription' });
  }
};

// 10. Permanently Remove / Delete a Hospital Tenant (Platform Super Admin Only)
export const deleteHospital = async (req, res) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const hospital = await Hospital.findById(id);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      const hospitalLabel = `${hospital.hospitalName} (${hospital.hospitalCode})`;
      const hospId = hospital._id;

      await Promise.all([
        Hospital.deleteOne({ _id: hospId }),
        User.deleteMany({ hospitalId: hospId, role: { $ne: 'PLATFORM_SUPER_ADMIN' } }),
        DoctorProfile.deleteMany({ hospitalId: hospId }),
        Service.deleteMany({ hospitalId: hospId }),
        MedicareAppointment.deleteMany({ hospitalId: hospId }),
        Appointment.deleteMany({ hospitalId: hospId }),
        Department.deleteMany({ hospitalId: hospId }),
        Medicine.deleteMany({ hospitalId: hospId }),
        LabReport.deleteMany({ hospitalId: hospId }),
        BedRoom.deleteMany({ hospitalId: hospId }),
        EmergencyCase.deleteMany({ hospitalId: hospId }),
        Ambulance.deleteMany({ hospitalId: hospId }),
        Prescription.deleteMany({ hospitalId: hospId }),
        Notification.deleteMany({ hospitalId: hospId }),
        HospitalMessage.deleteMany({ hospitalId: hospId }),
        HospitalMembership.deleteMany({ hospitalId: hospId })
      ]);

      logPlatformActivity('Hospital Removed', hospitalLabel, req.user?.fullName);

      return res.json({
        success: true,
        removedId: id,
        hospitalCode: hospital.hospitalCode,
        message: `Hospital '${hospital.hospitalName}' has been permanently removed by Platform Admin.`
      });
    } else {
      const idx = sandboxDB.hospitals.findIndex((h) => h._id === id || h.id === id || h.hospitalCode === id);
      if (idx === -1) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      const [removed] = sandboxDB.hospitals.splice(idx, 1);
      if (!Array.isArray(sandboxDB.removedHospitalIds)) {
        sandboxDB.removedHospitalIds = [];
      }
      [removed._id, removed.id, removed.hospitalCode].filter(Boolean).forEach((key) => {
        if (!sandboxDB.removedHospitalIds.includes(String(key))) {
          sandboxDB.removedHospitalIds.push(String(key));
        }
      });

      const removedAdminEmail = removed.adminInfo?.email?.toLowerCase();
      sandboxDB.users = sandboxDB.users.filter((u) => {
        if (u.role === 'PLATFORM_SUPER_ADMIN') return true;
        if (u.hospitalId && (u.hospitalId === removed._id || u.hospitalId === removed.id)) return false;
        if (removedAdminEmail && u.email?.toLowerCase() === removedAdminEmail && u.role === 'HOSPITAL_ADMIN') return false;
        return true;
      });
      sandboxDB.appointments = sandboxDB.appointments.filter((a) => a.hospitalId !== removed._id && a.hospitalId !== removed.id);
      sandboxDB.departments = sandboxDB.departments.filter((d) => d.hospitalId !== removed._id && d.hospitalId !== removed.id);
      sandboxDB.medicines = sandboxDB.medicines.filter((m) => m.hospitalId !== removed._id && m.hospitalId !== removed.id);
      sandboxDB.bedRooms = sandboxDB.bedRooms.filter((b) => b.hospitalId !== removed._id && b.hospitalId !== removed.id);
      sandboxDB.emergencyCases = sandboxDB.emergencyCases.filter((e) => e.hospitalId !== removed._id && e.hospitalId !== removed.id);
      sandboxDB.ambulances = sandboxDB.ambulances.filter((a) => a.hospitalId !== removed._id && a.hospitalId !== removed.id);
      sandboxDB.messages = (sandboxDB.messages || []).filter((m) => m.hospitalId !== removed._id && m.hospitalId !== removed.id);

      logPlatformActivity('Hospital Removed', `${removed.hospitalName} (${removed.hospitalCode})`, req.user?.fullName);
      saveSandboxStore(sandboxDB);

      return res.json({
        success: true,
        removedId: removed._id || id,
        hospitalCode: removed.hospitalCode,
        message: `Hospital '${removed.hospitalName}' has been permanently removed by Platform Admin.`
      });
    }
  } catch (error) {
    console.error('Delete Hospital Error:', error);
    return res.status(500).json({ message: 'Failed to remove hospital' });
  }
};

// 9. Platform-Wide Users Governance
export const getPlatformUsers = async (req, res) => {
  try {
    const { role = 'ALL', status = 'ALL', search = '', page = 1, limit = 25 } = req.query;
    const cleanSearch = String(search || '').toLowerCase().trim();

    if (mongoose.connection.readyState === 1) {
      const query = { role: { $ne: 'PLATFORM_SUPER_ADMIN' } };
      if (role !== 'ALL') query.role = new RegExp(`^${role}$`, 'i');
      if (status !== 'ALL') query.status = status.toLowerCase();
      if (cleanSearch) {
        query.$or = [
          { fullName: { $regex: cleanSearch, $options: 'i' } },
          { email: { $regex: cleanSearch, $options: 'i' } },
          { employeeId: { $regex: cleanSearch, $options: 'i' } }
        ];
      }
      const skip = (Number(page) - 1) * Number(limit);
      const [users, total] = await Promise.all([
        User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
        User.countDocuments(query)
      ]);
      return res.json({ users, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
    }

    const users = (sandboxDB.users || [])
      .filter((u) => {
        if (String(u.role).toUpperCase() === 'PLATFORM_SUPER_ADMIN') return false;
        if (role !== 'ALL' && String(u.role || '').toLowerCase() !== String(role).toLowerCase()) return false;
        if (status !== 'ALL' && String(u.status || 'active').toLowerCase() !== String(status).toLowerCase()) return false;
        if (cleanSearch) {
          return (
            (u.fullName || '').toLowerCase().includes(cleanSearch) ||
            (u.email || '').toLowerCase().includes(cleanSearch) ||
            (u.employeeId || '').toLowerCase().includes(cleanSearch)
          );
        }
        return true;
      })
      .map(({ password, ...rest }) => rest);

    return res.json({ users, total: users.length, page: 1, pages: 1 });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load platform users' });
  }
};

export const updatePlatformUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['active', 'approved', 'pending', 'disabled', 'suspended'].includes(String(status || '').toLowerCase())) {
      return res.status(400).json({ message: 'Invalid target user status.' });
    }
    const cleanStatus = String(status).toLowerCase();

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const user = await User.findByIdAndUpdate(id, { status: cleanStatus }, { new: true }).select('-password');
      if (!user) return res.status(404).json({ message: 'User account not found.' });
      await recordAudit({ hospitalId: user.hospitalId || 'PLATFORM', user: req.user, action: `User Status -> ${cleanStatus}`, module: 'Platform Users', target: user.email, severity: 'warning' });
      return res.json({ user });
    }

    const user = (sandboxDB.users || []).find((u) => u.id === id || u._id === id);
    if (!user) return res.status(404).json({ message: 'User account not found.' });
    user.status = cleanStatus;
    saveSandboxStore(sandboxDB);
    await recordAudit({ hospitalId: user.hospitalId || 'PLATFORM', user: req.user, action: `User Status -> ${cleanStatus}`, module: 'Platform Users', target: user.email, severity: 'warning' });
    return res.json({ user });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to update user status' });
  }
};

// 10. System Health & Infrastructure Telemetry
export const getPlatformHealth = async (req, res) => {
  ensureSandboxSaaS();
  const mem = process.memoryUsage();
  const dbOnline = mongoose.connection.readyState === 1;
  return res.json({
    ok: true,
    service: 'MediCare+ Multi-Tenant SaaS API',
    uptimeSeconds: Math.round(process.uptime()),
    database: {
      connected: dbOnline,
      mode: dbOnline ? 'MongoDB Primary' : 'Persistent File Sandbox (sandbox-store.json)'
    },
    memory: {
      rssMB: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMB: Math.round(mem.heapUsed / (1024 * 1024))
    },
    counts: {
      hospitals: dbOnline ? await Hospital.countDocuments({}) : sandboxDB.hospitals.length,
      users: dbOnline ? await User.countDocuments({}) : sandboxDB.users.length,
      openTickets: dbOnline ? await SupportTicket.countDocuments({ status: { $in: ['Open', 'In Progress'] } }) : sandboxDB.supportTickets.filter((t) => ['Open', 'In Progress'].includes(t.status)).length
    },
    timestamp: new Date().toISOString()
  });
};

// 11. Platform Global Audit Logs
export const getPlatformAuditLogs = async (req, res) => {
  ensureSandboxSaaS();
  if (mongoose.connection.readyState === 1) {
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(120);
    return res.json(logs);
  }
  return res.json(sandboxDB.auditLogs.slice(0, 120));
};

// 12. Support Tickets Governance
export const getPlatformTickets = async (req, res) => {
  ensureSandboxSaaS();
  if (mongoose.connection.readyState === 1) {
    const tickets = await SupportTicket.find({}).sort({ createdAt: -1 });
    return res.json(tickets);
  }
  return res.json(sandboxDB.supportTickets);
};

export const updatePlatformTicket = async (req, res) => {
  const { id } = req.params;
  const { status, resolutionNote } = req.body;
  ensureSandboxSaaS();

  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
    const ticket = await SupportTicket.findByIdAndUpdate(
      id,
      { ...(status ? { status } : {}), ...(resolutionNote !== undefined ? { resolutionNote } : {}) },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
    await recordAudit({ hospitalId: ticket.hospitalId, user: req.user, action: `Ticket ${ticket.status}`, module: 'Support', target: ticket.subject });
    return res.json(ticket);
  }

  const ticket = sandboxDB.supportTickets.find((t) => t._id === id || t.id === id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
  if (status) ticket.status = status;
  if (resolutionNote !== undefined) ticket.resolutionNote = resolutionNote;
  saveSandboxStore(sandboxDB);
  await recordAudit({ hospitalId: ticket.hospitalId, user: req.user, action: `Ticket ${ticket.status}`, module: 'Support', target: ticket.subject });
  return res.json(ticket);
};

// 13. Platform Settings Governance
export const getPlatformSettings = async (req, res) => {
  ensureSandboxSaaS();
  return res.json(sandboxDB.platformSettings);
};

export const updatePlatformSettings = async (req, res) => {
  ensureSandboxSaaS();
  const allowed = ['platformName', 'maintenanceMode', 'allowPublicHospitalRegistration', 'enforceStrictTenantLock', 'sessionTimeoutMinutes', 'defaultPlan', 'supportEmail'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      sandboxDB.platformSettings[key] = req.body[key];
    }
  }
  saveSandboxStore(sandboxDB);
  await recordAudit({ hospitalId: 'PLATFORM', user: req.user, action: 'Platform Settings Updated', module: 'Platform Settings', target: sandboxDB.platformSettings.platformName });
  return res.json(sandboxDB.platformSettings);
};
