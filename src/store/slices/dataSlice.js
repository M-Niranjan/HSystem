import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { getApiUrl } from '../../utils/api';
import { showDuplicatePopup } from './medicareSlice';
import { extractAxiosDuplicatePayload } from '../../utils/duplicatePopup';

const API_URL = getApiUrl();

const getAuthHeaders = (explicitHospitalId) => {
  const token = localStorage.getItem('sh_token');
  let hospitalId = explicitHospitalId;
  if (!hospitalId) {
    try {
      const rawUser = localStorage.getItem('sh_user');
      const parsedUser = rawUser ? JSON.parse(rawUser) : null;
      const rawHosp = localStorage.getItem('sh_selected_hospital');
      const parsedHosp = rawHosp ? JSON.parse(rawHosp) : null;
      hospitalId = parsedUser?.hospitalId || parsedHosp?._id || '';
    } catch {
      hospitalId = '';
    }
  }
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      ...(hospitalId ? { 'x-hospital-id': hospitalId } : {})
    }
  };
};

const initialState = {
  adminStats: null,
  staff: [],
  doctorDashboard: { appointments: [], totalAppointments: 0, completedAppointments: 0, totalEarnings: 0 },
  patientDashboard: { appointments: [], prescriptions: [], labReports: [] },
  unifiedDashboard: null,
  globalProfile: null,
  linkedHospitals: [],
  crossHospitalRecords: null,
  searchedPatient: null,
  receptionistStats: { occupiedBeds: 0, availableBeds: 0, totalAppointments: 0 },
  pharmacyMeds: [],
  labReports: [],
  emergencyData: { cases: [], ambulances: [] },
  beds: [],
  loading: false,
  error: null,
  bookingSuccess: false
};

// --- ASYNC THUNKS ---

// Admin Thunks
export const fetchAdminStatsThunk = createAsyncThunk(
  'data/fetchAdminStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/admin/stats`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch admin statistics');
    }
  }
);

export const fetchStaffThunk = createAsyncThunk(
  'data/fetchStaff',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/admin/staff`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch staff directory');
    }
  }
);

export const onboardStaffThunk = createAsyncThunk(
  'data/onboardStaff',
  async (staffData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/register`, staffData, getAuthHeaders());
      dispatch(fetchStaffThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Staff onboarding failed');
    }
  }
);

export const pruneStaffThunk = createAsyncThunk(
  'data/pruneStaff',
  async (staffId, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.delete(`${API_URL}/admin/staff/${staffId}`, getAuthHeaders());
      dispatch(fetchStaffThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Staff deletion failed');
    }
  }
);

// Doctor Thunks
export const fetchDoctorDashboardThunk = createAsyncThunk(
  'data/fetchDoctorDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/doctor/dashboard`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load doctor statistics');
    }
  }
);

export const addPrescriptionThunk = createAsyncThunk(
  'data/addPrescription',
  async (prescriptionData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/doctor/prescription`, prescriptionData, getAuthHeaders());
      dispatch(fetchDoctorDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Prescription creation failed');
    }
  }
);

export const requestLabTestThunk = createAsyncThunk(
  'data/requestLabTest',
  async (testRequest, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/doctor/lab-request`, testRequest, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Laboratory requisition failed');
    }
  }
);

// Patient Thunks
export const fetchPatientDashboardThunk = createAsyncThunk(
  'data/fetchPatientDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/patient/dashboard`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch patient history');
    }
  }
);

export const bookAppointmentThunk = createAsyncThunk(
  'data/bookAppointment',
  async (appointmentData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/patient/book`, appointmentData, getAuthHeaders());
      dispatch(fetchPatientDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Double booking overlapping time slot');
    }
  }
);

export const cancelAppointmentThunk = createAsyncThunk(
  'data/cancelAppointment',
  async (appId, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/patient/cancel/${appId}`, {}, getAuthHeaders());
      dispatch(fetchPatientDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Cancellation request rejected');
    }
  }
);

// Unified Patient & Cross-Hospital Health Record Thunks
export const fetchUnifiedPatientDashboardThunk = createAsyncThunk(
  'data/fetchUnifiedPatientDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/patient/unified-dashboard`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch unified health records');
    }
  }
);

export const fetchGlobalPatientProfileThunk = createAsyncThunk(
  'data/fetchGlobalPatientProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/patient/global-profile`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch global patient profile');
    }
  }
);

export const updateGlobalPatientProfileThunk = createAsyncThunk(
  'data/updateGlobalPatientProfile',
  async (profileData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/patient/global-profile`, profileData, getAuthHeaders());
      dispatch(fetchUnifiedPatientDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update profile');
    }
  }
);

export const fetchLinkedHospitalsThunk = createAsyncThunk(
  'data/fetchLinkedHospitals',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/patient/linked-hospitals`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load linked hospitals');
    }
  }
);

