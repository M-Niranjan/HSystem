import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Hospital from '../models/Hospital.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import User from '../models/User.js';
import { DoctorProfile, MedicareAppointment } from '../models/MedicareEntities.js';
import { Appointment } from '../models/HospitalEntities.js';

// --- Token Generator Helper ---
const generatePlatformToken = (user) => {
  return jwt.sign(
    { 
      id: user._id || user.id, 
      email: user.email, 
      role: 'PLATFORM_SUPER_ADMIN', 
      fullName: user.fullName 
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
      // Sandbox fallback metrics
      return res.json({
        kpis: {
          totalHospitals: 2,
          activeHospitals: 1,
          pendingHospitals: 1,
          suspendedHospitals: 0,
          rejectedHospitals: 0,
          totalUsers: 12,
          totalDoctors: 6,
          totalPatients: 3,
          monthlyRevenue: 599,
          annualProjectedRevenue: 7188
        },
        subscriptionStats: [{ _id: 'ENTERPRISE', count: 1 }],
        recentRegistrations: [
          {
            _id: 'hosp_default_1',
            hospitalName: 'MediCare+ Central Hospital',
            hospitalCode: 'MED-001',
            slug: 'medicare-central',
            city: 'Metro City',
            status: 'ACTIVE',
            subscriptionPlan: 'ENTERPRISE',
            createdAt: new Date().toISOString(),
            adminInfo: { fullName: 'Central Administrator', email: 'admin@medicare.com' }
          }
        ],
        activityLogs: platformActivityLogs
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
      // Sandbox fallback
      const sample = [
        {
          _id: 'hosp_default_1',
          hospitalName: 'MediCare+ Central Hospital',
          hospitalCode: 'MED-001',
          slug: 'medicare-central',
          email: 'contact@medicare.com',
          phone: '+1-555-MEDICARE',
          address: '100 Medical Center Blvd',
          city: 'Metro City',
          state: 'Central',
          country: 'India',
          postalCode: '110001',
          registrationNumber: 'MED-REG-2026-001',
          hospitalType: 'Multispecialty Hospital',
          logo: '/hospital_default.png',
          status: 'ACTIVE',
          subscriptionPlan: 'ENTERPRISE',
          subscriptionStatus: 'ACTIVE',
          createdAt: new Date().toISOString(),
          adminInfo: { fullName: 'Central Administrator', email: 'admin@medicare.com' }
        }
      ];
      return res.json({ hospitals: sample, total: 1, page: 1, pages: 1 });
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
      return res.json({
        hospital: {
          _id: id,
          hospitalName: 'MediCare+ Central Hospital',
          hospitalCode: 'MED-001',
          slug: 'medicare-central',
          city: 'Metro City',
          status: 'ACTIVE',
          subscriptionPlan: 'ENTERPRISE'
        },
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
      return res.json({ message: 'Hospital approved successfully (sandbox mode)' });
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
      return res.json({ message: 'Hospital application rejected (sandbox mode)' });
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
      return res.json({ message: `Hospital status updated to ${status} (sandbox mode)` });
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
      return res.json({ message: 'Hospital subscription updated (sandbox mode)' });
    }
  } catch (error) {
    console.error('Update Hospital Subscription Error:', error);
    return res.status(500).json({ message: 'Failed to update hospital subscription' });
  }
};
