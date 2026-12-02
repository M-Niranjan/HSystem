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
import { sandboxDB } from './apiController.js';
import { saveSandboxStore } from '../utils/sandboxStore.js';

const HOSPITAL_TYPE_MAP = {
  'Multi-Specialty': 'Multispecialty Hospital',
  General: 'General Hospital',
  'Super-Specialty': 'Super Specialty Clinic',
  Clinic: 'Community Health Center',
  'Diagnostic Center': 'Research Institute'
};

const normalizeHospitalType = (rawType) => {
  const allowed = [
    'General Hospital',
    'Multispecialty Hospital',
    'Super Specialty Clinic',
    'Research Institute',
    'Community Health Center'
  ];
  if (allowed.includes(rawType)) return rawType;
  return HOSPITAL_TYPE_MAP[rawType] || 'Multispecialty Hospital';
};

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
    const state = (req.body.state || '').trim() || 'General';
    const country = (req.body.country || 'India').trim() || 'India';
    const postalCode = (req.body.postalCode || '').trim() || '000000';
    const registrationNumber = (req.body.registrationNumber || req.body.licenseNumber || '').trim();
    const hospitalType = normalizeHospitalType(req.body.hospitalType || req.body.type);
    const logo = req.body.logo || '/hospital_default.png';
    const adminFullName = (req.body.adminFullName || req.body.adminName || '').trim();
    const adminEmail = (req.body.adminEmail || '').trim();
    const adminPhone = (req.body.adminPhone || '').trim();
    const password = req.body.password || req.body.adminPassword || '';
    const confirmPassword = req.body.confirmPassword;
    const subscriptionPlan = ['BASIC', 'PROFESSIONAL', 'ENTERPRISE'].includes(req.body.subscriptionPlan)
      ? req.body.subscriptionPlan
      : 'PROFESSIONAL';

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
    const cleanRegNum = registrationNumber.trim();
    const normContactPhone = contactNumber.replace(/\D/g, '');
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    if (mongoose.connection.readyState === 1) {
      // Check for uniqueness across email, license/reg, phone, hospital name+city, and admin credentials
      const [existingHospEmail, existingRegNum, existingAdminUser, allPhoneHospitals] = await Promise.all([
        Hospital.findOne({ email: cleanHospitalEmail }),
        Hospital.findOne({ registrationNumber: new RegExp(`^${escapeRegex(cleanRegNum)}$`, 'i') }),
        User.findOne({ email: cleanAdminEmail }),
        normContactPhone.length >= 6
          ? Hospital.find({ phone: { $exists: true, $ne: '' } }).select('phone hospitalName')
          : Promise.resolve([])
      ]);

      if (existingHospEmail) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration',
          field: 'Hospital Contact Email',
          value: cleanHospitalEmail,
          message: `Hospital contact email "${cleanHospitalEmail}" is already registered to "${existingHospEmail.hospitalName}".`
        });
      }
      if (existingRegNum) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration',
          field: 'Medical License / Registration Number',
          value: cleanRegNum,
          message: `Medical registration number "${cleanRegNum}" is already registered with "${existingRegNum.hospitalName}".`
        });
      }
      const existingPhoneHosp = allPhoneHospitals.find(
        (h) => (h.phone || '').replace(/\D/g, '') === normContactPhone
      );
      if (existingPhoneHosp) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration',
          field: 'Hospital Main Phone',
          value: contactNumber,
          message: `Main phone number "${contactNumber}" is already registered to "${existingPhoneHosp.hospitalName}".`
        });
      }
      if (existingAdminUser) {
        const samePassword = existingAdminUser.matchPassword
          ? await existingAdminUser.matchPassword(password)
          : await bcrypt.compare(password, existingAdminUser.password || '');
        if (samePassword) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Hospital Registration (Admin Account)',
            field: 'Admin Email & Password',
            value: cleanAdminEmail,
            message: `Administrator account "${cleanAdminEmail}" with this exact password already exists. Please use a different admin email or sign in.`
          });
        }
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration (Admin Account)',
          field: 'Administrator Email',
          value: cleanAdminEmail,
          message: `Administrator email "${cleanAdminEmail}" is already registered in the platform.`
        });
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
        subscriptionPlan,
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
          _id: newHospital._id,
          id: newHospital._id,
          name: newHospital.hospitalName,
          hospitalName: newHospital.hospitalName,
          hospitalCode: newHospital.hospitalCode,
          slug: newHospital.slug,
          status: newHospital.status,
          email: newHospital.email,
          contactEmail: newHospital.email,
          phone: newHospital.phone,
          city: newHospital.city,
          state: newHospital.state,
          subscriptionPlan: newHospital.subscriptionPlan
        }
      });
    } else {
      // Sandbox fallback backed by shared in-memory store
      const duplicateEmail = sandboxDB.hospitals.find((h) => h.email?.toLowerCase() === cleanHospitalEmail);
      const duplicateReg = sandboxDB.hospitals.find(
        (h) => h.registrationNumber?.toLowerCase() === cleanRegNum.toLowerCase()
      );
      const duplicatePhone = normContactPhone.length >= 6 && sandboxDB.hospitals.find(
        (h) => (h.phone || '').replace(/\D/g, '') === normContactPhone
      );
      const duplicateAdmin = sandboxDB.users.find((u) => u.email?.toLowerCase() === cleanAdminEmail);

      if (duplicateEmail) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration',
          field: 'Hospital Contact Email',
          value: cleanHospitalEmail,
          message: `Hospital contact email "${cleanHospitalEmail}" is already registered to "${duplicateEmail.hospitalName}".`
        });
      }
      if (duplicateReg) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration',
          field: 'Medical License / Registration Number',
          value: cleanRegNum,
          message: `Medical registration number "${cleanRegNum}" is already registered with "${duplicateReg.hospitalName}".`
        });
      }
      if (duplicatePhone) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration',
          field: 'Hospital Main Phone',
          value: contactNumber,
          message: `Main phone number "${contactNumber}" is already registered to "${duplicatePhone.hospitalName}".`
        });
      }
      if (duplicateAdmin) {
        const samePassword = duplicateAdmin.password
          ? await bcrypt.compare(password, duplicateAdmin.password)
          : false;
        if (samePassword) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Hospital Registration (Admin Account)',
            field: 'Admin Email & Password',
            value: cleanAdminEmail,
            message: `Administrator account "${cleanAdminEmail}" with this exact password already exists.`
          });
        }
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Hospital Registration (Admin Account)',
          field: 'Administrator Email',
          value: cleanAdminEmail,
          message: `Administrator email "${cleanAdminEmail}" is already registered in the system.`
        });
      }

      const slug = generateSlug(hospitalName, city);
      const hCode = generateHospitalCode(hospitalName);
      const hospId = `hosp_${Date.now()}`;
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const sandboxHospital = {
        _id: hospId,
        id: hospId,
        name: hospitalName.trim(),
        hospitalName: hospitalName.trim(),
        hospitalCode: hCode,
        slug,
        email: cleanHospitalEmail,
        contactEmail: cleanHospitalEmail,
        phone: contactNumber.trim(),
        address: hospitalAddress.trim(),
        city: city.trim(),
        state,
        country,
        postalCode,
        registrationNumber: registrationNumber.trim(),
        hospitalType,
        logo,
        adminInfo: {
          fullName: adminFullName.trim(),
          email: cleanAdminEmail,
          phone: adminPhone ? adminPhone.trim() : ''
        },
        status: 'PENDING',
        statusReason: 'Awaiting Super Admin approval',
        subscriptionPlan,
        subscriptionStatus: 'TRIAL',
        createdAt: new Date().toISOString()
      };

      sandboxDB.hospitals.unshift(sandboxHospital);
      sandboxDB.users.push({
        id: `usr_${Date.now()}`,
        email: cleanAdminEmail,
        password: passwordHash,
        role: 'HOSPITAL_ADMIN',
        fullName: adminFullName.trim(),
        phoneNumber: adminPhone ? adminPhone.trim() : '',
        hospitalId: hospId,
        status: 'pending'
      });
      saveSandboxStore(sandboxDB);

      logPlatformActivity('New Hospital Application (Sandbox)', `${hospitalName} (${hCode})`, 'Public Intake');
      return res.status(201).json({
        success: true,
        message: `Hospital '${hospitalName}' registration submitted successfully. Approval pending.`,
        hospital: sandboxHospital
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
      const [hospitals, pendingCount] = await Promise.all([
        Hospital.find(query)
          .select('hospitalName hospitalCode slug email phone address city state country postalCode hospitalType logo subscriptionPlan settings')
          .sort({ hospitalName: 1 }),
        Hospital.countDocuments({ status: 'PENDING' })
      ]);

      const formatted = hospitals.map(h => {
        const obj = h.toObject ? h.toObject({ virtuals: true }) : h;
        return {
          ...obj,
          name: obj.hospitalName || obj.name,
          hospitalName: obj.hospitalName || obj.name,
          contactEmail: obj.email || obj.contactEmail
        };
      });

      return res.json({ hospitals: formatted, pendingCount, success: true });
    } else {
      // Sandbox fallback reads active hospitals from shared sandbox store
      const activeList = sandboxDB.hospitals.filter((h) => {
        if (h.status !== 'ACTIVE') return false;
        if (search) {
          const s = search.toLowerCase();
          const match =
            (h.hospitalName || '').toLowerCase().includes(s) ||
            (h.city || '').toLowerCase().includes(s) ||
            (h.state || '').toLowerCase().includes(s);
          if (!match) return false;
        }
        if (city && !(h.city || '').toLowerCase().includes(city.toLowerCase())) return false;
        if (hospitalType && h.hospitalType !== hospitalType) return false;
        return true;
      });
      const pendingCount = sandboxDB.hospitals.filter((h) => h.status === 'PENDING').length;

      return res.json({
        hospitals: activeList.map((h) => ({
          ...h,
          name: h.hospitalName || h.name,
          hospitalName: h.hospitalName || h.name,
          contactEmail: h.email || h.contactEmail
        })),
        pendingCount,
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
      const targetSlug = (slug || '').toLowerCase();
      const matched = sandboxDB.hospitals.find(
        (h) => h.slug?.toLowerCase() === targetSlug && h.status === 'ACTIVE'
      );
      if (!matched) {
        return res.status(404).json({ message: 'Active hospital not found with this identifier' });
      }
      return res.json({ hospital: matched });
    }
  } catch (error) {
    console.error('Get Hospital By Slug Error:', error);
    return res.status(500).json({ message: 'Failed to retrieve hospital details' });
  }
};

// 4. Get Hospital Profile (for Authenticated Hospital Admin)
export const getHospitalProfile = async (req, res) => {
  try {
    let hospitalId = req.hospitalId;

    if (mongoose.connection.readyState === 1) {
      let hospital = null;
      if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
        hospital = await Hospital.findById(hospitalId);
      } else if (req.isPlatformSuperAdmin) {
        hospital = await Hospital.findOne({ status: 'ACTIVE' }).sort({ createdAt: 1 });
      }
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital profile not found' });
      }
      const obj = hospital.toObject ? hospital.toObject({ virtuals: true }) : hospital;
      return res.json({
        hospital: {
          ...obj,
          name: obj.hospitalName || obj.name,
          contactEmail: obj.email
        }
      });
    } else {
      const targetId = hospitalId || 'hosp_default_1';
      const sandboxHosp =
        sandboxDB.hospitals.find((h) => h._id === targetId || h.id === targetId || h.hospitalCode === targetId) ||
        (req.isPlatformSuperAdmin ? sandboxDB.hospitals.find((h) => h.status === 'ACTIVE') || sandboxDB.hospitals[0] : null);
      if (!sandboxHosp) {
        return res.status(404).json({ message: 'Hospital profile not found' });
      }
      return res.json({
        hospital: {
          ...sandboxHosp,
          name: sandboxHosp.hospitalName || sandboxHosp.name,
          contactEmail: sandboxHosp.email || sandboxHosp.contactEmail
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
    let hospitalId = req.hospitalId;
    const { hospitalName, email, contactEmail, phone, address, city, state, postalCode, logo, settings } = req.body;
    const requestedEmail = (email ?? contactEmail ?? '').toString().trim().toLowerCase();
    const requestedPhone = (phone ?? '').toString().trim();

    if (requestedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid hospital contact email address.' });
    }

    if (requestedPhone && requestedPhone.replace(/\D/g, '').length < 6) {
      return res.status(400).json({ message: 'Please enter a valid hospital main phone number.' });
    }

    if (mongoose.connection.readyState === 1) {
      let hospital = null;
      if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
        hospital = await Hospital.findById(hospitalId);
      } else if (req.isPlatformSuperAdmin) {
        hospital = await Hospital.findOne({ status: 'ACTIVE' }).sort({ createdAt: 1 });
      }
      if (!hospital) {
        return res.status(404).json({ message: 'Hospital not found' });
      }

      if (requestedEmail && requestedEmail !== hospital.email) {
        const duplicateEmail = await Hospital.findOne({
          email: requestedEmail,
          _id: { $ne: hospital._id }
        });
        if (duplicateEmail) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Hospital Contact Settings',
            field: 'Main Contact Email',
            value: requestedEmail,
            message: `Email "${requestedEmail}" is already assigned to another hospital branch (${duplicateEmail.hospitalName}).`
          });
        }
        hospital.email = requestedEmail;
      }

      const normReqPhone = requestedPhone.replace(/\D/g, '');
      if (normReqPhone.length >= 6) {
        const otherHospitals = await Hospital.find({ _id: { $ne: hospital._id } }).select('phone hospitalName');
        const duplicatePhone = otherHospitals.find(
          (h) => (h.phone || '').replace(/\D/g, '') === normReqPhone
        );
        if (duplicatePhone) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Hospital Contact Settings',
            field: 'Main Phone Number',
            value: requestedPhone,
            message: `Phone number "${requestedPhone}" is already registered to "${duplicatePhone.hospitalName}".`
          });
        }
      }

      if (hospitalName && hospitalName.trim()) hospital.hospitalName = hospitalName.trim();
      if (requestedPhone) hospital.phone = requestedPhone;
      if (address !== undefined && address.toString().trim()) hospital.address = address.toString().trim();
      if (city !== undefined && city.toString().trim()) hospital.city = city.toString().trim();
      if (state !== undefined && state.toString().trim()) hospital.state = state.toString().trim();
      if (postalCode !== undefined && postalCode.toString().trim()) hospital.postalCode = postalCode.toString().trim();
      if (logo) hospital.logo = logo.trim();
      if (settings) {
        hospital.settings = { ...hospital.settings, ...settings };
      }

      await hospital.save();
      const obj = hospital.toObject ? hospital.toObject({ virtuals: true }) : hospital;

      return res.json({
        success: true,
        message: 'Hospital contact details and profile updated successfully',
        hospital: {
          ...obj,
          name: obj.hospitalName || obj.name,
          contactEmail: obj.email
        }
      });
    } else {
      const targetId = hospitalId || 'hosp_default_1';
      if (requestedEmail) {
        const dupEmailHosp = sandboxDB.hospitals.find(
          (h) => h._id !== targetId && (h.email || '').toLowerCase() === requestedEmail
        );
        if (dupEmailHosp) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Hospital Contact Settings',
            field: 'Main Contact Email',
            value: requestedEmail,
            message: `Email "${requestedEmail}" is already used by "${dupEmailHosp.hospitalName}".`
          });
        }
      }
      const normReqPhone = requestedPhone.replace(/\D/g, '');
      if (normReqPhone.length >= 6) {
        const dupPhoneHosp = sandboxDB.hospitals.find(
          (h) => h._id !== targetId && (h.phone || '').replace(/\D/g, '') === normReqPhone
        );
        if (dupPhoneHosp) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Hospital Contact Settings',
            field: 'Main Phone Number',
            value: requestedPhone,
            message: `Phone number "${requestedPhone}" is already used by "${dupPhoneHosp.hospitalName}".`
          });
        }
      }

      const idx = sandboxDB.hospitals.findIndex((h) => h._id === targetId || h.id === targetId);
      const existingSandbox = idx >= 0 ? sandboxDB.hospitals[idx] : {};
      const updatedSandbox = {
        ...existingSandbox,
        _id: targetId,
        ...(hospitalName ? { name: hospitalName.trim(), hospitalName: hospitalName.trim() } : {}),
        ...(requestedEmail ? { email: requestedEmail, contactEmail: requestedEmail } : {}),
        ...(requestedPhone ? { phone: requestedPhone } : {}),
        ...(address ? { address: address.toString().trim() } : {}),
        ...(city ? { city: city.toString().trim() } : {}),
        ...(state ? { state: state.toString().trim() } : {}),
        ...(postalCode ? { postalCode: postalCode.toString().trim() } : {})
      };
      if (idx >= 0) {
        sandboxDB.hospitals[idx] = updatedSandbox;
        saveSandboxStore(sandboxDB);
      }

      return res.json({
        success: true,
        message: 'Hospital contact details updated (sandbox mode)',
        hospital: updatedSandbox
      });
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
      const targetHosp = hospitalId || 'hosp_default_1';
      const today = new Date().toISOString().split('T')[0];
      const staffRoles = ['receptionist', 'nurse', 'pharmacist', 'lab_technician'];
      const totalDoctors = sandboxDB.users.filter((u) => u.hospitalId === targetHosp && u.role?.toLowerCase() === 'doctor').length;
      const totalStaff = sandboxDB.users.filter((u) => u.hospitalId === targetHosp && staffRoles.includes(u.role?.toLowerCase())).length;
      const apps = sandboxDB.appointments.filter((a) => a.hospitalId === targetHosp);
      const todayAppointments = apps.filter((a) => a.date === today).length;
      const availableBeds = sandboxDB.bedRooms.filter((b) => b.hospitalId === targetHosp && b.status === 'Available').length;
      const occupiedBeds = sandboxDB.bedRooms.filter((b) => b.hospitalId === targetHosp && b.status === 'Occupied').length;
      const lowStockMedicines = sandboxDB.medicines.filter((m) => m.hospitalId === targetHosp && m.stockQuantity <= (m.lowStockLimit || 10)).length;
      const pendingLabReports = sandboxDB.labReports.filter((l) => l.hospitalId === targetHosp && l.status === 'Pending').length;
      const emergencyCases = sandboxDB.emergencyCases.filter((e) => e.hospitalId === targetHosp && e.status !== 'Discharged').length;
      const hospitalRevenue = apps.filter((a) => a.status === 'Completed' || a.paymentStatus === 'Paid').reduce((sum, a) => sum + (Number(a.fees) || 0), 0);
      const departmentsCount = sandboxDB.departments.filter((d) => d.hospitalId === targetHosp).length;

      return res.json({
        kpis: {
          totalDoctors,
          totalStaff,
          totalAppointments: apps.length,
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
    }
  } catch (error) {
    console.error('Get Hospital Dashboard Stats Error:', error);
    return res.status(500).json({ message: 'Failed to retrieve hospital dashboard statistics' });
  }
};
