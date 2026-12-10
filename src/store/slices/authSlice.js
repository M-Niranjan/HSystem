import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { getApiUrl } from '../../utils/api';
import { showDuplicatePopup } from './medicareSlice';
import {
  buildDuplicateConflictPayload,
  extractAxiosDuplicatePayload,
  isDuplicateErrorMessage
} from '../../utils/duplicatePopup';
import { auth, db } from '../../utils/firebase';
import {
  isNetworkOfflineError,
  registerLocalHospitalOffline,
  rememberRecentRegistration,
  upsertLocalHospital
} from '../../utils/localHospitals';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where
} from 'firebase/firestore';

const API_URL = getApiUrl();

// Retrieve initial state from LocalStorage if exists
const getInitialUser = () => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('sh_user') : null;
    return raw ? JSON.parse(raw) : null;
  } catch (_e) {
    return null;
  }
};
const initialUser = getInitialUser();
const initialToken = typeof localStorage !== 'undefined' ? (localStorage.getItem('sh_token') || null) : null;

const initialState = {
  user: initialUser,
  token: initialToken,
  role: initialUser ? initialUser.role : null,
  status: initialUser ? initialUser.status : null,
  isAuthenticated: !!initialToken,
  employees: [], // Admin staff & doctor directory from Firestore
  loading: false,
  error: null
};

// Known baseline hospital accounts for robust fallback / offline sandbox
const BASELINE_USERS = [
  { email: 'admin@medicare.com', role: 'admin', status: 'active', fullName: 'Central Hospital Administrator', department: 'Management', employeeId: 'ADM-001', hospitalId: 'hosp_default_1', hospitalName: 'MediCare+ Central Hospital', hospitalCode: 'MED-001', gender: 'Male' },
  { email: 'shalini.sharma@medicare.com', role: 'doctor', status: 'active', fullName: 'Dr. Shalini Sharma', department: 'Cardiology', specialization: 'Cardiology', employeeId: 'DOC-101', hospitalId: 'hosp_default_1', gender: 'Female', image: '/doctor_shalini_sharma.jpg' },
  { email: 'rajesh.malhotra@medicare.com', role: 'doctor', status: 'active', fullName: 'Dr. Rajesh Malhotra', department: 'Neurology', specialization: 'Neurology', employeeId: 'DOC-102', hospitalId: 'hosp_default_1', gender: 'Male', image: '/doctor_rajesh_malhotra.jpg' },
  { email: 'ananya.sen@medicare.com', role: 'doctor', status: 'active', fullName: 'Dr. Ananya Sen', department: 'Pediatrics', specialization: 'Pediatrics', employeeId: 'DOC-103', hospitalId: 'hosp_default_1', gender: 'Female', image: '/doctor_ananya_sen.jpg' },
  { email: 'amit.verma@medicare.com', role: 'doctor', status: 'active', fullName: 'Dr. Amit Verma', department: 'General Medicine', specialization: 'General Physician', employeeId: 'DOC-104', hospitalId: 'hosp_default_1', gender: 'Male', image: '/doctor_amit_verma.jpg' },
  { email: 'divya.patel@medicare.com', role: 'doctor', status: 'active', fullName: 'Dr. Divya Patel', department: 'Gynecology', specialization: 'Gynecologist', employeeId: 'DOC-105', hospitalId: 'hosp_default_1', gender: 'Female', image: '/doctor_divya_patel.jpg' },
  { email: 'sanjay.gupta@medicare.com', role: 'doctor', status: 'active', fullName: 'Dr. Sanjay Gupta', department: 'Dermatology', specialization: 'Dermatologist', employeeId: 'DOC-106', hospitalId: 'hosp_default_1', gender: 'Male', image: '/doctor_sanjay_gupta.jpg' },
  { email: 'nurse.sarah@medicare.com', role: 'nurse', status: 'active', fullName: 'Sarah Jenkins, RN', department: 'ICU Ward', employeeId: 'NUR-201', hospitalId: 'hosp_default_1', gender: 'Female' },
  { email: 'recep@medicare.com', role: 'receptionist', status: 'active', fullName: 'John Receptionist', department: 'Front Desk', employeeId: 'REC-301', hospitalId: 'hosp_default_1', gender: 'Male' },
  { email: 'pharm@medicare.com', role: 'pharmacist', status: 'active', fullName: 'Mary Pharmacist', department: 'Pharmacy', employeeId: 'PHM-401', hospitalId: 'hosp_default_1', gender: 'Female' },
  { email: 'lab@medicare.com', role: 'lab_technician', status: 'active', fullName: 'David Labtech', department: 'Diagnostic Lab', employeeId: 'LAB-501', hospitalId: 'hosp_default_1', gender: 'Male' },
  { email: 'radiology@medicare.com', role: 'radiologist', status: 'active', fullName: 'Dr. R. Nair (Radiology)', department: 'Radiology & Imaging', employeeId: 'RAD-601', hospitalId: 'hosp_default_1', gender: 'Male' },
  { email: 'accounts@medicare.com', role: 'accountant', status: 'active', fullName: 'Vikram Kapoor (Finance)', department: 'Billing & Revenue', employeeId: 'FIN-701', hospitalId: 'hosp_default_1', gender: 'Male' },
  { email: 'hr@medicare.com', role: 'hr_manager', status: 'active', fullName: 'Priya Menon (HR)', department: 'Human Resources', employeeId: 'HRM-801', hospitalId: 'hosp_default_1', gender: 'Female' },
  { email: 'inventory@medicare.com', role: 'inventory_manager', status: 'active', fullName: 'Karan Mehta (Stores)', department: 'Supply & Equipment', employeeId: 'INV-901', hospitalId: 'hosp_default_1', gender: 'Male' },
  { email: 'alice@example.com', role: 'patient', status: 'active', fullName: 'Alice Miller', department: '', employeeId: 'PAT-901', hospitalId: 'hosp_default_1', gender: 'Female' },
  // City Care Hospital (hosp_cch_2)
  { email: 'admin@citycare.org', role: 'hospital_admin', status: 'active', fullName: 'City Care Administrator', department: 'Management', employeeId: 'ADM-CCH1', hospitalId: 'hosp_cch_2', hospitalName: 'City Care Hospital', hospitalCode: 'CCH-002', gender: 'Male' },
  { email: 'sunita.kulkarni@citycare.org', role: 'doctor', status: 'active', fullName: 'Dr. Sunita Kulkarni', department: 'Endocrinology', specialization: 'Endocrinology', employeeId: 'CCH-101', hospitalId: 'hosp_cch_2', gender: 'Female', image: '/doctor_female_default.jpg' },
  { email: 'arjun.menon@citycare.org', role: 'doctor', status: 'active', fullName: 'Dr. Arjun Menon', department: 'Orthopedics', specialization: 'Orthopedics', employeeId: 'CCH-102', hospitalId: 'hosp_cch_2', gender: 'Male', image: '/doctor_male_default.jpg' },
  { email: 'neha.kapoor@citycare.org', role: 'doctor', status: 'active', fullName: 'Dr. Neha Kapoor', department: 'General Medicine', specialization: 'General Physician', employeeId: 'CCH-103', hospitalId: 'hosp_cch_2', gender: 'Female', image: '/doctor_female_default.jpg' },
  // Apollo Multispeciality Hospital (hosp_amh_3)
  { email: 'admin@apollomulti.org', role: 'hospital_admin', status: 'active', fullName: 'Apollo Administrator', department: 'Management', employeeId: 'ADM-AMH1', hospitalId: 'hosp_amh_3', hospitalName: 'Apollo Multispeciality Hospital', hospitalCode: 'AMH-003', gender: 'Male' },
  { email: 'meera.nambiar@apollomulti.org', role: 'doctor', status: 'active', fullName: 'Dr. Meera Nambiar', department: 'Oncology', specialization: 'Oncology', employeeId: 'AMH-101', hospitalId: 'hosp_amh_3', gender: 'Female', image: '/doctor_female_default.jpg' },
  { email: 'karthik.subramanian@apollomulti.org', role: 'doctor', status: 'active', fullName: 'Dr. Karthik Subramanian', department: 'Gastroenterology', specialization: 'Gastroenterology', employeeId: 'AMH-102', hospitalId: 'hosp_amh_3', gender: 'Male', image: '/doctor_male_default.jpg' },
  { email: 'lakshmi.venkat@apollomulti.org', role: 'doctor', status: 'active', fullName: 'Dr. Lakshmi Venkat', department: 'Ophthalmology', specialization: 'Ophthalmology', employeeId: 'AMH-103', hospitalId: 'hosp_amh_3', gender: 'Female', image: '/doctor_female_default.jpg' }
];