export const linkHospitalThunk = createAsyncThunk(
  'data/linkHospital',
  async (linkData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/patient/link-hospital`, linkData, getAuthHeaders());
      dispatch(fetchUnifiedPatientDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to link hospital');
    }
  }
);

export const requestCrossHospitalConsentThunk = createAsyncThunk(
  'data/requestCrossHospitalConsent',
  async (consentData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/consent/request`, consentData, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Access request failed');
    }
  }
);

export const respondToConsentThunk = createAsyncThunk(
  'data/respondToConsent',
  async ({ id, consentStatus, permittedRecordCategories, permittedRecordIds, expiresInDays, rejectionReason }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/consent/respond/${id}`, {
        consentStatus,
        permittedRecordCategories,
        permittedRecordIds,
        expiresInDays,
        rejectionReason
      }, getAuthHeaders());
      dispatch(fetchUnifiedPatientDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Consent response failed');
    }
  }
);

export const revokeConsentThunk = createAsyncThunk(
  'data/revokeConsent',
  async (id, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/consent/revoke/${id}`, {}, getAuthHeaders());
      dispatch(fetchUnifiedPatientDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Revocation failed');
    }
  }
);

export const emergencyOverrideAccessThunk = createAsyncThunk(
  'data/emergencyOverrideAccess',
  async ({ globalPatientId, emergencyJustification }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/consent/emergency-override`, {
        globalPatientId,
        emergencyJustification
      }, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Emergency override request failed');
    }
  }
);

export const fetchDoctorCrossHospitalRecordsThunk = createAsyncThunk(
  'data/fetchDoctorCrossHospitalRecords',
  async (globalPatientId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/doctor/patient-cross-records/${globalPatientId}`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Cross-hospital access denied');
    }
  }
);

export const searchGlobalPatientThunk = createAsyncThunk(
  'data/searchGlobalPatient',
  async (searchCriteria, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/hospital/search-patient`, searchCriteria, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Patient not found');
    }
  }
);

export const hospitalLinkPatientThunk = createAsyncThunk(
  'data/hospitalLinkPatient',
  async ({ globalPatientId, notes }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/hospital/link-patient`, { globalPatientId, notes }, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Linking patient failed');
    }
  }
);

// Receptionist Thunks
export const fetchReceptionistStatsThunk = createAsyncThunk(
  'data/fetchReceptionistStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/receptionist/stats`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch receptionist metrics');
    }
  }
);

export const checkInPatientThunk = createAsyncThunk(
  'data/checkInPatient',
  async (checkInData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/receptionist/check-in`, checkInData, getAuthHeaders());
      dispatch(fetchBedsThunk());
      dispatch(fetchReceptionistStatsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Patient room check-in failed');
    }
  }
);

export const checkOutPatientThunk = createAsyncThunk(
  'data/checkOutPatient',
  async (bedId, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/receptionist/check-out`, { bedId }, getAuthHeaders());
      dispatch(fetchBedsThunk());
      dispatch(fetchReceptionistStatsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Patient room checkout failed');
    }
  }
);

// Pharmacy Thunks
export const fetchMedicinesThunk = createAsyncThunk(
  'data/fetchMedicines',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/pharmacy/medicines`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to pull medicine stock');
    }
  }
);

export const updateMedicineStockThunk = createAsyncThunk(
  'data/updateMedicineStock',
  async ({ id, stockQuantity }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/pharmacy/stock/${id}`, { stockQuantity }, getAuthHeaders());
      dispatch(fetchMedicinesThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Stock quantity update failed');
    }
  }
);

export const addMedicineStockThunk = createAsyncThunk(
  'data/addMedicineStock',
  async (medData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/pharmacy/add`, medData, getAuthHeaders());
      dispatch(fetchMedicinesThunk());
      return response.data;
    } catch (error) {
      const dupPayload = extractAxiosDuplicatePayload(error, 'Pharmacy Inventory');
      if (dupPayload) {
        dispatch(showDuplicatePopup(dupPayload));
      }
      return rejectWithValue(error.response?.data?.message || 'Medicine registration failed');
    }
  }
);

// Lab Thunks
export const fetchLabReportsThunk = createAsyncThunk(
  'data/fetchLabReports',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/lab/reports`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch diagnostic tests');
    }
  }
);

export const uploadLabResultThunk = createAsyncThunk(
  'data/uploadLabResult',
  async ({ id, results }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/lab/report/${id}`, { results }, getAuthHeaders());
      dispatch(fetchLabReportsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to submit test findings');
    }
  }
);

// Emergency Thunks
export const fetchEmergencyDashboardThunk = createAsyncThunk(
  'data/fetchEmergencyDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/emergency/dashboard`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch emergency console');
    }
  }
);

