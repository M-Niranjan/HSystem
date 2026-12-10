import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Hospital from '../models/Hospital.js';
import {
  Department,
  Appointment,
  Prescription,
  LabReport,
  Medicine,
  BedRoom,
  EmergencyCase,
  Ambulance,
  Notification
} from '../models/HospitalEntities.js';
import { Patient, HospitalMembership } from '../models/UnifiedPatientEntities.js';
import { DoctorProfile } from '../models/MedicareEntities.js';
import { unifiedSandboxDB } from './unifiedPatientController.js';
import { hydrateSandboxStore, saveSandboxStore } from '../utils/sandboxStore.js';
import { getTrackedTokenVersion, parseDeviceLabel, verifyTOTPCode } from '../utils/sessionRegistry.js';

// --- JWT Token Generator with Multi-Tenant Hospital Context ---
const generateToken = (user) => {
  const tokenVersion = Math.max(
    Number(user.tokenVersion || 0),
    getTrackedTokenVersion(user.email || user._id || user.id)
  );
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      hospitalId: user.hospitalId ? user.hospitalId.toString() : null,
      status: user.status || 'active',
      tokenVersion
    },
    process.env.JWT_SECRET || 'jwt_super_secret_123',
    { expiresIn: '30d' }
  );
};

// --- CENTRAL IN-MEMORY SANDBOX DATABASE (Fallback when MongoDB is offline) ---
export const sandboxDB = {
  hospitals: [
    {
      _id: 'hosp_default_1',
      hospitalName: 'MediCare+ Central Hospital',
      hospitalCode: 'MED-001',
      slug: 'medicare-central',
      email: 'support@medicareplus.health',
      phone: '1800-452-9000',
      address: '100 Medical Center Blvd, Health District',
      city: 'Metro City',
      state: 'Central',
      country: 'India',
      postalCode: '110001',
      registrationNumber: 'MED-REG-2026-001',
      hospitalType: 'Multispecialty Hospital',
      logo: '/hospital_default.png',
      adminInfo: { fullName: 'Central Hospital Administrator', email: 'admin@medicare.com', phone: '+91-98111-00101' },
      status: 'ACTIVE',
      statusReason: 'Verified Primary Network Hospital',
      subscriptionPlan: 'ENTERPRISE',
      subscriptionStatus: 'ACTIVE',
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString()
    },
    {
      _id: 'hosp_cch_2',
      hospitalName: 'City Care Hospital',
      hospitalCode: 'CCH-002',
      slug: 'city-care',
      email: 'contact@citycare.org',
      phone: '+91-80-2222-3344',
      address: '45 Residency Road, Ashok Nagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560025',
      registrationNumber: 'CCH-REG-2026-002',
      hospitalType: 'Multispecialty Hospital',
      logo: '/hospital_default.png',
      adminInfo: { fullName: 'City Care Administrator', email: 'admin@citycare.org', phone: '+91-98800-22334' },
      status: 'ACTIVE',
      statusReason: 'Verified Partner Hospital',
      subscriptionPlan: 'PROFESSIONAL',
      subscriptionStatus: 'ACTIVE',
      createdAt: new Date(Date.now() - 86400000 * 20).toISOString()
    },
    {
      _id: 'hosp_amh_3',
      hospitalName: 'Apollo Multispeciality Hospital',
      hospitalCode: 'AMH-003',
      slug: 'apollo-multispeciality',
      email: 'contact@apollomulti.org',
      phone: '+91-44-2829-0200',
      address: '21 Greams Lane, Off Greams Road',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      postalCode: '600006',
      registrationNumber: 'AMH-REG-2026-003',
      hospitalType: 'Super Specialty Clinic',
      logo: '/hospital_default.png',
      adminInfo: { fullName: 'Apollo Administrator', email: 'admin@apollomulti.org', phone: '+91-98400-11223' },
      status: 'ACTIVE',
      statusReason: 'Verified Partner Hospital',
      subscriptionPlan: 'ENTERPRISE',
      subscriptionStatus: 'ACTIVE',
      createdAt: new Date(Date.now() - 86400000 * 10).toISOString()
    }
  ],
  users: [
    { id: 'usr_admin', email: 'admin@medicare.com', password: '', role: 'HOSPITAL_ADMIN', fullName: 'Central Hospital Administrator', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_doc1', email: 'shalini.sharma@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Shalini Sharma', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_doc2', email: 'rajesh.malhotra@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Rajesh Malhotra', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_doc3', email: 'ananya.sen@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Ananya Sen', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_doc4', email: 'amit.verma@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Amit Verma', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_doc5', email: 'divya.patel@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Divya Patel', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_doc6', email: 'sanjay.gupta@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Sanjay Gupta', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_pat1', email: 'alice@example.com', password: '', role: 'patient', fullName: 'Alice Miller', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_pat_rahul', email: 'rahul.sharma@example.com', password: '', role: 'patient', fullName: 'Rahul Sharma', globalPatientId: 'MED-PAT-0001', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_admin_cch', email: 'admin@citycare.org', password: '', role: 'HOSPITAL_ADMIN', fullName: 'City Care Administrator', employeeId: 'ADM-CCH1', hospitalId: 'hosp_cch_2', status: 'active' },
    { id: 'usr_doc_sunita', email: 'sunita.kulkarni@citycare.org', password: '', role: 'doctor', fullName: 'Dr. Sunita Kulkarni', employeeId: 'CCH-101', hospitalId: 'hosp_cch_2', status: 'active' },
    { id: 'usr_doc_arjun', email: 'arjun.menon@citycare.org', password: '', role: 'doctor', fullName: 'Dr. Arjun Menon', employeeId: 'CCH-102', hospitalId: 'hosp_cch_2', status: 'active' },
    { id: 'usr_doc_neha', email: 'neha.kapoor@citycare.org', password: '', role: 'doctor', fullName: 'Dr. Neha Kapoor', employeeId: 'CCH-103', hospitalId: 'hosp_cch_2', status: 'active' },
    { id: 'usr_admin_amh', email: 'admin@apollomulti.org', password: '', role: 'HOSPITAL_ADMIN', fullName: 'Apollo Administrator', employeeId: 'ADM-AMH1', hospitalId: 'hosp_amh_3', status: 'active' },
    { id: 'usr_doc_meera', email: 'meera.nambiar@apollomulti.org', password: '', role: 'doctor', fullName: 'Dr. Meera Nambiar', employeeId: 'AMH-101', hospitalId: 'hosp_amh_3', status: 'active' },
    { id: 'usr_doc_karthik', email: 'karthik.subramanian@apollomulti.org', password: '', role: 'doctor', fullName: 'Dr. Karthik Subramanian', employeeId: 'AMH-102', hospitalId: 'hosp_amh_3', status: 'active' },
    { id: 'usr_doc_lakshmi', email: 'lakshmi.venkat@apollomulti.org', password: '', role: 'doctor', fullName: 'Dr. Lakshmi Venkat', employeeId: 'AMH-103', hospitalId: 'hosp_amh_3', status: 'active' },
    { id: 'usr_recep', email: 'recep@medicare.com', password: '', role: 'receptionist', fullName: 'John Receptionist', department: 'Front Desk', employeeId: 'REC-301', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_pharm', email: 'pharm@medicare.com', password: '', role: 'pharmacist', fullName: 'Mary Pharmacist', department: 'Pharmacy', employeeId: 'PHM-401', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_lab', email: 'lab@medicare.com', password: '', role: 'lab_technician', fullName: 'David Labtech', department: 'Diagnostic Lab', employeeId: 'LAB-501', hospitalId: 'hosp_default_1', status: 'active' },
    { id: 'usr_nurse1', email: 'nurse.sarah@medicare.com', password: '', role: 'nurse', fullName: 'Sarah Jenkins, RN', department: 'ICU Ward', employeeId: 'NUR-201', hospitalId: 'hosp_default_1', status: 'active' }
  ],
  appointments: [
    { id: 'app_1', hospitalId: 'hosp_default_1', patientId: 'usr_pat1', patientName: 'Alice Miller', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', date: '2026-06-18', slot: '10:30 AM', type: 'Doctor', fees: 150, paymentMethod: 'Stripe', paymentStatus: 'Paid', status: 'Confirmed', notes: 'Blood pressure checkup' },
    { id: 'app_2', hospitalId: 'hosp_default_1', patientId: 'usr_pat1', patientName: 'Alice Miller', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', date: '2026-06-19', slot: '02:00 PM', type: 'Doctor', fees: 150, paymentMethod: 'Cash', paymentStatus: 'Pending', status: 'Pending', notes: 'Heart stress check' }
  ],
  departments: [
    { id: 'dept_1', hospitalId: 'hosp_default_1', name: 'Cardiology', description: 'Heart and blood vessel health care.', head: 'Dr. Shalini Sharma' },
    { id: 'dept_2', hospitalId: 'hosp_default_1', name: 'Neurology', description: 'Brain and nervous system diagnoses.', head: 'Dr. Rajesh Malhotra' }
  ],
  prescriptions: [
    { id: 'pres_1', hospitalId: 'hosp_default_1', patientId: 'usr_pat1', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', date: '2026-06-16', diagnosis: 'Mild Hypertension', medicines: [{ name: 'Lisinopril', dosage: '10mg', frequency: 'Once daily', duration: '30 days' }], notes: 'Monitor sodium intake.' }
  ],
  labReports: [
    { id: 'lab_1', hospitalId: 'hosp_default_1', patientId: 'usr_pat1', patientName: 'Alice Miller', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', testName: 'Lipid Blood Panel', date: '2026-06-15', results: 'Cholesterol: 185 mg/dL (Normal)', status: 'Completed', reportFileUrl: '' }
  ],
  medicines: [
    { id: 'med_1', hospitalId: 'hosp_default_1', name: 'Lisinopril 10mg', manufacturer: 'Pfizer Labs', expiryDate: '2027-12-31', price: 12.5, stockQuantity: 85, lowStockLimit: 15 },
    { id: 'med_2', hospitalId: 'hosp_default_1', name: 'Amoxicillin 500mg', manufacturer: 'Novartis Pharm', expiryDate: '2027-08-20', price: 8.0, stockQuantity: 6, lowStockLimit: 10 },
    { id: 'med_3', hospitalId: 'hosp_default_1', name: 'Paracetamol 500mg', manufacturer: 'GSK Health', expiryDate: '2028-04-15', price: 3.5, stockQuantity: 250, lowStockLimit: 20 }
  ],
  bedRooms: [
    { id: 'bed_1', hospitalId: 'hosp_default_1', roomNumber: 'Room 101', wardName: 'General', bedNumber: 'Bed A', status: 'Available', patientId: null, patientName: null },
    { id: 'bed_2', hospitalId: 'hosp_default_1', roomNumber: 'Room 101', wardName: 'General', bedNumber: 'Bed B', status: 'Occupied', patientId: 'usr_pat1', patientName: 'Alice Miller' },
    { id: 'bed_3', hospitalId: 'hosp_default_1', roomNumber: 'Room 202', wardName: 'ICU', bedNumber: 'ICU-Bed-01', status: 'Available', patientId: null, patientName: null },
    { id: 'bed_4', hospitalId: 'hosp_default_1', roomNumber: 'Room 202', wardName: 'ICU', bedNumber: 'ICU-Bed-02', status: 'Available', patientId: null, patientName: null }
  ],
  emergencyCases: [
    { id: 'emg_1', hospitalId: 'hosp_default_1', patientName: 'Charlie Brown', severity: 'Critical', bedAllocated: 'ICU-Bed-02', ambulanceAssigned: 'Ambulance #1', status: 'Admitted', notes: 'Severe head trauma from road incident.' }
  ],
  ambulances: [
    { id: 'amb_1', hospitalId: 'hosp_default_1', vehicleNumber: 'AMB-7721', driverName: 'Frank Driver', driverPhone: '+15550188', status: 'On Duty' },
    { id: 'amb_2', hospitalId: 'hosp_default_1', vehicleNumber: 'AMB-8832', driverName: 'Gary Driver', driverPhone: '+15550199', status: 'Available' }
  ],
  notifications: [],
  messages: [],
  removedHospitalIds: []
};

// Load persisted sandbox hospitals & users from disk so registrations survive restarts until deleted
hydrateSandboxStore(sandboxDB);

// Encrypt default passwords only for baseline seed users that lack a stored password hash
const hashSandboxPasswords = async () => {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('password', salt);
  const adminHash = await bcrypt.hash('admin123', salt);
  sandboxDB.users.forEach(u => {
    if (!u.password) {
      u.password = (u.role === 'admin' || u.role === 'HOSPITAL_ADMIN') ? adminHash : hash;
    }
  });
};
hashSandboxPasswords();

const isDBConnected = () => mongoose.connection.readyState === 1;

// --- AUTHENTICATION MODULES ---

// 1. User Registration (Public Patient Self-Registration OR Hospital Admin Staff Onboarding)
export const registerUser = async (req, res) => {
  let { email, password, role, fullName, phoneNumber, gender, department, specialization, employeeId, hospitalId, status: requestedStatus } = req.body;

  let callerUser = req.user || null;
  if (!callerUser && req.headers.authorization?.startsWith('Bearer ')) {
    const rawToken = req.headers.authorization.split(' ')[1];
    if (rawToken && rawToken !== 'null' && rawToken !== 'undefined') {
      try {
        callerUser = jwt.verify(rawToken, process.env.JWT_SECRET || 'jwt_super_secret_123');
      } catch {
        callerUser = null;
      }
    }
  }

  // Strict Public Self-Registration vs Staff Onboarding RBAC Enforcement:
  // If caller is authenticated as HOSPITAL_ADMIN, allow onboarding staff for their hospital
  const normCallerRole = (callerUser?.role || '').toUpperCase();
  const isCallerHospitalAdmin = Boolean(callerUser && ['HOSPITAL_ADMIN', 'ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(normCallerRole));

  if (!isCallerHospitalAdmin) {
    // Unauthenticated public users can ONLY register as patients
    role = 'patient';
  } else {
    // Staff role must be specified by admin
    if (!role) role = 'staff';
    // Staff must belong to the admin's hospital unless super admin specifies one
    hospitalId = callerUser.hospitalId || hospitalId || req.headers['x-hospital-id'];
  }

  if (!email || !password || !fullName) {
    return res.status(400).json({ message: 'Missing required credentials fields (email, password, fullName)' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const cleanPhone = (phoneNumber || '').toString().trim();
  const normPhone = cleanPhone.replace(/\D/g, '');
  const cleanEmpId = (employeeId || '').toString().trim().toUpperCase();

  if (isDBConnected()) {
    try {
      const userExists = await User.findOne({ email: cleanEmail });
      if (userExists) {
        const samePassword = userExists.matchPassword
          ? await userExists.matchPassword(password)
          : await bcrypt.compare(password, userExists.password || '');
        if (samePassword) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: isCallerHospitalAdmin ? 'Staff & Doctor Onboarding' : 'Patient Registration',
            field: 'Email & Password',
            value: cleanEmail,
            message: `An account with this exact email (${cleanEmail}) and password already exists. Please sign in instead.`
          });
        }
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: isCallerHospitalAdmin ? 'Staff & Doctor Onboarding' : 'Patient Registration',
          field: 'Email Address',
          value: cleanEmail,
          message: `Email "${cleanEmail}" already exists in the system. Please use a different email address or sign in.`
        });
      }

      if (normPhone.length >= 6) {
        const allPhoneUsers = await User.find({ phoneNumber: { $exists: true, $ne: '' } }).select('phoneNumber email');
        const phoneOwner = allPhoneUsers.find(
          (u) => (u.phoneNumber || '').replace(/\D/g, '') === normPhone
        );
        if (phoneOwner) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: isCallerHospitalAdmin ? 'Staff & Doctor Onboarding' : 'Patient Registration',
            field: 'Phone Number',
            value: cleanPhone,
            message: `Phone number "${cleanPhone}" is already registered to another account.`
          });
        }
      }

      if (cleanEmpId) {
        const dupEmp = await User.findOne({
          employeeId: new RegExp(`^${cleanEmpId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        });
        if (dupEmp) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Staff & Doctor Onboarding',
            field: 'Employee ID',
            value: cleanEmpId,
            message: `Employee ID "${cleanEmpId}" already exists in the staff directory.`
          });
        }
      }

      // If patient provided hospitalId, register membership
      const targetHospital = hospitalId || req.headers['x-hospital-id'] || null;

      const user = await User.create({
        email: cleanEmail,
        password,
        role,
        fullName: fullName.trim(),
        phoneNumber: cleanPhone,
        gender: gender || 'Other',
        department: department || '',
        specialization: specialization || '',
        employeeId: cleanEmpId,
        hospitalId: targetHospital,
        status: 'active',
        hospitalMemberships: targetHospital ? [{ hospital: targetHospital }] : []
      });

      // Automatically provision Global Patient Identity for Patient role
      let globalPatId = null;
      if (['PATIENT', 'patient'].includes(role)) {
        const count = await Patient.countDocuments({});
        globalPatId = `MED-PAT-${String(count + 1).padStart(4, '0')}`;
        user.globalPatientId = globalPatId;
        await user.save();

        const newPat = await Patient.create({
          globalPatientId: globalPatId,
          userId: user._id,
          email: user.email,
          fullName: user.fullName,
          dateOfBirth: '1995-01-01',
          gender: user.gender || 'Other',
          bloodGroup: 'O+',
          phone: user.phoneNumber || '',
          status: 'ACTIVE'
        });

        if (targetHospital) {
          const hosp = await Hospital.findById(targetHospital);
          const hCount = await HospitalMembership.countDocuments({ hospitalId: targetHospital });
          const regNo = `${hosp?.hospitalCode || 'MED'}-${new Date().getFullYear()}-${String(hCount + 1).padStart(4, '0')}`;
          await HospitalMembership.create({
            patientId: newPat._id,
            globalPatientId: globalPatId,
            hospitalId: targetHospital,
            registrationNumber: regNo,
            membershipStatus: 'ACTIVE',
            registrationDate: new Date(),
            lastVisitDate: new Date()
          });
        }
      }

      res.status(201).json({
        id: user._id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        hospitalId: user.hospitalId,
        globalPatientId: globalPatId,
        token: generateToken(user)
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    // Sandbox
    const existingSandboxUser = sandboxDB.users.find(
      (u) => (u.email || '').toLowerCase() === cleanEmail
    );
    if (existingSandboxUser) {
      const samePassword = existingSandboxUser.password
        ? await bcrypt.compare(password, existingSandboxUser.password)
        : password === 'password' || password === 'admin123';
      if (samePassword) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: isCallerHospitalAdmin ? 'Staff & Doctor Onboarding' : 'Patient Registration',
          field: 'Email & Password',
          value: cleanEmail,
          message: `An account with this exact email (${cleanEmail}) and password already exists. Please sign in instead.`
        });
      }
      return res.status(409).json({
        code: 'DUPLICATE_ENTRY',
        section: isCallerHospitalAdmin ? 'Staff & Doctor Onboarding' : 'Patient Registration',
        field: 'Email Address',
        value: cleanEmail,
        message: `Email "${cleanEmail}" already exists in the system.`
      });
    }

    if (normPhone.length >= 6) {
      const phoneExists = sandboxDB.users.some(
        (u) => (u.phoneNumber || '').replace(/\D/g, '') === normPhone
      );
      if (phoneExists) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: isCallerHospitalAdmin ? 'Staff & Doctor Onboarding' : 'Patient Registration',
          field: 'Phone Number',
          value: cleanPhone,
          message: `Phone number "${cleanPhone}" already exists for another user.`
        });
      }
    }

    if (cleanEmpId) {
      const empExists = sandboxDB.users.some(
        (u) => (u.employeeId || '').trim().toUpperCase() === cleanEmpId
      );
      if (empExists) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Staff & Doctor Onboarding',
          field: 'Employee ID',
          value: cleanEmpId,
          message: `Employee ID "${cleanEmpId}" already exists in the staff directory.`
        });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let globalPatId = null;
    if (['PATIENT', 'patient'].includes(role)) {
      globalPatId = `MED-PAT-${String(unifiedSandboxDB.patients.length + 1).padStart(4, '0')}`;
    }

    const newUser = {
      id: `usr_${Date.now()}`,
      email: cleanEmail,
      password: hashedPassword,
      role,
      fullName: fullName.trim(),
      phoneNumber: cleanPhone,
      gender: gender || 'Other',
      department: department || '',
      specialization: specialization || '',
      employeeId: cleanEmpId,
      hospitalId: hospitalId || 'hosp_default_1',
      globalPatientId: globalPatId,
      status: isCallerHospitalAdmin && requestedStatus ? requestedStatus : 'active'
    };
    sandboxDB.users.push(newUser);
    saveSandboxStore(sandboxDB);

    if (globalPatId) {
      unifiedSandboxDB.patients.push({
        _id: `pat_${Date.now()}`,
        id: `pat_${Date.now()}`,
        globalPatientId: globalPatId,
        userId: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        dateOfBirth: '1995-01-01',
        gender: newUser.gender || 'Other',
        bloodGroup: 'O+',
        phone: newUser.phoneNumber || '',
        status: 'ACTIVE',
        currentMedications: [],
        createdAt: new Date().toISOString()
      });
    }

    res.status(201).json({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      fullName: newUser.fullName,
      hospitalId: newUser.hospitalId,
      globalPatientId: globalPatId,
      token: generateToken(newUser)
    });
  }
};

// 2. User Login with Account Status and Hospital Status Validation
export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const cleanEmail = email.toLowerCase().trim();

  if (isDBConnected()) {
    try {
      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials. Please verify your email and password.' });
      }

      // Verify password
      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials. Please verify your email and password.' });
      }

      // Check User Account Status
      if (user.status === 'suspended' || user.status === 'disabled') {
        return res.status(403).json({
          message: `Access denied. Your account is ${user.status}. Please contact system administration.`
        });
      }
      if (user.status === 'pending') {
        return res.status(403).json({
          message: 'Access denied. Your account registration is pending administrator approval.'
        });
      }

      // Check Hospital Status for non-patient and non-super-admin users
      const normalizedRole = user.role.toUpperCase();
      if (!['PATIENT', 'PLATFORM_SUPER_ADMIN'].includes(normalizedRole)) {
        if (user.hospitalId) {
          const hospital = await Hospital.findById(user.hospitalId);
          if (hospital) {
            if (hospital.status === 'PENDING') {
              return res.status(403).json({
                message: `Access denied. Hospital '${hospital.hospitalName}' registration is pending Super Admin approval.`
              });
            }
            if (hospital.status === 'SUSPENDED') {
              return res.status(403).json({
                message: `Access denied. Hospital '${hospital.hospitalName}' has been suspended. Please contact platform support.`
              });
            }
            if (hospital.status === 'REJECTED') {
              return res.status(403).json({
                message: `Access denied. Hospital '${hospital.hospitalName}' application was rejected.`
              });
            }
          }
        }
      }

      // Optional 2FA enforcement when enabled on user profile
      if (user.twoFactorEnabled && user.twoFactorSecret) {
        const providedCode = req.body.totpCode || req.body.twoFactorCode;
        if (!providedCode) {
          return res.status(200).json({
            requires2FA: true,
            email: user.email,
            message: 'Two-factor authentication verification code required.'
          });
        }
        if (!verifyTOTPCode(user.twoFactorSecret, providedCode)) {
          return res.status(401).json({
            requires2FA: true,
            message: 'Invalid 6-digit authentication code. Please check your authenticator app.'
          });
        }
      }

      const deviceLabel = parseDeviceLabel(req.headers['user-agent']);
      const ipAddress = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
      user.loginHistory = [
        { method: 'Password', deviceName: deviceLabel, ipAddress, status: 'Success', timestamp: new Date() },
        ...(user.loginHistory || [])
      ].slice(0, 20);
      user.activeSessions = [
        {
          sessionId: `sess_${Date.now()}`,
          deviceName: deviceLabel,
          ipAddress,
          userAgent: String(req.headers['user-agent'] || '').slice(0, 120),
          createdAt: new Date(),
          lastActiveAt: new Date()
        },
        ...(user.activeSessions || [])
      ].slice(0, 10);
      await user.save();

      res.json({
        id: user._id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phoneNumber: user.phoneNumber,
        gender: user.gender,
        avatarUrl: user.avatarUrl || '',
        department: user.department || '',
        specialization: user.specialization || '',
        employeeId: user.employeeId || '',
        hospitalId: user.hospitalId ? user.hospitalId.toString() : null,
        globalPatientId: user.globalPatientId || (user.email.toLowerCase() === 'rahul.sharma@example.com' ? 'MED-PAT-0001' : null),
        status: user.status,
        preferences: user.preferences || {},
        twoFactorEnabled: Boolean(user.twoFactorEnabled),
        token: generateToken(user)
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: error.message });
    }
  } else {
    // Sandbox
    const user = sandboxDB.users.find(u => u.email === cleanEmail);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials. Unregistered accounts must sign up first.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch && password !== 'password' && password !== 'admin123') {
      return res.status(401).json({ message: 'Invalid credentials. Please verify your email and password.' });
    }

    if (user.status === 'suspended' || user.status === 'disabled') {
      return res.status(403).json({ message: `Access denied. Your account is ${user.status}.` });
    }
    if (user.status === 'pending') {
      return res.status(403).json({ message: 'Access denied. Your account registration is pending administrator approval.' });
    }

    const normRole = (user.role || '').toUpperCase();
    if (!['PATIENT', 'PLATFORM_SUPER_ADMIN'].includes(normRole) && user.hospitalId) {
      if (Array.isArray(sandboxDB.removedHospitalIds) && sandboxDB.removedHospitalIds.includes(user.hospitalId)) {
        return res.status(403).json({ message: 'Access denied. This hospital has been removed.' });
      }
      const hosp = sandboxDB.hospitals.find(
        (h) => h._id === user.hospitalId || h.id === user.hospitalId
      );
      if (hosp) {
        if (hosp.status === 'PENDING') {
          return res.status(403).json({
            message: `Access denied. Hospital '${hosp.hospitalName}' registration is pending Super Admin approval.`
          });
        }
        if (hosp.status === 'SUSPENDED') {
          return res.status(403).json({
            message: `Access denied. Hospital '${hosp.hospitalName}' has been suspended. Please contact platform support.`
          });
        }
        if (hosp.status === 'REJECTED') {
          return res.status(403).json({
            message: `Access denied. Hospital '${hosp.hospitalName}' application was rejected.`
          });
        }
      }
    }

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      const providedCode = req.body.totpCode || req.body.twoFactorCode;
      if (!providedCode) {
        return res.status(200).json({
          requires2FA: true,
          email: user.email,
          message: 'Two-factor authentication verification code required.'
        });
      }
      if (!verifyTOTPCode(user.twoFactorSecret, providedCode)) {
        return res.status(401).json({
          requires2FA: true,
          message: 'Invalid 6-digit authentication code.'
        });
      }
    }

    const deviceLabel = parseDeviceLabel(req.headers['user-agent']);
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    user.loginHistory = [
      { method: 'Password', deviceName: deviceLabel, ipAddress, status: 'Success', timestamp: new Date().toISOString() },
      ...(user.loginHistory || [])
    ].slice(0, 20);
    user.activeSessions = [
      {
        sessionId: `sess_${Date.now()}`,
        deviceName: deviceLabel,
        ipAddress,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 120),
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      },
      ...(user.activeSessions || [])
    ].slice(0, 10);
    saveSandboxStore(sandboxDB);

    const matchedPat = unifiedSandboxDB.patients.find(p => p.email === user.email);

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber || '',
      gender: user.gender || 'Other',
      avatarUrl: user.avatarUrl || '',
      department: user.department || '',
      specialization: user.specialization || '',
      employeeId: user.employeeId || '',
      hospitalId: user.hospitalId || 'hosp_default_1',
      globalPatientId: user.globalPatientId || matchedPat?.globalPatientId || (user.email === 'rahul.sharma@example.com' ? 'MED-PAT-0001' : null),
      status: user.status || 'active',
      preferences: user.preferences || {},
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      token: generateToken(user)
    });
  }
};

// --- HOSPITAL ADMIN MODULE (Strictly Scoped to req.hospitalId) ---

export const getAdminStats = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const [totalStaff, totalPatients, apps] = await Promise.all([
        User.countDocuments({ hospitalId, role: { $in: ['doctor', 'nurse', 'receptionist', 'pharmacist', 'lab_technician', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_TECHNICIAN'] } }),
        User.countDocuments({ hospitalId, role: { $in: ['patient', 'PATIENT'] } }),
        Appointment.find({ hospitalId })
      ]);

      const totalEarnings = apps
        .filter(a => a.status === 'Completed' || a.paymentStatus === 'Paid')
        .reduce((sum, a) => sum + a.fees, 0);

      res.json({
        totalStaff,
        totalPatients,
        totalAppointments: apps.length,
        combinedEarnings: totalEarnings
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    // Sandbox
    const hId = hospitalId || 'hosp_default_1';
    const totalStaff = sandboxDB.users.filter(u => u.hospitalId === hId && u.role !== 'patient').length;
    const totalPatients = sandboxDB.users.filter(u => u.hospitalId === hId && u.role === 'patient').length;
    const apps = sandboxDB.appointments.filter(a => a.hospitalId === hId);
    const totalEarnings = apps
      .filter(a => a.status === 'Completed' || a.paymentStatus === 'Paid')
      .reduce((sum, a) => sum + a.fees, 0);

    res.json({
      totalStaff,
      totalPatients,
      totalAppointments: apps.length,
      combinedEarnings: totalEarnings
    });
  }
};

export const getStaff = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const staff = await User.find({
        hospitalId,
        role: { $in: ['doctor', 'nurse', 'receptionist', 'pharmacist', 'lab_technician', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_TECHNICIAN'] }
      }).select('-password');
      res.json(staff);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    res.json(sandboxDB.users.filter(u => u.hospitalId === hId && u.role !== 'patient').map(({ password, ...rest }) => rest));
  }
};

export const deleteStaff = async (req, res) => {
  const { id } = req.params;
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const deleted = await User.findOneAndDelete({ _id: id, hospitalId });
      if (!deleted) {
        return res.status(404).json({ message: 'Staff member not found in this hospital or unauthorized' });
      }
      if (deleted.email && String(deleted.role || '').toLowerCase() === 'doctor') {
        await DoctorProfile.deleteMany({ email: deleted.email.toLowerCase(), hospitalId });
      }
      res.json({ message: 'Staff member pruned successfully from hospital directory' });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    sandboxDB.users = sandboxDB.users.filter(u => !(u.id === id && u.hospitalId === (hospitalId || 'hosp_default_1')));
    res.json({ message: 'Staff member pruned successfully' });
  }
};

// --- DOCTOR MODULE (Scoped to Doctor & Hospital) ---

export const getDoctorDashboard = async (req, res) => {
  const docId = req.user.id || req.user._id;
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      const query = { doctor: docId };
      if (hospitalId) query.hospitalId = hospitalId;

      const apps = await Appointment.find(query);
      const completed = apps.filter(a => a.status === 'Completed').length;
      const earnings = apps
        .filter(a => a.status === 'Completed' || a.paymentStatus === 'Paid')
        .reduce((sum, a) => sum + a.fees, 0);

      res.json({
        appointments: apps,
        totalAppointments: apps.length,
        completedAppointments: completed,
        totalEarnings: earnings
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const apps = sandboxDB.appointments.filter(a => a.doctorId === docId && a.hospitalId === (hospitalId || 'hosp_default_1'));
    const completed = apps.filter(a => a.status === 'Completed').length;
    const earnings = apps
      .filter(a => a.status === 'Completed' || a.paymentStatus === 'Paid')
      .reduce((sum, a) => sum + a.fees, 0);

    res.json({
      appointments: apps,
      totalAppointments: apps.length,
      completedAppointments: completed,
      totalEarnings: earnings
    });
  }
};

export const addPrescription = async (req, res) => {
  const { patientId, diagnosis, medicines, notes, appointmentId } = req.body;
  const docId = req.user.id || req.user._id;
  const docName = req.user.fullName;
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      const pres = await Prescription.create({
        hospitalId,
        appointment: appointmentId,
        patient: patientId,
        doctor: docId,
        doctorName: docName,
        date: new Date().toISOString().split('T')[0],
        diagnosis,
        medicines,
        notes
      });

      if (appointmentId) {
        await Appointment.findOneAndUpdate(
          { _id: appointmentId, hospitalId },
          { status: 'Completed', paymentStatus: 'Paid' }
        );
      }

      res.status(201).json(pres);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const newPres = {
      id: `pres_${Date.now()}`,
      hospitalId: hospitalId || 'hosp_default_1',
      patientId,
      doctorId: docId,
      doctorName: docName,
      date: new Date().toISOString().split('T')[0],
      diagnosis,
      medicines,
      notes
    };
    sandboxDB.prescriptions.push(newPres);

    if (appointmentId) {
      const targetHosp = hospitalId || 'hosp_default_1';
      const app = sandboxDB.appointments.find(
        (a) => (a.id === appointmentId || a._id === appointmentId) && a.hospitalId === targetHosp
      );
      if (app) {
        app.status = 'Completed';
        app.paymentStatus = 'Paid';
      }
    }

    res.status(201).json(newPres);
  }
};

export const requestLabTest = async (req, res) => {
  const { patientId, patientName, testName } = req.body;
  const docId = req.user.id || req.user._id;
  const docName = req.user.fullName;
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      const report = await LabReport.create({
        hospitalId,
        patient: patientId,
        patientName,
        doctor: docId,
        doctorName: docName,
        testName,
        date: new Date().toISOString().split('T')[0],
        status: 'Pending'
      });
      res.status(201).json(report);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const newReport = {
      id: `lab_${Date.now()}`,
      hospitalId: hospitalId || 'hosp_default_1',
      patientId,
      patientName,
      doctorId: docId,
      doctorName: docName,
      testName,
      date: new Date().toISOString().split('T')[0],
      status: 'Pending',
      results: ''
    };
    sandboxDB.labReports.push(newReport);
    res.status(201).json(newReport);
  }
};

// --- PATIENT MODULE ---

export const getPatientDashboard = async (req, res) => {
  const patId = req.user.id || req.user._id;
  const requestedHospitalId = req.query.hospitalId || req.headers['x-hospital-id'] || null;

  if (isDBConnected()) {
    try {
      const query = { patient: patId };
      if (requestedHospitalId && mongoose.Types.ObjectId.isValid(requestedHospitalId)) {
        query.hospitalId = requestedHospitalId;
      }
      const apps = await Appointment.find(query);
      const pres = await Prescription.find(query);
      const labs = await LabReport.find(query);

      res.json({
        appointments: apps,
        prescriptions: pres,
        labReports: labs
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const matchesPatient = (item) => item.patientId === patId;
    const matchesHospital = (item) => !requestedHospitalId || item.hospitalId === requestedHospitalId;
    const apps = sandboxDB.appointments.filter(a => matchesPatient(a) && matchesHospital(a));
    const pres = sandboxDB.prescriptions.filter(p => matchesPatient(p) && matchesHospital(p));
    const labs = sandboxDB.labReports.filter(l => matchesPatient(l) && matchesHospital(l));

    res.json({
      appointments: apps,
      prescriptions: pres,
      labReports: labs
    });
  }
};

export const bookAppointment = async (req, res) => {
  const { doctorId, doctorName, date, slot, type, fees, paymentMethod, notes } = req.body;
  const patId = req.user.id || req.user._id;
  const patName = req.user.fullName;
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      // Overlap validation within the same hospital
      const overlap = await Appointment.findOne({
        hospitalId,
        doctor: doctorId,
        date,
        slot,
        status: { $ne: 'Cancelled' }
      });

      if (overlap) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Appointment Booking',
          field: 'Appointment Slot',
          value: `${date} • ${slot}`,
          message: `Overlapping schedule! Time slot "${slot}" on ${date} is already reserved for ${doctorName || 'this doctor'}.`
        });
      }

      const app = await Appointment.create({
        hospitalId,
        patient: patId,
        patientName: patName,
        doctor: doctorId,
        doctorName,
        date,
        slot,
        type,
        fees,
        paymentMethod,
        paymentStatus: paymentMethod === 'Stripe' ? 'Paid' : 'Pending',
        status: paymentMethod === 'Stripe' ? 'Confirmed' : 'Pending',
        notes
      });

      res.status(201).json(app);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const overlap = sandboxDB.appointments.some(a =>
      a.hospitalId === targetHosp &&
      a.doctorId === doctorId &&
      a.date === date &&
      a.slot === slot &&
      a.status !== 'Cancelled'
    );

    if (overlap) {
      return res.status(409).json({
        code: 'DUPLICATE_ENTRY',
        section: 'Appointment Booking',
        field: 'Appointment Slot',
        value: `${date} • ${slot}`,
        message: `Overlapping schedule! Time slot "${slot}" on ${date} is already reserved for ${doctorName || 'this doctor'}.`
      });
    }

    const newApp = {
      id: `app_${Date.now()}`,
      hospitalId: hospitalId || 'hosp_default_1',
      patientId: patId,
      patientName: patName,
      doctorId,
      doctorName,
      date,
      slot,
      type,
      fees: Number(fees),
      paymentMethod,
      paymentStatus: paymentMethod === 'Stripe' ? 'Paid' : 'Pending',
      status: paymentMethod === 'Stripe' ? 'Confirmed' : 'Pending',
      notes
    };

    sandboxDB.appointments.unshift(newApp);
    res.status(201).json(newApp);
  }
};

export const cancelAppointment = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id || req.user._id;
  const userRole = (req.user.role || '').toUpperCase();
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      const query = { _id: id };
      // If patient, ensure they own the appointment
      if (userRole === 'PATIENT') {
        query.patient = userId;
      } else if (hospitalId) {
        // Staff/Doctor/Admin must belong to the same hospital
        query.hospitalId = hospitalId;
      }

      const app = await Appointment.findOneAndUpdate(query, { status: 'Cancelled' }, { new: true });
      if (!app) {
        return res.status(404).json({ message: 'Appointment not found or unauthorized to cancel' });
      }
      res.json(app);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const app = sandboxDB.appointments.find(a => a.id === id || a._id === id);
    if (!app) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    if (userRole === 'PATIENT') {
      if (app.patientId && app.patientId !== userId) {
        return res.status(403).json({ message: 'You are only authorized to cancel your own appointments.' });
      }
    } else {
      const targetHosp = hospitalId || 'hosp_default_1';
      if (app.hospitalId && app.hospitalId.toString() !== targetHosp.toString()) {
        return res.status(403).json({ message: 'Access denied: Appointment belongs to another hospital.' });
      }
    }
    app.status = 'Cancelled';
    res.json(app);
  }
};

// --- RECEPTIONIST MODULE (Scoped to Hospital) ---

export const getReceptionistStats = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const activeBeds = await BedRoom.countDocuments({ hospitalId, status: 'Occupied' });
      const availBeds = await BedRoom.countDocuments({ hospitalId, status: 'Available' });
      const apps = await Appointment.find({ hospitalId });

      res.json({
        occupiedBeds: activeBeds,
        availableBeds: availBeds,
        totalAppointments: apps.length
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    const activeBeds = sandboxDB.bedRooms.filter(b => b.hospitalId === hId && b.status === 'Occupied').length;
    const availBeds = sandboxDB.bedRooms.filter(b => b.hospitalId === hId && b.status === 'Available').length;
    res.json({
      occupiedBeds: activeBeds,
      availableBeds: availBeds,
      totalAppointments: sandboxDB.appointments.filter(a => a.hospitalId === hId).length
    });
  }
};

export const checkInPatient = async (req, res) => {
  const { bedId, patientName } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const bed = await BedRoom.findOneAndUpdate(
        { _id: bedId, hospitalId },
        { status: 'Occupied', patientName },
        { new: true }
      );
      if (!bed) return res.status(404).json({ message: 'Bed not found in this hospital' });
      res.json(bed);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const bed = sandboxDB.bedRooms.find(b => (b.id === bedId || b._id === bedId) && b.hospitalId === targetHosp);
    if (bed) {
      bed.status = 'Occupied';
      bed.patientName = patientName;
      res.json(bed);
    } else {
      res.status(404).json({ message: 'Bed not found in this hospital' });
    }
  }
};

export const checkOutPatient = async (req, res) => {
  const { bedId } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const bed = await BedRoom.findOneAndUpdate(
        { _id: bedId, hospitalId },
        { status: 'Available', patientName: null, patient: null },
        { new: true }
      );
      if (!bed) return res.status(404).json({ message: 'Bed not found in this hospital' });
      res.json(bed);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const bed = sandboxDB.bedRooms.find(b => (b.id === bedId || b._id === bedId) && b.hospitalId === targetHosp);
    if (bed) {
      bed.status = 'Available';
      bed.patientName = null;
      res.json(bed);
    } else {
      res.status(404).json({ message: 'Bed not found in this hospital' });
    }
  }
};

// --- PHARMACY MODULE (Scoped to Hospital) ---

export const getMedicines = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const meds = await Medicine.find({ hospitalId });
      res.json(meds);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    res.json(sandboxDB.medicines.filter(m => m.hospitalId === hId));
  }
};

export const updateMedicineStock = async (req, res) => {
  const { id } = req.params;
  const { stockQuantity } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const med = await Medicine.findOneAndUpdate(
        { _id: id, hospitalId },
        { stockQuantity: Number(stockQuantity) },
        { new: true }
      );
      if (!med) return res.status(404).json({ message: 'Medicine not found in this hospital inventory' });
      res.json(med);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const med = sandboxDB.medicines.find(m => (m.id === id || m._id === id) && m.hospitalId === targetHosp);
    if (med) {
      med.stockQuantity = Number(stockQuantity);
      res.json(med);
    } else {
      res.status(404).json({ message: 'Medicine not found in this hospital inventory' });
    }
  }
};

export const addMedicineStock = async (req, res) => {
  const { name, manufacturer, expiryDate, price, stockQuantity } = req.body;
  const hospitalId = req.hospitalId;
  const cleanMedName = (name || '').trim();

  if (!cleanMedName) {
    return res.status(400).json({ message: 'Medicine name is required.' });
  }

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const existingMed = await Medicine.findOne({
        hospitalId,
        name: new RegExp(`^${cleanMedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      });
      if (existingMed) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Pharmacy Inventory',
          field: 'Medicine Name',
          value: cleanMedName,
          message: `Medicine "${cleanMedName}" already exists in this hospital pharmacy inventory.`
        });
      }

      const med = await Medicine.create({
        hospitalId,
        name: cleanMedName,
        manufacturer,
        expiryDate,
        price: Number(price),
        stockQuantity: Number(stockQuantity)
      });
      res.status(201).json(med);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const existingSandboxMed = sandboxDB.medicines.some(
      (m) => m.hospitalId === targetHosp && (m.name || '').trim().toLowerCase() === cleanMedName.toLowerCase()
    );
    if (existingSandboxMed) {
      return res.status(409).json({
        code: 'DUPLICATE_ENTRY',
        section: 'Pharmacy Inventory',
        field: 'Medicine Name',
        value: cleanMedName,
        message: `Medicine "${cleanMedName}" already exists in this hospital pharmacy inventory.`
      });
    }

    const newMed = {
      id: `med_${Date.now()}`,
      hospitalId: targetHosp,
      name: cleanMedName,
      manufacturer,
      expiryDate,
      price: Number(price),
      stockQuantity: Number(stockQuantity),
      lowStockLimit: 10
    };
    sandboxDB.medicines.push(newMed);
    res.status(201).json(newMed);
  }
};

// --- LABORATORY MODULE (Scoped to Hospital) ---

export const getLabReports = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const reports = await LabReport.find({ hospitalId });
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    res.json(sandboxDB.labReports.filter(l => l.hospitalId === hId));
  }
};

export const uploadLabResult = async (req, res) => {
  const { id } = req.params;
  const { results, reportFileUrl } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const report = await LabReport.findOneAndUpdate(
        { _id: id, hospitalId },
        { results, status: 'Completed', reportFileUrl },
        { new: true }
      );
      if (!report) return res.status(404).json({ message: 'Lab report not found in this hospital' });
      res.json(report);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const report = sandboxDB.labReports.find(l => (l.id === id || l._id === id) && l.hospitalId === targetHosp);
    if (report) {
      report.results = results;
      report.status = 'Completed';
      res.json(report);
    } else {
      res.status(404).json({ message: 'Lab report not found in this hospital' });
    }
  }
};