// Helper: Ensure user record exists in Firestore users collection
const syncFirestoreUser = async (uid, email, defaultData = {}) => {
  if (!db) return defaultData;
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data();
    } else {
      // Find matching baseline record if available
      const baseline = BASELINE_USERS.find(u => u.email.toLowerCase() === email.toLowerCase()) || {};
      const newUserData = {
        uid,
        email: email.toLowerCase(),
        fullName: defaultData.fullName || baseline.fullName || email.split('@')[0],
        role: defaultData.role || baseline.role || 'patient',
        status: defaultData.status || baseline.status || 'active',
        department: defaultData.department || baseline.department || '',
        specialization: defaultData.specialization || baseline.specialization || '',
        employeeId: defaultData.employeeId || baseline.employeeId || '',
        phoneNumber: defaultData.phoneNumber || '',
        gender: defaultData.gender || 'Other',
        createdAt: new Date().toISOString(),
        createdBy: defaultData.createdBy || (baseline.role ? 'admin@medicare.com' : 'self')
      };
      await setDoc(userRef, newUserData);
      return newUserData;
    }
  } catch (err) {
    console.warn('Firestore user sync fallback:', err.message);
    return defaultData;
  }
};

// ==========================================
// ASYNC THUNKS
// ==========================================

// 0. Super Admin Login Thunk (Platform Owner)
export const superAdminLoginThunk = createAsyncThunk(
  'auth/superAdminLogin',
  async ({ email, password }, { rejectWithValue }) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    try {
      const response = await axios.post(`${API_URL}/platform/auth/login`, { email: cleanEmail, password });
      return response.data;
    } catch (error) {
      if (isNetworkOfflineError(error)) {
        if (
          cleanEmail === 'superadmin@medicare.com' &&
          (password === 'SuperAdmin@2026!' || password === 'SuperAdmin@2025!' || password === 'admin123')
        ) {
          return {
            token: 'offline_superadmin_token',
            user: {
              id: 'usr_superadmin',
              email: cleanEmail,
              fullName: 'SaaS Platform Owner',
              role: 'PLATFORM_SUPER_ADMIN'
            }
          };
        }
        return rejectWithValue('Invalid Super Admin credentials.');
      }
      return rejectWithValue(error.response?.data?.message || 'Super Admin authentication failed');
    }
  }
);