export const createEmergencyCaseThunk = createAsyncThunk(
  'data/createEmergencyCase',
  async (caseData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/emergency/case`, caseData, getAuthHeaders());
      dispatch(fetchEmergencyDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Emergency case creation failed');
    }
  }
);

export const updateAmbulanceStatusThunk = createAsyncThunk(
  'data/updateAmbulanceStatus',
  async ({ id, status }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/emergency/ambulance/${id}`, { status }, getAuthHeaders());
      dispatch(fetchEmergencyDashboardThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update vehicle status');
    }
  }
);

// Bed Rooms Thunks
export const fetchBedsThunk = createAsyncThunk(
  'data/fetchBeds',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/beds`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load beds directory');
    }
  }
);

// --- SLICE CONFIG ---
const dataSlice = createSlice({
  name: 'data',
  initialState,
  reducers: {
    clearBookingState: (state) => {
      state.bookingSuccess = false;
    },
    clearDataError: (state) => {
      state.error = null;
    },
    patchPatientOverview: (state, action) => {
      const updates = action.payload || {};
      state.globalProfile = {
        ...(state.globalProfile || {}),
        ...updates
      };
      if (state.unifiedDashboard) {
        state.unifiedDashboard = {
          ...state.unifiedDashboard,
          overview: {
            ...(state.unifiedDashboard.overview || {}),
            ...updates
          }
        };
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Admin Fulfilled
      .addCase(fetchAdminStatsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.adminStats = action.payload;
      })
      .addCase(fetchStaffThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.staff = action.payload;
      })
      
      // Doctor Fulfilled
      .addCase(fetchDoctorDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.doctorDashboard = action.payload;
      })
      
      // Patient Fulfilled
      .addCase(fetchPatientDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.patientDashboard = action.payload;
      })
      .addCase(fetchUnifiedPatientDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.unifiedDashboard = action.payload;
      })
      .addCase(fetchGlobalPatientProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.globalProfile = action.payload;
      })
      .addCase(updateGlobalPatientProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          state.globalProfile = action.payload;
          if (state.unifiedDashboard?.overview) {
            state.unifiedDashboard.overview = {
              ...state.unifiedDashboard.overview,
              ...action.payload
            };
          }
        }
      })
      .addCase(fetchLinkedHospitalsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.linkedHospitals = action.payload;
      })
      .addCase(fetchDoctorCrossHospitalRecordsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.crossHospitalRecords = action.payload;
      })
      .addCase(searchGlobalPatientThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.searchedPatient = action.payload;
      })
      .addCase(bookAppointmentThunk.fulfilled, (state) => {
        state.loading = false;
        state.bookingSuccess = true;
      })
      
      // Receptionist Fulfilled
      .addCase(fetchReceptionistStatsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.receptionistStats = action.payload;
      })
      
      // Pharmacy Fulfilled
      .addCase(fetchMedicinesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.pharmacyMeds = action.payload;
      })
      
      // Lab Fulfilled
      .addCase(fetchLabReportsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.labReports = action.payload;
      })
      
      // Emergency Fulfilled
      .addCase(fetchEmergencyDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.emergencyData = action.payload;
      })
      
      // Beds Fulfilled
      .addCase(fetchBedsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.beds = action.payload;
      })

      // Clear tenant-scoped data immediately on logout
      .addCase('auth/logout', (state) => {
        state.adminStats = null;
        state.staff = [];
        state.doctorDashboard = { appointments: [], totalAppointments: 0, completedAppointments: 0, totalEarnings: 0 };
        state.patientDashboard = { appointments: [], prescriptions: [], labReports: [] };
        state.unifiedDashboard = null;
        state.globalProfile = null;
        state.linkedHospitals = [];
        state.crossHospitalRecords = null;
        state.searchedPatient = null;
        state.receptionistStats = { occupiedBeds: 0, availableBeds: 0, totalAppointments: 0 };
        state.pharmacyMeds = [];
        state.labReports = [];
        state.emergencyData = { cases: [], ambulances: [] };
        state.beds = [];
      })

      // General Pending/Rejected matchers (Must be registered AFTER all addCase calls)
      .addMatcher(
        (action) => action.type.endsWith('/pending'),
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )
      .addMatcher(
        (action) => action.type.endsWith('/rejected'),
        (state, action) => {
          state.loading = false;
          state.error = action.payload || 'An unexpected API error occurred';
        }
      );
  }
});

export const { clearBookingState, clearDataError, patchPatientOverview } = dataSlice.actions;
export default dataSlice.reducer;