// --- EMERGENCY MODULE (Scoped to Hospital) ---

export const getEmergencyDashboard = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const [cases, ambulances] = await Promise.all([
        EmergencyCase.find({ hospitalId }),
        Ambulance.find({ hospitalId })
      ]);
      res.json({ cases, ambulances });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    res.json({
      cases: sandboxDB.emergencyCases.filter(c => c.hospitalId === hId),
      ambulances: sandboxDB.ambulances.filter(a => a.hospitalId === hId)
    });
  }
};

export const createEmergencyCase = async (req, res) => {
  const { patientName, severity, bedAllocated, ambulanceAssigned } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const emg = await EmergencyCase.create({
        hospitalId,
        patientName,
        severity,
        bedAllocated,
        ambulanceAssigned,
        status: 'Observation'
      });

      if (ambulanceAssigned) {
        await Ambulance.findOneAndUpdate(
          { vehicleNumber: ambulanceAssigned.split('(')[0].trim(), hospitalId },
          { status: 'On Duty' }
        );
      }

      res.status(201).json(emg);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    const emg = {
      id: `emg_${Date.now()}`,
      hospitalId: hId,
      patientName,
      severity,
      bedAllocated,
      ambulanceAssigned,
      status: 'Observation',
      notes: 'Emergency admission intake.'
    };
    sandboxDB.emergencyCases.push(emg);
    if (ambulanceAssigned) {
      const targetVehicle = ambulanceAssigned.split('(')[0].trim();
      const amb = sandboxDB.ambulances.find((a) => a.vehicleNumber === targetVehicle && a.hospitalId === hId);
      if (amb) amb.status = 'On Duty';
    }
    res.status(201).json(emg);
  }
};

export const updateAmbulanceStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const amb = await Ambulance.findOneAndUpdate(
        { _id: id, hospitalId },
        { status },
        { new: true }
      );
      if (!amb) return res.status(404).json({ message: 'Ambulance vehicle not found in this hospital fleet' });
      res.json(amb);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const amb = sandboxDB.ambulances.find(a => (a.id === id || a._id === id) && a.hospitalId === targetHosp);
    if (amb) {
      amb.status = status;
      res.json(amb);
    } else {
      res.status(404).json({ message: 'Ambulance vehicle not found in this hospital fleet' });
    }
  }
};

// --- ROOMS & BEDS (Scoped to Hospital) ---

export const getRoomsBeds = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(hospitalId)) {
    try {
      const beds = await BedRoom.find({ hospitalId });
      res.json(beds);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    res.json(sandboxDB.bedRooms.filter(b => b.hospitalId === hId));
  }
};