// 0.1 Public Hospital Registration Thunk
export const registerHospitalThunk = createAsyncThunk(
  'auth/registerHospital',
  async (formData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/hospitals/register`, formData);
      if (response.data?.hospital) {
        rememberRecentRegistration(response.data.hospital);
        upsertLocalHospital(response.data.hospital, { persistedOffline: false });
      }
      return response.data;
    } catch (error) {
      if (isNetworkOfflineError(error)) {
        try {
          const created = registerLocalHospitalOffline(formData);
          return {
            success: true,
            message: `Hospital '${created.hospitalName}' registered locally and queued for Super Admin approval.`,
            hospital: created
          };
        } catch (localErr) {
          const msg = localErr.message || 'Hospital registration failed';
          if (isDuplicateErrorMessage(msg)) {
            dispatch(
              showDuplicatePopup(
                buildDuplicateConflictPayload({
                  section: msg.toLowerCase().includes('administrator')
                    ? 'Hospital Registration (Admin Account)'
                    : 'Hospital Registration',
                  message: msg
                })
              )
            );
          }
          return rejectWithValue(msg);
        }
      }
      const dupPayload = extractAxiosDuplicatePayload(error, 'Hospital Registration');
      if (dupPayload) {
        dispatch(showDuplicatePopup(dupPayload));
      }
      return rejectWithValue(error.response?.data?.message || 'Hospital registration failed');
    }
  }
);

// 1. Unified Login Thunk with strict Role & Status Verification
export const loginUserThunk = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    const { email, password, targetPortal = 'patient', bypass, totpCode } = credentials;
    const cleanEmail = (email || '').trim().toLowerCase();

    // 1. Attempt Backend API Authentication (Strict Verification, Hospital Status Check, JWT)
    try {
      const apiRes = await axios.post(`${API_URL}/auth/login`, {
        email: cleanEmail,
        password,
        ...(totpCode ? { totpCode } : {})
      });
      if (apiRes.data?.requires2FA && !apiRes.data?.token) {
        return rejectWithValue('2FA_REQUIRED');
      }
      if (apiRes.data && apiRes.data.token) {
        return {
          id: apiRes.data.id,
          uid: apiRes.data.id,
          email: apiRes.data.email,
          role: apiRes.data.role,
          fullName: apiRes.data.fullName,
          phoneNumber: apiRes.data.phoneNumber,
          gender: apiRes.data.gender,
          department: apiRes.data.department || '',
          specialization: apiRes.data.specialization || '',
          employeeId: apiRes.data.employeeId || '',
          avatarUrl: apiRes.data.avatarUrl || '',
          profilePhoto: apiRes.data.profilePhoto || apiRes.data.avatarUrl || '',
          bloodGroup: apiRes.data.bloodGroup,
          dateOfBirth: apiRes.data.dateOfBirth,
          age: apiRes.data.age,
          globalPatientId: apiRes.data.globalPatientId,
          hospitalId: apiRes.data.hospitalId,
          status: apiRes.data.status,
          preferences: apiRes.data.preferences || {},
          twoFactorEnabled: Boolean(apiRes.data.twoFactorEnabled),
          token: apiRes.data.token
        };
      }
    } catch (apiErr) {
      if (apiErr.response?.data?.message) {
        if (apiErr.response.status === 401 || apiErr.response.status === 403) {
          return rejectWithValue(apiErr.response.data.message);
        }
      }
    }

    try {
      let firebaseUser = null;
      let userToken = 'mock_token_active';

      // 2. Attempt Firebase Authentication (Fallback)
      try {
        const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
        firebaseUser = userCredential.user;
        userToken = await firebaseUser.getIdToken();
      } catch (fbAuthError) {
        console.warn('Firebase Auth notice:', fbAuthError.code, fbAuthError.message);

        // If user not in Firebase Auth yet, check baseline demo credentials for seamless first run
        const baseline = BASELINE_USERS.find(u => u.email.toLowerCase() === cleanEmail);
        if (baseline && (password === 'password' || password === 'admin123' || bypass)) {
          try {
            const newCred = await createUserWithEmailAndPassword(auth, cleanEmail, password || 'password123');
            firebaseUser = newCred.user;
            userToken = await firebaseUser.getIdToken();
          } catch (createErr) {
            console.log('Firebase user provisioning notice:', createErr.message);
          }
        } else {
          // Translate Firebase auth error
          if (fbAuthError.code === 'auth/invalid-credential' || fbAuthError.code === 'auth/wrong-password' || fbAuthError.code === 'auth/user-not-found') {
            return rejectWithValue('Invalid email or password. Please verify your credentials.');
          } else if (fbAuthError.code === 'auth/too-many-requests') {
            return rejectWithValue('Access temporarily blocked due to multiple failed attempts. Please try again later or reset password.');
          } else if (fbAuthError.code === 'auth/network-request-failed') {
            // Offline / Sandbox fallback mode
            console.warn('Offline network mode: verifying against baseline accounts...');
          } else {
            return rejectWithValue(fbAuthError.message || 'Authentication failed');
          }
        }
      }

      // 2. Fetch User Profile from Cloud Firestore
      let userProfile = null;
      if (firebaseUser && db) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists()) {
            userProfile = docSnap.data();
          } else {
            // Query by email if UID doc is not created yet
            const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
            const querySnap = await getDocs(q);
            if (!querySnap.empty) {
              userProfile = querySnap.docs[0].data();
            }
          }
        } catch (dbErr) {
          console.warn('Firestore profile query notice:', dbErr.message);
        }
      }

      // 3. If profile still not retrieved from Firestore, match with baseline/local storage
      if (!userProfile) {
        const localMockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        const allLocal = [...BASELINE_USERS, ...localMockUsers];
        const matched = allLocal.find(u => u.email.toLowerCase() === cleanEmail);

        if (matched) {
          userProfile = {
            uid: firebaseUser?.uid || `usr_${cleanEmail}`,
            email: cleanEmail,
            role: matched.role || 'patient',
            status: matched.status || 'active',
            fullName: matched.fullName || cleanEmail.split('@')[0],
            department: matched.department || '',
            specialization: matched.specialization || '',
            employeeId: matched.employeeId || '',
            hospitalId: matched.hospitalId || null,
            hospitalName: matched.hospitalName || '',
            hospitalCode: matched.hospitalCode || ''
          };
          // Persist to Firestore asynchronously if possible
          if (firebaseUser && db) {
            syncFirestoreUser(firebaseUser.uid, cleanEmail, userProfile).catch(() => { });
          }
        } else {
          // Default new account profile
          userProfile = {
            uid: firebaseUser?.uid || `usr_${Date.now()}`,
            email: cleanEmail,
            role: 'patient',
            status: 'active',
            fullName: firebaseUser?.displayName || cleanEmail.split('@')[0],
            department: '',
            employeeId: `PAT-${Math.floor(1000 + Math.random() * 9000)}`
          };
        }
      }

      // 4. STRICT ROLE-BASED ACCESS CONTROL (RBAC) VERIFICATION
      const userRole = (userProfile.role || 'patient').toLowerCase();
      const staffRoles = [
        'nurse',
        'receptionist',
        'pharmacist',
        'lab_technician',
        'radiologist',
        'accountant',
        'hr_manager',
        'hr',
        'inventory_manager',
        'inventory',
        'staff'
      ];

      if (targetPortal === 'admin') {
        if (userRole !== 'admin' && userRole !== 'hospital_admin' && userRole !== 'platform_super_admin') {
          return rejectWithValue('ACCESS DENIED: This portal is restricted to Hospital Administrators only. Please use the appropriate portal.');
        }
      } else if (targetPortal === 'doctor') {
        if (userRole !== 'doctor') {
          return rejectWithValue('ACCESS DENIED: Doctor Dashboard is restricted to authorized Physicians. If you are a patient or staff member, please sign in via your designated portal.');
        }
      } else if (targetPortal === 'staff') {
        if (!staffRoles.includes(userRole) && userRole !== 'admin' && userRole !== 'hospital_admin') {
          return rejectWithValue('ACCESS DENIED: This portal is restricted to authorized hospital staff (Nurses, Receptionists, Pharmacists, Lab Technicians).');
        }
      }

      // 5. ACCOUNT STATUS VERIFICATION
      const accountStatus = (userProfile.status || 'active').toLowerCase();
      if (accountStatus === 'pending') {
        return rejectWithValue('ACCOUNT PENDING: Your employee account has been created but is currently pending Administrator approval. Please contact Hospital Administration to activate your credentials.');
      } else if (accountStatus === 'disabled' || accountStatus === 'deactivated' || accountStatus === 'suspended') {
        return rejectWithValue('ACCOUNT SUSPENDED: Your access to the Hospital Management System has been deactivated by the Administrator. Please contact HR or IT security.');
      } else if (accountStatus !== 'active' && accountStatus !== 'approved') {
        return rejectWithValue('ACCOUNT INACTIVE: Your account is currently inactive. Please contact the Hospital Administrator.');
      }

      // 6. Return verified authenticated user
      return {
        id: userProfile.uid || userProfile.id || firebaseUser?.uid,
        uid: userProfile.uid || userProfile.id || firebaseUser?.uid,
        email: cleanEmail,
        role: userRole,
        status: accountStatus,
        fullName: userProfile.fullName || cleanEmail.split('@')[0],
        department: userProfile.department || '',
        specialization: userProfile.specialization || '',
        employeeId: userProfile.employeeId || '',
        hospitalId: userProfile.hospitalId || null,
        hospitalName: userProfile.hospitalName || '',
        hospitalCode: userProfile.hospitalCode || '',
        phoneNumber: userProfile.phoneNumber || '',
        gender: userProfile.gender || 'Other',
        ...(userProfile.profilePhoto ? { profilePhoto: userProfile.profilePhoto } : {}),
        ...(userProfile.bloodGroup ? { bloodGroup: userProfile.bloodGroup } : {}),
        ...(userProfile.dateOfBirth ? { dateOfBirth: userProfile.dateOfBirth } : {}),
        ...(userProfile.age !== undefined ? { age: userProfile.age } : {}),
        ...(userProfile.globalPatientId ? { globalPatientId: userProfile.globalPatientId } : {}),
        ...(userProfile.emergencyContact ? { emergencyContact: userProfile.emergencyContact } : {}),
        ...(userProfile.profileUpdatedAt ? { profileUpdatedAt: userProfile.profileUpdatedAt } : {}),
        token: userToken
      };

    } catch (error) {
      console.error('Login process error:', error);
      return rejectWithValue(error.message || 'Login attempt failed. Please check your credentials.');
    }
  }
);

// 2. Patient Self-Registration Thunk (Public Registration restricted to Patients only)
export const registerUserThunk = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue, dispatch }) => {
    try {
      const { email, password, fullName, phoneNumber, gender, section } = userData;
      const targetSection = section || 'Patient Registration';
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanPhone = (phoneNumber || '').trim();
      const normPhone = cleanPhone.replace(/\D/g, '');

      // Check local sandbox + baseline users first so seeded/local accounts cannot be duplicated
      const existingMockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
      const allKnownUsers = [...BASELINE_USERS, ...existingMockUsers];

      const localEmailOwner = allKnownUsers.find((u) => (u.email || '').toLowerCase() === cleanEmail);
      if (localEmailOwner) {
        const storedPass = localEmailOwner.demoPassword || (localEmailOwner.role === 'admin' ? 'admin123' : 'password');
        const samePassword = Boolean(password && storedPass && password === storedPass);
        const popupPayload = buildDuplicateConflictPayload({
          section: targetSection,
          field: samePassword ? 'Email & Password' : 'Email Address',
          value: cleanEmail,
          message: samePassword
            ? `An account with this exact email (${cleanEmail}) and password already exists.`
            : `An account is already registered with email "${cleanEmail}".`,
          primaryActionLabel: targetSection === 'Patient Registration' ? 'Sign In With Account' : '',
          primaryActionType: targetSection === 'Patient Registration' ? 'switch_to_login' : ''
        });
        dispatch(showDuplicatePopup(popupPayload));
        return rejectWithValue(popupPayload.message);
      }

      if (normPhone.length >= 6) {
        const localPhoneOwner = allKnownUsers.find(
          (u) => (u.phoneNumber || '').replace(/\D/g, '') === normPhone
        );
        if (localPhoneOwner) {
          const popupPayload = buildDuplicateConflictPayload({
            section: targetSection,
            field: 'Phone Number',
            value: cleanPhone,
            message: `Phone number "${cleanPhone}" is already registered to another patient account.`
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        }
      }

      // Attempt backend registration check when API server is reachable
      let backendUser = null;
      try {
        const apiRes = await axios.post(`${API_URL}/auth/register`, {
          email: cleanEmail,
          password,
          fullName,
          phoneNumber: cleanPhone,
          gender,
          role: 'patient'
        });
        if (apiRes.data && apiRes.data.token) {
          backendUser = apiRes.data;
        }
      } catch (apiErr) {
        if (!isNetworkOfflineError(apiErr) && apiErr.response) {
          const dupPayload = extractAxiosDuplicatePayload(apiErr, targetSection, {
            primaryActionLabel: targetSection === 'Patient Registration' ? 'Sign In With Account' : '',
            primaryActionType: targetSection === 'Patient Registration' ? 'switch_to_login' : ''
          });
          if (dupPayload) {
            dispatch(showDuplicatePopup(dupPayload));
            return rejectWithValue(dupPayload.message);
          }
          if (apiErr.response.status === 400 || apiErr.response.status === 409) {
            return rejectWithValue(apiErr.response.data?.message || 'Registration failed.');
          }
        }
      }

      // Enforce Patient role and active status strictly for public registration
      const role = 'patient';
      const status = 'active';
      const patientId = backendUser?.globalPatientId || `PAT-${Math.floor(100000 + Math.random() * 900000)}`;

      let firebaseUser = null;
      let userToken = backendUser?.token || 'mock_patient_token';

      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        firebaseUser = cred.user;
        if (!backendUser?.token) {
          userToken = await firebaseUser.getIdToken();
        }
      } catch (fbErr) {
        if (fbErr.code === 'auth/email-already-in-use') {
          const popupPayload = buildDuplicateConflictPayload({
            section: targetSection,
            field: 'Email & Password',
            value: cleanEmail,
            message: `An account is already registered with ${cleanEmail}. Please sign in or reset your password.`,
            primaryActionLabel: targetSection === 'Patient Registration' ? 'Sign In With Account' : '',
            primaryActionType: targetSection === 'Patient Registration' ? 'switch_to_login' : ''
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        } else if (fbErr.code === 'auth/weak-password') {
          return rejectWithValue('Password must be at least 6 characters long.');
        } else if (fbErr.code === 'auth/invalid-email') {
          return rejectWithValue('Please provide a valid email address.');
        } else if (fbErr.code === 'auth/network-request-failed' || backendUser) {
          console.warn('Network offline or backend handled registration, saving patient profile...');
        } else {
          return rejectWithValue(fbErr.message || 'Registration failed');
        }
      }

      const uid = backendUser?.id || (firebaseUser ? firebaseUser.uid : `usr_pat_${Date.now()}`);
      const patientProfile = {
        uid,
        id: uid,
        email: cleanEmail,
        fullName,
        phoneNumber: cleanPhone,
        gender: gender || 'Other',
        role,
        status,
        employeeId: patientId,
        globalPatientId: backendUser?.globalPatientId || patientId,
        demoPassword: password,
        createdAt: new Date().toISOString(),
        createdBy: 'self'
      };

      // Save into Firestore users collection
      if (db) {
        try {
          await setDoc(doc(db, 'users', uid), { ...patientProfile, demoPassword: null });
        } catch (dbErr) {
          console.warn('Firestore write notice during registration:', dbErr.message);
        }
      }

      // Save to local sandbox users
      const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
      if (!mockUsers.some(u => (u.email || '').toLowerCase() === cleanEmail)) {
        mockUsers.push(patientProfile);
        localStorage.setItem('sh_mock_users', JSON.stringify(mockUsers));
      }

      return {
        ...patientProfile,
        token: userToken
      };

    } catch (err) {
      return rejectWithValue(err.message || 'Patient registration failed.');
    }
  }
);

// 3. Forgot Password Thunk (Firebase Auth)
export const forgotPasswordThunk = createAsyncThunk(
  'auth/forgotPassword',
  async (email, { rejectWithValue }) => {
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      await sendPasswordResetEmail(auth, cleanEmail);
      return `Password reset link sent to ${cleanEmail}.`;
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        return rejectWithValue('No user found with this email address.');
      } else if (err.code === 'auth/invalid-email') {
        return rejectWithValue('Please enter a valid email address.');
      }
      return rejectWithValue(err.message || 'Failed to send password reset email.');
    }
  }
);

// 4. Admin Fetch Hospital Employees Thunk (Strictly Scoped to Active Hospital Tenant)
export const fetchEmployeesThunk = createAsyncThunk(
  'auth/fetchEmployees',
  async (_, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const targetHospitalId =
        state.auth?.user?.hospitalId ||
        state.medicare?.selectedHospital?._id ||
        'hosp_default_1';
      const token = state.auth?.token || (typeof localStorage !== 'undefined' ? localStorage.getItem('sh_token') : null);
      const employees = [];

      // 1. Attempt tenant-scoped backend API staff fetch
      if (token) {
        try {
          const apiRes = await axios.get(`${API_URL}/admin/staff`, {
            headers: {
              Authorization: `Bearer ${token}`,
              'x-hospital-id': targetHospitalId
            }
          });
          if (Array.isArray(apiRes.data)) {
            apiRes.data.forEach((emp) => {
              if (!emp.hospitalId || emp.hospitalId === targetHospitalId) {
                employees.push({ id: emp._id || emp.id, ...emp });
              }
            });
          }
        } catch {
          // Continue with Firestore / local tenant cache
        }
      }

      // 2. Query Cloud Firestore users collection scoped strictly by hospitalId
      if (db) {
        try {
          const querySnap = await getDocs(collection(db, 'users'));
          querySnap.forEach(docSnap => {
            const data = docSnap.data();
            const docHosp = data.hospitalId || 'hosp_default_1';
            if (
              data.role !== 'patient' &&
              docHosp === targetHospitalId &&
              !employees.some((e) => (e.email || '').toLowerCase() === (data.email || '').toLowerCase())
            ) {
              employees.push({ id: docSnap.id, ...data });
            }
          });
        } catch (err) {
          console.warn('Firestore fetch employees fallback:', err.message);
        }
      }

      // 3. Merge locally onboarded employees belonging ONLY to this hospital
      try {
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        mockUsers
          .filter((u) => u.role !== 'patient' && (u.hospitalId || 'hosp_default_1') === targetHospitalId)
          .forEach((loc) => {
            if (!employees.some((e) => (e.email || '').toLowerCase() === (loc.email || '').toLowerCase())) {
              employees.push({ id: loc.id || loc.uid, ...loc });
            }
          });
      } catch {
        // Ignore storage errors
      }

      // 4. Include hospital-matched baseline records for seeded hospitals (never cross-tenant)
      BASELINE_USERS.filter(u => u.role !== 'patient' && (u.hospitalId || 'hosp_default_1') === targetHospitalId).forEach(base => {
        if (!employees.some(e => e.email.toLowerCase() === base.email.toLowerCase())) {
          employees.push({
            id: `usr_${base.employeeId}`,
            uid: `usr_${base.employeeId}`,
            ...base
          });
        }
      });

      return employees;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load employee list');
    }
  }
);

// 5. Admin Onboard Employee (Doctor / Nurse / Staff) Thunk
export const onboardEmployeeThunk = createAsyncThunk(
  'auth/onboardEmployee',
  async (employeeData, { rejectWithValue, getState, dispatch }) => {
    try {
      const state = getState();
      const adminEmail = state.auth.user?.email || 'admin@medicare.com';
      const targetHospitalId =
        employeeData.hospitalId ||
        state.auth.user?.hospitalId ||
        state.medicare?.selectedHospital?._id ||
        'hosp_default_1';
      const cleanEmail = (employeeData.email || '').trim().toLowerCase();
      const cleanEmpId = (employeeData.employeeId || '').trim().toUpperCase();
      const cleanPhone = (employeeData.phoneNumber || '').trim();
      const normPhone = cleanPhone.replace(/\D/g, '');
      const employeeId = cleanEmpId || `${(employeeData.role || 'STF').substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const status = employeeData.status || 'active'; // 'active' | 'approved' | 'pending' | 'disabled'

      // Check existing directory + baseline + local mock users to stop duplicate emails/IDs/phones/credentials
      const existingMockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
      const existingEmployees = state.auth?.employees || [];
      const combinedPool = [...BASELINE_USERS, ...existingEmployees, ...existingMockUsers];

      const dupEmailUser = combinedPool.find((u) => (u.email || '').toLowerCase() === cleanEmail);
      if (dupEmailUser) {
        const storedPass = dupEmailUser.demoPassword || (dupEmailUser.role === 'admin' ? 'admin123' : 'password');
        const samePass = Boolean(employeeData.password && storedPass && employeeData.password === storedPass);
        const popupPayload = buildDuplicateConflictPayload({
          section: 'Admin Staff & Doctor Onboarding',
          field: samePass ? 'Email & Password' : 'Email Address',
          value: cleanEmail,
          message: samePass
            ? `Employee account "${cleanEmail}" with this exact password already exists in the platform.`
            : `Employee email "${cleanEmail}" already exists for ${dupEmailUser.fullName || 'another staff member'}.`
        });
        dispatch(showDuplicatePopup(popupPayload));
        return rejectWithValue(popupPayload.message);
      }

      if (cleanEmpId) {
        const dupIdUser = combinedPool.find(
          (u) =>
            (u.hospitalId || 'hosp_default_1') === targetHospitalId &&
            (u.employeeId || '').trim().toUpperCase() === cleanEmpId
        );
        if (dupIdUser) {
          const popupPayload = buildDuplicateConflictPayload({
            section: 'Admin Staff & Doctor Onboarding',
            field: 'Employee ID',
            value: cleanEmpId,
            message: `Employee ID "${cleanEmpId}" already exists (${dupIdUser.fullName || dupIdUser.email}).`
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        }
      }

      if (normPhone.length >= 6) {
        const dupPhoneUser = combinedPool.find(
          (u) => (u.phoneNumber || '').replace(/\D/g, '') === normPhone
        );
        if (dupPhoneUser) {
          const popupPayload = buildDuplicateConflictPayload({
            section: 'Admin Staff & Doctor Onboarding',
            field: 'Phone Number',
            value: cleanPhone,
            message: `Phone number "${cleanPhone}" is already assigned to ${dupPhoneUser.fullName || dupPhoneUser.email}.`
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        }
      }

      // Also provision staff/nurse account in Backend API so Staff Portal login succeeds
      let backendEmployeeId = null;
      try {
        const authToken = state.auth?.token || localStorage.getItem('sh_token');
        const regRes = await axios.post(
          `${API_URL}/auth/register`,
          {
            email: cleanEmail,
            password: employeeData.password || 'password',
            role: employeeData.role,
            fullName: employeeData.fullName,
            phoneNumber: cleanPhone,
            gender: employeeData.gender || 'Other',
            department: employeeData.department || '',
            specialization: employeeData.specialization || '',
            employeeId,
            hospitalId: targetHospitalId,
            status
          },
          authToken
            ? {
              headers: {
                Authorization: `Bearer ${authToken}`,
                'x-hospital-id': targetHospitalId
              }
            }
            : undefined
        );
        backendEmployeeId = regRes.data?.id || null;
      } catch (apiErr) {
        if (apiErr.response?.status === 409) {
          const dupPayload = extractAxiosDuplicatePayload(apiErr, 'Admin Staff & Doctor Onboarding');
          dispatch(showDuplicatePopup(dupPayload || buildDuplicateConflictPayload({
            section: 'Admin Staff & Doctor Onboarding',
            field: 'Email Address',
            value: cleanEmail,
            message: apiErr.response?.data?.message || `Account "${cleanEmail}" already exists.`
          })));
          return rejectWithValue(apiErr.response?.data?.message || 'Duplicate staff account');
        }
        console.warn('Backend employee registration notice:', apiErr.message);
      }

      // Pre-provision account in Firebase Auth if temporary password is provided
      let tempUid = backendEmployeeId || `emp_${Date.now()}`;
      if (employeeData.password) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, cleanEmail, employeeData.password);
          tempUid = cred.user.uid;
        } catch (fbErr) {
          if (fbErr.code === 'auth/email-already-in-use') {
            const popupPayload = buildDuplicateConflictPayload({
              section: 'Admin Staff & Doctor Onboarding',
              field: 'Email & Password',
              value: cleanEmail,
              message: `Login credentials for "${cleanEmail}" already exist in Firebase Auth.`
            });
            dispatch(showDuplicatePopup(popupPayload));
            return rejectWithValue(popupPayload.message);
          }
          console.log('Firebase user provisioning info:', fbErr.message);
        }
      }

      const newRecord = {
        uid: tempUid,
        id: tempUid,
        hospitalId: targetHospitalId,
        email: cleanEmail,
        fullName: employeeData.fullName,
        role: employeeData.role,
        status: status,
        department: employeeData.department || '',
        specialization: employeeData.specialization || '',
        employeeId: employeeId,
        phoneNumber: cleanPhone,
        gender: employeeData.gender || 'Male',
        bio: employeeData.bio || '',
        fees: employeeData.fees || (employeeData.role === 'doctor' ? 150 : 0),
        image: employeeData.image || (employeeData.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg'),
        availableDays: employeeData.availableDays || ['Monday', 'Wednesday', 'Friday'],
        availableSlots: employeeData.availableSlots || ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'],
        demoPassword: employeeData.password || 'password123',
        createdAt: new Date().toISOString(),
        createdBy: adminEmail
      };

      // Save into Firestore users collection
      if (db) {
        try {
          await setDoc(doc(db, 'users', tempUid), { ...newRecord, demoPassword: null });
          // If role is doctor, also add to doctors collection scoped by hospitalId
          if (employeeData.role === 'doctor') {
            await setDoc(doc(db, 'doctors', tempUid), {
              _id: tempUid,
              hospitalId: targetHospitalId,
              name: employeeData.fullName,
              specialty: employeeData.specialization || employeeData.department || 'General Medicine',
              gender: employeeData.gender || 'Male',
              email: cleanEmail,
              fees: employeeData.fees || 150,
              image: newRecord.image,
              status: status,
              rating: 4.9,
              reviewsCount: 1,
              successRate: '98%',
              availableDays: newRecord.availableDays,
              availableSlots: newRecord.availableSlots
            });
          }
        } catch (dbErr) {
          console.warn('Firestore employee creation notice:', dbErr.message);
        }
      }

      // Save to local storage for offline fallback without overwriting distinct records
      existingMockUsers.push(newRecord);
      localStorage.setItem('sh_mock_users', JSON.stringify(existingMockUsers));

      return newRecord;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to onboard employee.');
    }
  }
);

// 6. Admin Update Employee Account Status (Approve / Activate / Deactivate) Thunk
export const updateEmployeeStatusThunk = createAsyncThunk(
  'auth/updateEmployeeStatus',
  async ({ employeeId, email, newStatus }, { rejectWithValue }) => {
    try {
      const cleanEmail = (email || '').toLowerCase();

      // Update in Firestore
      if (db) {
        try {
          if (employeeId && !employeeId.startsWith('usr_')) {
            const userRef = doc(db, 'users', employeeId);
            await updateDoc(userRef, { status: newStatus });
          } else {
            const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
            const querySnap = await getDocs(q);
            querySnap.forEach(async (d) => {
              await updateDoc(d.ref, { status: newStatus });
            });
          }
        } catch (err) {
          console.warn('Firestore status update notice:', err.message);
        }
      }

      // Update in local storage
      const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
      const updated = mockUsers.map(u => {
        if (u.email.toLowerCase() === cleanEmail || u.id === employeeId || u.uid === employeeId) {
          return { ...u, status: newStatus };
        }
        return u;
      });
      localStorage.setItem('sh_mock_users', JSON.stringify(updated));

      // Keep local doctor directory status synchronized
      const storedDocs = localStorage.getItem('sh_doctors');
      if (storedDocs) {
        const parsedDocs = JSON.parse(storedDocs);
        const syncedDocs = parsedDocs.map((d) =>
          (cleanEmail && (d.email || '').toLowerCase() === cleanEmail) || d._id === employeeId || d.id === employeeId
            ? { ...d, status: newStatus }
            : d
        );
        localStorage.setItem('sh_doctors', JSON.stringify(syncedDocs));
      }

      return { employeeId, email: cleanEmail, newStatus };
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update employee status.');
    }
  }
);

// 7. Admin Delete / Remove Employee Thunk
export const deleteEmployeeThunk = createAsyncThunk(
  'auth/deleteEmployee',
  async ({ employeeId, email }, { rejectWithValue }) => {
    try {
      const cleanEmail = (email || '').toLowerCase();

      // Remove from Firestore
      if (db) {
        try {
          if (employeeId && !employeeId.startsWith('usr_')) {
            await deleteDoc(doc(db, 'users', employeeId));
            await deleteDoc(doc(db, 'doctors', employeeId)).catch(() => { });
          }
          const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
          const querySnap = await getDocs(q);
          querySnap.forEach(async (d) => {
            await deleteDoc(d.ref);
          });
        } catch (err) {
          console.warn('Firestore employee deletion notice:', err.message);
        }
      }

      // Remove from local storage
      const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
      const filtered = mockUsers.filter(u => u.email.toLowerCase() !== cleanEmail && u.id !== employeeId && u.uid !== employeeId);
      localStorage.setItem('sh_mock_users', JSON.stringify(filtered));

      // Remove matching doctor profile from local doctor cache if deleted
      const storedDocs = localStorage.getItem('sh_doctors');
      if (storedDocs) {
        const parsedDocs = JSON.parse(storedDocs);
        const filteredDocs = parsedDocs.filter(
          (d) => !(
            (cleanEmail && (d.email || '').toLowerCase() === cleanEmail) ||
            d._id === employeeId ||
            d.id === employeeId
          )
        );
        localStorage.setItem('sh_doctors', JSON.stringify(filteredDocs));
      }

      return { employeeId, email: cleanEmail };
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to delete employee.');
    }
  }
);

// WebAuthn Passkey Sign-In (Zero biometric data stored; challenge-signed public key assertion)
export const loginWithPasskeyThunk = createAsyncThunk(
  'auth/loginWithPasskey',
  async ({ email, assertion }, { rejectWithValue }) => {
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const { data } = await axios.post(`${API_URL}/auth/webauthn/auth-verify`, {
        email: cleanEmail,
        ...assertion
      });
      if (!data?.token) {
        return rejectWithValue('Passkey verification did not return a valid session token.');
      }
      return data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || 'Passkey sign-in failed.');
    }
  }
);

