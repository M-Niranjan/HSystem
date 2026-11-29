import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Hospital from '../models/Hospital.js';
import User from '../models/User.js';
import { DoctorProfile, MedicareAppointment } from '../models/MedicareEntities.js';
import { 
  Appointment, 
  BedRoom, 
  Medicine, 
  LabReport, 
  EmergencyCase, 
  Department 
} from '../models/HospitalEntities.js';
import { logPlatformActivity } from './platformController.js';

// Helper: Slugify hospital name
const generateSlug = (name, city = '') => {
  const base = `${name} ${city}`.toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-');
  return `${base}-${Math.floor(100 + Math.random() * 900)}`;
};

// Helper: Generate Hospital Code
const generateHospitalCode = (name) => {
  const prefix = name.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'HSP';
  const randomNum = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${randomNum}`;
};

// 1. Public Hospital Registration (Self-Onboarding)
export const registerHospital = async (req, res) => {
  try {
    const hospitalName = (req.body.hospitalName || req.body.name || '').trim();
    const hospitalEmail = (req.body.hospitalEmail || req.body.contactEmail || req.body.email || '').trim();
    const contactNumber = (req.body.contactNumber || req.body.phone || '').trim();
    const hospitalAddress = (req.body.hospitalAddress || req.body.address || '').trim();
    const city = (req.body.city || '').trim();
    const state = (req.body.state || '').trim();
    const country = (req.body.country || 'India').trim();
    const postalCode = (req.body.postalCode || '').trim();
    const registrationNumber = (req.body.registrationNumber || req.body.licenseNumber || '').trim();
    const hospitalType = req.body.hospitalType || req.body.type || 'Multispecialty Hospital';
    const logo = req.body.logo || '/hospital_default.png';
    const adminFullName = (req.body.adminFullName || req.body.adminName || '').trim();
    const adminEmail = (req.body.adminEmail || '').trim();
    const adminPhone = (req.body.adminPhone || '').trim();
    const password = req.body.password || req.body.adminPassword || '';
    const confirmPassword = req.body.confirmPassword;
    const subscriptionPlan = req.body.subscriptionPlan || 'PROFESSIONAL';

    // Validation
    if (!hospitalName || !hospitalEmail || !contactNumber || !hospitalAddress || !city || !registrationNumber || !adminFullName || !adminEmail || !password) {
      return res.status(400).json({ message: 'All required hospital and administrator fields must be filled.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Admin password must be at least 6 characters long.' });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const cleanHospitalEmail = hospitalEmail.toLowerCase().trim();
    const cleanAdminEmail = adminEmail.toLowerCase().trim();

    if (mongoose.connection.readyState === 1) {
      // Check for uniqueness
      const [existingHospEmail, existingRegNum, existingAdminUser] = await Promise.all([
        Hospital.findOne({ email: cleanHospitalEmail }),
        Hospital.findOne({ registrationNumber: registrationNumber.trim() }),
        User.findOne({ email: cleanAdminEmail })
      ]);

      if (existingHospEmail) {
        return res.status(400).json({ message: 'A hospital is already registered with this email address.' });
      }
      if (existingRegNum) {
        return res.status(400).json({ message: 'A hospital is already registered with this medical registration number.' });
      }
      if (existingAdminUser) {
        return res.status(400).json({ message: 'An account with this administrator email already exists.' });
      }

      // Generate unique slug & code
      let slug = generateSlug(hospitalName, city);
      let hospitalCode = generateHospitalCode(hospitalName);

      // Create Hospital in PENDING status
      const newHospital = await Hospital.create({
        hospitalName: hospitalName.trim(),
        hospitalCode,
        slug,
        email: cleanHospitalEmail,
        phone: contactNumber.trim(),
        address: hospitalAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        country: country.trim(),
        postalCode: postalCode.trim(),
        registrationNumber: registrationNumber.trim(),
        hospitalType,
        logo,
        adminInfo: {
          fullName: adminFullName.trim(),
          email: cleanAdminEmail,
          phone: adminPhone ? adminPhone.trim() : ''
        },
        status: 'PENDING',
        subscriptionPlan: 'BASIC',
        subscriptionStatus: 'TRIAL',
        subscriptionExpiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14-day trial
      });

      // Create Hospital Admin user in PENDING status
      await User.create({
        email: cleanAdminEmail,
        password,
        role: 'HOSPITAL_ADMIN',
        fullName: adminFullName.trim(),
        phoneNumber: adminPhone ? adminPhone.trim() : '',
        hospitalId: newHospital._id,
        status: 'pending' // Admin account cannot log in until hospital is APPROVED
      });

      logPlatformActivity('New Hospital Application', `${newHospital.hospitalName} (${newHospital.hospitalCode})`, 'Public Intake');

      return res.status(201).json({
        success: true,
        message: `Hospital '${newHospital.hospitalName}' registration submitted successfully. Your application is currently under review by Platform Administration. You will receive access once approved.`,
        hospital: {
          id: newHospital._id,
          hospitalName: newHospital.hospitalName,
          hospitalCode: newHospital.hospitalCode,
          status: newHospital.status,
          email: newHospital.email
        }
      });
    } else {
      // Sandbox fallback
      logPlatformActivity('New Hospital Application (Sandbox)', hospitalName, 'Public Intake');
      const hCode = generateHospitalCode(hospitalName);
      return res.status(201).json({
        success: true,
        message: `Hospital '${hospitalName}' registration submitted successfully. Approval pending.`,
        hospital: {
          id: `hosp_${Date.now()}`,
          name: hospitalName,
          hospitalName,
          hospitalCode: hCode,
          status: 'PENDING',
          email: cleanHospitalEmail,
          contactEmail: cleanHospitalEmail,
          subscriptionPlan
        }
      });
    }
  } catch (error) {
    console.error('Register Hospital Error:', error);
    return res.status(500).json({ message: 'Internal server error while processing hospital registration.' });
  }
};

// 2. Public Active Hospital Directory (for Patient Discovery & Hospital Selection)
export const getPublicHospitals = async (req, res) => {
  try {
    const { search, city, hospitalType } = req.query;

    const query = { status: 'ACTIVE' }; // Strictly ACTIVE hospitals only - never expose PENDING or SUSPENDED
    if (search) {
      query.$or = [
        { hospitalName: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { state: { $regex: search, $options: 'i' } }
      ];
    }
    if (city) {
      query.city = { $regex: city, $options: 'i' };
    }
    if (hospitalType) {
      query.hospitalType = hospitalType;
    }

    if (mongoose.connection.readyState === 1) {
      const hospitals = await Hospital.find(query)
        .select('hospitalName hospitalCode slug email phone address city state country postalCode hospitalType logo subscriptionPlan settings')
        .sort({ hospitalName: 1 });

      const formatted = hospitals.map(h => {
        const obj = h.toObject ? h.toObject({ virtuals: true }) : h;
        return {
          ...obj,
          name: obj.hospitalName || obj.name,
          hospitalName: obj.hospitalName || obj.name,
          contactEmail: obj.email || obj.contactEmail
        };
      });

      return res.json({ hospitals: formatted, success: true });
    } else {
      // Sandbox fallback
      return res.json({
        hospitals: [
          {
            _id: 'hosp_default_1',
            name: 'MediCare+ Central Hospital',
            hospitalName: 'MediCare+ Central Hospital',
            hospitalCode: 'MED-001',
            slug: 'medicare-central',
            city: 'Metro City',
            state: 'Central',
            country: 'India',
            address: '100 Medical Center Blvd',
            phone: '+1-555-MEDICARE',
            contactEmail: 'contact@medicare.com',
            hospitalType: 'Multispecialty Hospital',
            logo: '/hospital_default.png',
            subscriptionPlan: 'ENTERPRISE',
            status: 'ACTIVE'
          }
        ],
        success: true
      });
    }
  } catch (error) {
    console.error('Get Public Hospitals Error:', error);
    return res.status(500).json({ message: 'Failed to retrieve hospital directory' });
  }
};

// 3. Get Public Hospital by Slug
export const getHospitalBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    if (mongoose.connection.readyState === 1) {
      const hospital = await Hospital.findOne({ slug: slug.toLowerCase(), status: 'ACTIVE' })
        .select('hospitalName hospitalCode slug email phone address city state country postalCode hospitalType logo subscriptionPlan settings');

      if (!hospital) {
        return res.status(404).json({ message: 'Active hospital not found with this identifier' });
      }

      return res.json({ hospital });
    } else {
      return res.json({
        hospital: {
          _id: 'hosp_default_1',
          hospitalName: 'MediCare+ Central Hospital',
          hospitalCode: 'MED-001',
          slug: 'medicare-central',
          city: 'Metro City',
          state: 'Central',
          hospitalType: 'Multispecialty Hospital',
          logo: '/hospital_default.png'
        }
      });
    }
  } catch (error) {
    console.error('Get Hospital By Slug Error:', error);
    return res.status(500).json({ message: 'Failed to retrieve hospital details' });
  }
};

// 4. Get Hospital Profile (for Authenticated Hospital Admin)
export const getHospitalProfile = async (req, res) => {
  try {
    const hospitalId = req.hospitalId;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(hospitalId)) {
      const hospital = await Hospital.findById(hospitalId);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital profile not found' });
      }
      return res.json({ hospital });
    } else {
      return res.json({
        hospital: {
          _id: hospitalId || 'hosp_default_1',
          hospitalName: 'MediCare+ Central Hospital',
          hospitalCode: 'MED-001',
          email: 'admin@medicare.com',
          phone: '+1-555-MEDICARE',
          address: '100 Medical Center Blvd',
          city: 'Metro City',
          state: 'Central',
          status: 'ACTIVE',
          subscriptionPlan: 'ENTERPRISE'
        }
      });
    }
  } catch (error) {
    console.error('Get Hospital Profile Error:', error);
    return res.status(500).json({ message: 'Failed to load hospital profile' });
  }
};

// 5. Update Hospital Profile (for Authenticated Hospital Admin)
export const updateHospitalProfile = async (req, res) => {
  try {
    const hospitalId = req.hospitalId;
    const { phone, address, city, state, postalCode, logo, settings } = req.body;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(hospitalId)) {
      const hospital = await Hospital.findById(hospitalId);
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      if (phone) hospital.phone = phone.trim();
      if (address) hospital.address = address.trim();
      if (city) hospital.city = city.trim();
      if (state) hospital.state = state.trim();
      if (postalCode) hospital.postalCode = postalCode.trim();
      if (logo) hospital.logo = logo.trim();
      if (settings) {
        hospital.settings = { ...hospital.settings, ...settings };
      }

      await hospital.save();

      return res.json({ 
        message: 'Hospital profile and branding updated successfully', 
        hospital 
      });
    } else {
      return res.json({ message: 'Hospital profile updated (sandbox mode)' });
    }
  } catch (error) {
    console.error('Update Hospital Profile Error:', error);
    return res.status(500).json({ message: 'Failed to update hospital profile' });
  }
};

// 6. Hospital Admin Dashboard Metrics (Strictly Tenant-Scoped)
export const getHospitalDashboardStats = async (req, res) => {
  try {
    const hospitalId = req.hospitalId;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(hospitalId)) {
      const today = new Date().toISOString().split('T')[0];

      const [
        totalDoctors,
        totalStaff,
        totalAppointments,
        todayAppointments,
        availableBeds,
        occupiedBeds,
        lowStockMedicines,
        pendingLabReports,
        emergencyCases,
        revenueData,
        departmentsCount
      ] = await Promise.all([
        DoctorProfile.countDocuments({ hospitalId }),
        User.countDocuments({ 
          hospitalId, 
          role: { $in: ['RECEPTIONIST', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'receptionist', 'nurse', 'pharmacist', 'lab_technician'] } 
        }),
        MedicareAppointment.countDocuments({ hospitalId }),
        MedicareAppointment.countDocuments({ hospitalId, date: today }),
        BedRoom.countDocuments({ hospitalId, status: 'Available' }),
        BedRoom.countDocuments({ hospitalId, status: 'Occupied' }),
        Medicine.countDocuments({ 
          hospitalId, 
          $expr: { $lte: ['$stockQuantity', '$lowStockLimit'] } 
        }),
        LabReport.countDocuments({ hospitalId, status: 'Pending' }),
        EmergencyCase.countDocuments({ hospitalId, status: { $ne: 'Discharged' } }),
        MedicareAppointment.aggregate([
          { $match: { hospitalId: new mongoose.Types.ObjectId(hospitalId), paymentStatus: 'Paid' } },
          { $group: { _id: null, total: { $sum: '$fees' } } }
        ]),
        Department.countDocuments({ hospitalId })
      ]);

      const hospitalRevenue = (revenueData && revenueData[0]?.total) || 0;

      return res.json({
        kpis: {
          totalDoctors,
          totalStaff,
          totalAppointments,
          todayAppointments,
          availableBeds,
          occupiedBeds,
          lowStockMedicines,
          pendingLabReports,
          emergencyCases,
          hospitalRevenue,
          departmentsCount
        }
      });
    } else {
      // Sandbox fallback metrics
      return res.json({
        kpis: {
          totalDoctors: 6,
          totalStaff: 4,
          totalAppointments: 18,
          todayAppointments: 4,
          availableBeds: 3,
          occupiedBeds: 1,
          lowStockMedicines: 1,
          pendingLabReports: 2,
          emergencyCases: 1,
          hospitalRevenue: 2850,
          departmentsCount: 5
        }
      });
    }
  } catch (error) {
    console.error('Get Hospital Dashboard Stats Error:', error);
    return res.status(500).json({ message: 'Failed to retrieve hospital dashboard statistics' });
  }
};
