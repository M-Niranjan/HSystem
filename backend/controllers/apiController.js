import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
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

// --- JWT Token Generator ---
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id || user.id, email: user.email, role: user.role, fullName: user.fullName },
    process.env.JWT_SECRET || 'jwt_super_secret_123',
    { expiresIn: '30d' }
  );
};

// --- CENTRAL IN-MEMORY SANDBOX DATABASE (Fallback when MongoDB is offline) ---
export const sandboxDB = {
  users: [
    { id: 'usr_admin', email: 'admin@medicare.com', password: '', role: 'admin', fullName: 'Super Admin Staff' },
    { id: 'usr_doc1', email: 'shalini.sharma@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Shalini Sharma' },
    { id: 'usr_doc2', email: 'rajesh.malhotra@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Rajesh Malhotra' },
    { id: 'usr_doc3', email: 'ananya.sen@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Ananya Sen' },
    { id: 'usr_doc4', email: 'amit.verma@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Amit Verma' },
    { id: 'usr_doc5', email: 'divya.patel@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Divya Patel' },
    { id: 'usr_doc6', email: 'sanjay.gupta@medicare.com', password: '', role: 'doctor', fullName: 'Dr. Sanjay Gupta' },
    { id: 'usr_pat1', email: 'alice@example.com', password: '', role: 'patient', fullName: 'Alice Miller' },
    { id: 'usr_recep', email: 'recep@medicare.com', password: '', role: 'receptionist', fullName: 'John Receptionist' },
    { id: 'usr_pharm', email: 'pharm@medicare.com', password: '', role: 'pharmacist', fullName: 'Mary Pharmacist' },
    { id: 'usr_lab', email: 'lab@medicare.com', password: '', role: 'lab_technician', fullName: 'David Labtech' }
  ],
  appointments: [
    { id: 'app_1', patientId: 'usr_pat1', patientName: 'Alice Miller', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', date: '2026-06-18', slot: '10:30 AM', type: 'Doctor', fees: 150, paymentMethod: 'Stripe', paymentStatus: 'Paid', status: 'Confirmed', notes: 'Blood pressure checkup' },
    { id: 'app_2', patientId: 'usr_pat1', patientName: 'Alice Miller', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', date: '2026-06-19', slot: '02:00 PM', type: 'Doctor', fees: 150, paymentMethod: 'Cash', paymentStatus: 'Pending', status: 'Pending', notes: 'Heart stress check' }
  ],
  departments: [
    { id: 'dept_1', name: 'Cardiology', description: 'Heart and blood vessel health care.', head: 'Dr. Shalini Sharma' },
    { id: 'dept_2', name: 'Neurology', description: 'Brain and nervous system diagnoses.', head: 'Dr. Rajesh Malhotra' }
  ],
  prescriptions: [
    { id: 'pres_1', patientId: 'usr_pat1', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', date: '2026-06-16', diagnosis: 'Mild Hypertension', medicines: [{ name: 'Lisinopril', dosage: '10mg', frequency: 'Once daily', duration: '30 days' }], notes: 'Monitor sodium intake.' }
  ],
  labReports: [
    { id: 'lab_1', patientId: 'usr_pat1', patientName: 'Alice Miller', doctorId: 'usr_doc1', doctorName: 'Dr. Shalini Sharma', testName: 'Lipid Blood Panel', date: '2026-06-15', results: 'Cholesterol: 185 mg/dL (Normal)', status: 'Completed', reportFileUrl: '' }
  ],
  medicines: [
    { id: 'med_1', name: 'Lisinopril 10mg', manufacturer: 'Pfizer Labs', expiryDate: '2027-12-31', price: 12.5, stockQuantity: 85, lowStockLimit: 15 },
    { id: 'med_2', name: 'Amoxicillin 500mg', manufacturer: 'Novartis Pharm', expiryDate: '2027-08-20', price: 8.0, stockQuantity: 6, lowStockLimit: 10 },
    { id: 'med_3', name: 'Paracetamol 500mg', manufacturer: 'GSK Health', expiryDate: '2028-04-15', price: 3.5, stockQuantity: 250, lowStockLimit: 20 }
  ],
  bedRooms: [
    { id: 'bed_1', roomNumber: 'Room 101', wardName: 'General', bedNumber: 'Bed A', status: 'Available', patientId: null, patientName: null },
    { id: 'bed_2', roomNumber: 'Room 101', wardName: 'General', bedNumber: 'Bed B', status: 'Occupied', patientId: 'usr_pat1', patientName: 'Alice Miller' },
    { id: 'bed_3', roomNumber: 'Room 202', wardName: 'ICU', bedNumber: 'ICU-Bed-01', status: 'Available', patientId: null, patientName: null },
    { id: 'bed_4', roomNumber: 'Room 202', wardName: 'ICU', bedNumber: 'ICU-Bed-02', status: 'Available', patientId: null, patientName: null }
  ],
  emergencyCases: [
    { id: 'emg_1', patientName: 'Charlie Brown', severity: 'Critical', bedAllocated: 'ICU-Bed-02', ambulanceAssigned: 'Ambulance #1', status: 'Admitted', notes: 'Severe head trauma from road incident.' }
  ],
  ambulances: [
    { id: 'amb_1', vehicleNumber: 'AMB-7721', driverName: 'Frank Driver', driverPhone: '+15550188', status: 'On Duty' },
    { id: 'amb_2', vehicleNumber: 'AMB-8832', driverName: 'Gary Driver', driverPhone: '+15550199', status: 'Available' }
  ],
  notifications: []
};

// Encrypt default passwords for sandbox users
const hashSandboxPasswords = async () => {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('password', salt);
  const adminHash = await bcrypt.hash('admin123', salt);
  sandboxDB.users.forEach(u => {
    u.password = u.role === 'admin' ? adminHash : hash;
  });
};
hashSandboxPasswords();

const isDBConnected = () => mongoose.connection.readyState === 1;

// --- CONTROLLERS ---

// Auth Modules
export const registerUser = async (req, res) => {
  let { email, password, role, fullName, phoneNumber, gender, adminSecurityKey } = req.body;
  if (!role) {
    role = 'patient';
  }
  if (!email || !password || !role || !fullName) {
    return res.status(400).json({ message: 'Missing required credentials fields' });
  }

  // Security Check: Restrict admin role creation without valid Master Passcode
  if (role === 'admin') {
    const validKeys = ['ADMIN-9988-SECURE', '998877', 'ADM-KEY-2026'];
    if (!adminSecurityKey || !validKeys.includes(adminSecurityKey.trim())) {
      return res.status(403).json({ 
        message: 'SECURITY VIOLATION: Invalid Master Admin Security Passcode. Unauthorized admin account creation blocked.' 
      });
    }
  }

  if (isDBConnected()) {
    try {
      const userExists = await User.findOne({ email });
      if (userExists) return res.status(400).json({ message: `Account already registered with ${email.toLowerCase()}` });
      
      const user = await User.create({ email, password, role, fullName, phoneNumber, gender });
      res.status(201).json({
        id: user._id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        token: generateToken(user)
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    // Sandbox
    const userExists = sandboxDB.users.some(u => u.email === email.toLowerCase());
    if (userExists) return res.status(400).json({ message: `Account already registered with ${email.toLowerCase()}` });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = {
      id: `usr_${Date.now()}`,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      fullName,
      phoneNumber,
      gender
    };
    sandboxDB.users.push(newUser);
    res.status(201).json({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      fullName: newUser.fullName,
      token: generateToken(newUser)
    });
  }
};

export const loginUser = async (req, res) => {
  const { email, password, bypass, firebase, adminSecurityKey } = req.body;

  // bypass flag only works in development mode for the "existing account" shortcut
  const allowBypass = bypass && process.env.NODE_ENV !== 'production';
  const validKeys = ['ADMIN-9988-SECURE', '998877', 'ADM-KEY-2026'];
  const hasValidAdminKey = adminSecurityKey && validKeys.includes(adminSecurityKey.trim());

  if (isDBConnected()) {
    try {
      let user = await User.findOne({ email: email.toLowerCase() });
      
      // If user provides valid Master Admin Key, grant Super Admin access to their email
      if (hasValidAdminKey) {
        if (!user) {
          user = await User.create({
            email: email.toLowerCase(),
            password: password || 'admin123',
            role: 'admin',
            fullName: 'Super Admin Staff'
          });
        } else if (user.role !== 'admin') {
          user.role = 'admin';
          await user.save();
        }

        return res.json({
          id: user._id,
          email: user.email,
          role: 'admin',
          fullName: user.fullName,
          phoneNumber: user.phoneNumber,
          gender: user.gender,
          token: generateToken(user)
        });
      }

      if (user) {
        if (user.role === 'admin' && !hasValidAdminKey) {
          return res.status(403).json({ 
            message: 'ACCESS DENIED: Master Admin Security Passcode required for Level-5 Admin clearance.' 
          });
        }

        if (firebase || allowBypass || (await user.matchPassword(password))) {
          res.json({
            id: user._id,
            email: user.email,
            role: user.role,
            fullName: user.fullName,
            phoneNumber: user.phoneNumber,
            gender: user.gender,
            token: generateToken(user)
          });
        } else {
          res.status(401).json({ message: 'Invalid credentials. Please verify your email and password.' });
        }
      } else {
        res.status(401).json({ message: 'Invalid credentials. Unregistered accounts must sign up first.' });
      }
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    // Sandbox DB
    let user = sandboxDB.users.find(u => u.email === email.toLowerCase());

    // If user provides valid Master Admin Key, grant Super Admin access to their email
    if (hasValidAdminKey) {
      if (!user) {
        user = {
          id: `usr_${Date.now()}`,
          email: email.toLowerCase(),
          password: password || 'admin123',
          role: 'admin',
          fullName: 'Super Admin Staff'
        };
        sandboxDB.users.push(user);
      } else {
        user.role = 'admin';
      }

      return res.json({
        id: user.id,
        email: user.email,
        role: 'admin',
        fullName: user.fullName,
        token: generateToken(user)
      });
    }

    if (user) {
      if (user.role === 'admin' && !hasValidAdminKey) {
        return res.status(403).json({ 
          message: 'ACCESS DENIED: Master Admin Security Passcode required for Level-5 Admin clearance.' 
        });
      }

      if (firebase || allowBypass || (await bcrypt.compare(password, user.password))) {
        res.json({
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          token: generateToken(user)
        });
      } else {
        res.status(401).json({ message: 'Invalid credentials. Unregistered accounts must sign up first.' });
      }
    } else {
      res.status(401).json({ message: 'Invalid credentials. Unregistered accounts must sign up first.' });
    }
  }
};

// Admin Module - Stats and staff CRUD
export const getAdminStats = async (req, res) => {
  if (isDBConnected()) {
    try {
      const totalStaff = await User.countDocuments({ role: { $ne: 'patient' } });
      const totalPatients = await User.countDocuments({ role: 'patient' });
      
      const apps = await Appointment.find({});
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
    const totalStaff = sandboxDB.users.filter(u => u.role !== 'patient').length;
    const totalPatients = sandboxDB.users.filter(u => u.role === 'patient').length;
    const totalEarnings = sandboxDB.appointments
      .filter(a => a.status === 'Completed' || a.paymentStatus === 'Paid')
      .reduce((sum, a) => sum + a.fees, 0);

    res.json({
      totalStaff,
      totalPatients,
      totalAppointments: sandboxDB.appointments.length,
      combinedEarnings: totalEarnings
    });
  }
};

export const getStaff = async (req, res) => {
  if (isDBConnected()) {
    try {
      const staff = await User.find({ role: { $ne: 'patient' } }).select('-password');
      res.json(staff);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    res.json(sandboxDB.users.filter(u => u.role !== 'patient').map(({ password, ...rest }) => rest));
  }
};

export const deleteStaff = async (req, res) => {
  const { id } = req.params;
  if (isDBConnected()) {
    try {
      await User.findByIdAndDelete(id);
      res.json({ message: 'Staff pruned successfully' });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    sandboxDB.users = sandboxDB.users.filter(u => u.id !== id);
    res.json({ message: 'Sandbox Staff pruned successfully' });
  }
};

// Doctor Module
export const getDoctorDashboard = async (req, res) => {
  const docId = req.user.id;
  
  if (isDBConnected()) {
    try {
      const apps = await Appointment.find({ doctor: docId });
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
    // Sandbox doctor is mapped to usr_doc1
    const apps = sandboxDB.appointments.filter(a => a.doctorId === docId);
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
  const docId = req.user.id;
  const docName = req.user.fullName;

  if (isDBConnected()) {
    try {
      const pres = await Prescription.create({
        appointment: appointmentId,
        patient: patientId,
        doctor: docId,
        doctorName: docName,
        date: new Date().toISOString().split('T')[0],
        diagnosis,
        medicines,
        notes
      });
      
      // Update appointment status to completed
      if (appointmentId) {
        await Appointment.findByIdAndUpdate(appointmentId, { status: 'Completed', paymentStatus: 'Paid' });
      }

      res.status(201).json(pres);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    // Sandbox
    const newPres = {
      id: `pres_${Date.now()}`,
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
      const app = sandboxDB.appointments.find(a => a.id === appointmentId);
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

  if (isDBConnected()) {
    try {
      const report = await LabReport.create({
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

// Patient Module
export const getPatientDashboard = async (req, res) => {
  const patId = req.user.id;
  const patEmail = req.user.email;

  if (isDBConnected()) {
    try {
      const apps = await Appointment.find({ patient: patId });
      const pres = await Prescription.find({ patient: patId });
      const labs = await LabReport.find({ patient: patId });

      res.json({
        appointments: apps,
        prescriptions: pres,
        labReports: labs
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    // Sandbox patient email check
    const apps = sandboxDB.appointments.filter(a => a.patientId === 'usr_pat1' || a.patientEmail?.toLowerCase() === patEmail.toLowerCase());
    const pres = sandboxDB.prescriptions.filter(p => p.patientId === 'usr_pat1');
    const labs = sandboxDB.labReports.filter(l => l.patientId === 'usr_pat1');

    res.json({
      appointments: apps,
      prescriptions: pres,
      labReports: labs
    });
  }
};

export const bookAppointment = async (req, res) => {
  const { doctorId, doctorName, date, slot, type, fees, paymentMethod, notes } = req.body;
  const patId = req.user.id;
  const patName = req.user.fullName;
  const patEmail = req.user.email;

  if (isDBConnected()) {
    try {
      // Overlap validation
      const overlap = await Appointment.findOne({
        doctor: doctorId,
        date,
        slot,
        status: { $ne: 'Cancelled' }
      });

      if (overlap) {
        return res.status(400).json({ message: 'Overlapping schedule! Time slot already reserved for this doctor.' });
      }

      const app = await Appointment.create({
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
    // Sandbox overlap check
    const overlap = sandboxDB.appointments.some(a => 
      a.doctorId === doctorId && 
      a.date === date && 
      a.slot === slot && 
      a.status !== 'Cancelled'
    );

    if (overlap) {
      return res.status(400).json({ message: 'Overlapping schedule! Time slot already reserved for this doctor in sandbox database.' });
    }

    const newApp = {
      id: `app_${Date.now()}`,
      patientId: patId,
      patientName: patName,
      patientEmail: patEmail,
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
  
  if (isDBConnected()) {
    try {
      const app = await Appointment.findByIdAndUpdate(id, { status: 'Cancelled' }, { new: true });
      res.json(app);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const app = sandboxDB.appointments.find(a => a.id === id);
    if (app) {
      app.status = 'Cancelled';
      res.json(app);
    } else {
      res.status(404).json({ message: 'Sandbox appointment not found' });
    }
  }
};

// Receptionist Module
export const getReceptionistStats = async (req, res) => {
  if (isDBConnected()) {
    try {
      const activeBeds = await BedRoom.countDocuments({ status: 'Occupied' });
      const availBeds = await BedRoom.countDocuments({ status: 'Available' });
      const apps = await Appointment.find({});

      res.json({
        occupiedBeds: activeBeds,
        availableBeds: availBeds,
        totalAppointments: apps.length
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const activeBeds = sandboxDB.bedRooms.filter(b => b.status === 'Occupied').length;
    const availBeds = sandboxDB.bedRooms.filter(b => b.status === 'Available').length;
    res.json({
      occupiedBeds: activeBeds,
      availableBeds: availBeds,
      totalAppointments: sandboxDB.appointments.length
    });
  }
};

export const checkInPatient = async (req, res) => {
  const { bedId, patientName } = req.body;

  if (isDBConnected()) {
    try {
      const bed = await BedRoom.findByIdAndUpdate(
        bedId, 
        { status: 'Occupied', patientName }, 
        { new: true }
      );
      res.json(bed);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const bed = sandboxDB.bedRooms.find(b => b.id === bedId);
    if (bed) {
      bed.status = 'Occupied';
      bed.patientName = patientName;
      res.json(bed);
    } else {
      res.status(404).json({ message: 'Sandbox bed not found' });
    }
  }
};

export const checkOutPatient = async (req, res) => {
  const { bedId } = req.body;

  if (isDBConnected()) {
    try {
      const bed = await BedRoom.findByIdAndUpdate(
        bedId, 
        { status: 'Available', patientName: null, patient: null }, 
        { new: true }
      );
      res.json(bed);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const bed = sandboxDB.bedRooms.find(b => b.id === bedId);
    if (bed) {
      bed.status = 'Available';
      bed.patientName = null;
      bed.patientId = null;
      res.json(bed);
    } else {
      res.status(404).json({ message: 'Sandbox bed not found' });
    }
  }
};

// Pharmacy Module
export const getMedicines = async (req, res) => {
  if (isDBConnected()) {
    try {
      const meds = await Medicine.find({});
      res.json(meds);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    res.json(sandboxDB.medicines);
  }
};

export const updateMedicineStock = async (req, res) => {
  const { id } = req.params;
  const { stockQuantity } = req.body;

  if (isDBConnected()) {
    try {
      const med = await Medicine.findByIdAndUpdate(id, { stockQuantity }, { new: true });
      res.json(med);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const med = sandboxDB.medicines.find(m => m.id === id);
    if (med) {
      med.stockQuantity = Number(stockQuantity);
      res.json(med);
    } else {
      res.status(404).json({ message: 'Medicine not found' });
    }
  }
};

export const addMedicineStock = async (req, res) => {
  const { name, manufacturer, expiryDate, price, stockQuantity } = req.body;

  if (isDBConnected()) {
    try {
      const med = await Medicine.create({
        name,
        manufacturer,
        expiryDate,
        price,
        stockQuantity
      });
      res.status(201).json(med);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const newMed = {
      id: `med_${Date.now()}`,
      name,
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

// Laboratory Module
export const getLabReports = async (req, res) => {
  if (isDBConnected()) {
    try {
      const reports = await LabReport.find({});
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    res.json(sandboxDB.labReports);
  }
};

export const uploadLabResult = async (req, res) => {
  const { id } = req.params;
  const { results } = req.body;

  if (isDBConnected()) {
    try {
      const report = await LabReport.findByIdAndUpdate(
        id, 
        { results, status: 'Completed' }, 
        { new: true }
      );
      res.json(report);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const report = sandboxDB.labReports.find(l => l.id === id);
    if (report) {
      report.results = results;
      report.status = 'Completed';
      res.json(report);
    } else {
      res.status(404).json({ message: 'Sandbox lab report not found' });
    }
  }
};

// Emergency Module
export const getEmergencyDashboard = async (req, res) => {
  if (isDBConnected()) {
    try {
      const cases = await EmergencyCase.find({});
      const ambulances = await Ambulance.find({});
      res.json({ cases, ambulances });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    res.json({
      cases: sandboxDB.emergencyCases,
      ambulances: sandboxDB.ambulances
    });
  }
};

export const createEmergencyCase = async (req, res) => {
  const { patientName, severity, bedAllocated, ambulanceAssigned } = req.body;

  if (isDBConnected()) {
    try {
      const emg = await EmergencyCase.create({
        patientName,
        severity,
        bedAllocated,
        ambulanceAssigned,
        status: 'Observation'
      });
      
      // Update assigned ambulance status
      if (ambulanceAssigned) {
        await Ambulance.findOneAndUpdate(
          { vehicleNumber: ambulanceAssigned.split('(')[0].trim() },
          { status: 'On Duty' }
        );
      }

      res.status(201).json(emg);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const emg = {
      id: `emg_${Date.now()}`,
      patientName,
      severity,
      bedAllocated,
      ambulanceAssigned,
      status: 'Observation',
      notes: 'Emergency admission intake.'
    };
    sandboxDB.emergencyCases.push(emg);

    if (ambulanceAssigned) {
      const amb = sandboxDB.ambulances.find(a => ambulanceAssigned.includes(a.vehicleNumber));
      if (amb) amb.status = 'On Duty';
    }

    res.status(201).json(emg);
  }
};

export const updateAmbulanceStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (isDBConnected()) {
    try {
      const amb = await Ambulance.findByIdAndUpdate(id, { status }, { new: true });
      res.json(amb);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const amb = sandboxDB.ambulances.find(a => a.id === id);
    if (amb) {
      amb.status = status;
      res.json(amb);
    } else {
      res.status(404).json({ message: 'Ambulance vehicle not found' });
    }
  }
};

// Rooms / Beds
export const getRoomsBeds = async (req, res) => {
  if (isDBConnected()) {
    try {
      const beds = await BedRoom.find({});
      res.json(beds);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    res.json(sandboxDB.bedRooms);
  }
};