// OAuth Providers
export const loginWithGoogleThunk = createAsyncThunk(
  'auth/loginWithGoogle',
  async (targetRole = 'patient', { rejectWithValue }) => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;

      const userProfile = await syncFirestoreUser(firebaseUser.uid, firebaseUser.email, {
        fullName: firebaseUser.displayName || 'Google User',
        role: targetRole,
        status: 'active'
      });

      const token = await firebaseUser.getIdToken();
      return {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        role: userProfile.role || targetRole,
        status: userProfile.status || 'active',
        fullName: userProfile.fullName || firebaseUser.displayName,
        token
      };
    } catch (error) {
      if (error.code === 'auth/popup-closed-by-user') {
        return rejectWithValue('Sign-in popup was closed.');
      }
      return rejectWithValue(error.message || 'Google sign in failed');
    }
  }
);

export const loginWithFacebookThunk = createAsyncThunk(
  'auth/loginWithFacebook',
  async (targetRole = 'patient', { rejectWithValue }) => {
    try {
      const provider = new FacebookAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;
      const userProfile = await syncFirestoreUser(firebaseUser.uid, firebaseUser.email || `${firebaseUser.uid}@facebook.com`, {
        fullName: firebaseUser.displayName || 'Facebook User',
        role: targetRole,
        status: 'active'
      });
      const token = await firebaseUser.getIdToken();
      return {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        email: firebaseUser.email || `${firebaseUser.uid}@facebook.com`,
        role: userProfile.role || targetRole,
        status: userProfile.status || 'active',
        fullName: userProfile.fullName || firebaseUser.displayName,
        token
      };
    } catch (error) {
      return rejectWithValue(error.message || 'Facebook sign in failed');
    }
  }
);

export const loginWithAppleThunk = createAsyncThunk(
  'auth/loginWithApple',
  async (targetRole = 'patient', { rejectWithValue }) => {
    try {
      const provider = new OAuthProvider('apple.com');
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;
      const userProfile = await syncFirestoreUser(firebaseUser.uid, firebaseUser.email || `${firebaseUser.uid}@apple.com`, {
        fullName: firebaseUser.displayName || 'Apple User',
        role: targetRole,
        status: 'active'
      });
      const token = await firebaseUser.getIdToken();
      return {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        email: firebaseUser.email || `${firebaseUser.uid}@apple.com`,
        role: userProfile.role || targetRole,
        status: userProfile.status || 'active',
        fullName: userProfile.fullName || firebaseUser.displayName,
        token
      };
    } catch (error) {
      return rejectWithValue(error.message || 'Apple sign in failed');
    }
  }
);

export const handleRedirectResultThunk = createAsyncThunk(
  'auth/handleRedirectResult',
  async (_, { rejectWithValue }) => {
    try {
      const userCredential = await getRedirectResult(auth);
      if (!userCredential) return null;
      const firebaseUser = userCredential.user;
      const targetRole = localStorage.getItem('oauth_target_role') || 'patient';
      localStorage.removeItem('oauth_target_role');

      const userProfile = await syncFirestoreUser(firebaseUser.uid, firebaseUser.email, {
        fullName: firebaseUser.displayName || 'OAuth User',
        role: targetRole,
        status: 'active'
      });

      const token = await firebaseUser.getIdToken();
      return {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        role: userProfile.role || targetRole,
        status: userProfile.status || 'active',
        fullName: userProfile.fullName || firebaseUser.displayName,
        token
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ==========================================
// AUTH SLICE
// ==========================================
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.role = null;
      state.status = null;
      state.isAuthenticated = false;
      state.employees = [];
      state.error = null;
      localStorage.removeItem('sh_user');
      localStorage.removeItem('sh_token');
      signOut(auth).catch(err => console.error('Firebase signout failed:', err));
    },
    clearError: (state) => {
      state.error = null;
    },
    updateAuthUser: (state, action) => {
      if (!state.user) return;
      state.user = {
        ...state.user,
        ...action.payload
      };
      try {
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        const mockUsersRaw = localStorage.getItem('sh_mock_users');
        if (mockUsersRaw && state.user.email) {
          const mockUsers = JSON.parse(mockUsersRaw);
          if (Array.isArray(mockUsers)) {
            const targetEmail = state.user.email.toLowerCase();
            const updatedMockUsers = mockUsers.map((u) =>
              (u.email || '').toLowerCase() === targetEmail ? { ...u, ...action.payload } : u
            );
            localStorage.setItem('sh_mock_users', JSON.stringify(updatedMockUsers));
          }
        }
      } catch {
        // Safe fallback in restricted browsers
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Super Admin Login
      .addCase(superAdminLoginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(superAdminLoginThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = 'PLATFORM_SUPER_ADMIN';
        state.status = 'active';
        state.user = action.payload.user;
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(superAdminLoginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Login
      .addCase(loginUserThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUserThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.status = action.payload.status;
        state.user = {
          id: action.payload.id,
          uid: action.payload.uid,
          email: action.payload.email,
          fullName: action.payload.fullName,
          phoneNumber: action.payload.phoneNumber || '',
          gender: action.payload.gender || 'Other',
          role: action.payload.role,
          hospitalId: action.payload.hospitalId,
          globalPatientId: action.payload.globalPatientId || null,
          status: action.payload.status,
          department: action.payload.department,
          specialization: action.payload.specialization,
          employeeId: action.payload.employeeId,
          avatarUrl: action.payload.avatarUrl || '',
          profilePhoto: action.payload.profilePhoto || action.payload.avatarUrl || '',
          preferences: action.payload.preferences || {},
          twoFactorEnabled: Boolean(action.payload.twoFactorEnabled)
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(loginUserThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload === '2FA_REQUIRED' ? null : action.payload;
      })

      // WebAuthn Passkey Login
      .addCase(loginWithPasskeyThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginWithPasskeyThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.status = action.payload.status;
        state.user = {
          id: action.payload.id,
          uid: action.payload.id,
          email: action.payload.email,
          fullName: action.payload.fullName,
          phoneNumber: action.payload.phoneNumber || '',
          gender: action.payload.gender || 'Other',
          role: action.payload.role,
          hospitalId: action.payload.hospitalId,
          globalPatientId: action.payload.globalPatientId || null,
          status: action.payload.status,
          department: action.payload.department || '',
          specialization: action.payload.specialization || '',
          employeeId: action.payload.employeeId || '',
          avatarUrl: action.payload.avatarUrl || '',
          profilePhoto: action.payload.avatarUrl || '',
          preferences: action.payload.preferences || {},
          twoFactorEnabled: true
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(loginWithPasskeyThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Register
      .addCase(registerUserThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUserThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.status = action.payload.status;
        state.user = {
          id: action.payload.id,
          uid: action.payload.uid,
          email: action.payload.email,
          fullName: action.payload.fullName,
          role: action.payload.role,
          status: action.payload.status,
          employeeId: action.payload.employeeId
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(registerUserThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Fetch Employees
      .addCase(fetchEmployeesThunk.fulfilled, (state, action) => {
        state.employees = action.payload;
      })

      // Onboard Employee
      .addCase(onboardEmployeeThunk.fulfilled, (state, action) => {
        state.employees.unshift(action.payload);
      })

      // Update Employee Status
      .addCase(updateEmployeeStatusThunk.fulfilled, (state, action) => {
        const { employeeId, email, newStatus } = action.payload;
        state.employees = state.employees.map(emp => {
          if (emp.email.toLowerCase() === email || emp.id === employeeId || emp.uid === employeeId) {
            return { ...emp, status: newStatus };
          }
          return emp;
        });
      })

      // Delete Employee
      .addCase(deleteEmployeeThunk.fulfilled, (state, action) => {
        const { employeeId, email } = action.payload;
        state.employees = state.employees.filter(emp => emp.email.toLowerCase() !== email && emp.id !== employeeId && emp.uid !== employeeId);
      })
      // OAuth Providers
      .addCase(loginWithGoogleThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.status = action.payload.status;
        state.user = action.payload;
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(loginWithGoogleThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { logout, clearError, updateAuthUser } = authSlice.actions;
export default authSlice.reducer;
