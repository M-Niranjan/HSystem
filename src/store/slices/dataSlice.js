import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { getApiUrl } from '../../utils/api';

const API_URL = getApiUrl();

const getAuthHeaders = () => {
  const token = localStorage.getItem('sh_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };
};

const initialState = {
  adminStats: null,
  staff: [],
  doctorDashboard: { appointments: [], totalAppointments: 0, completedAppointments: 0, totalEarnings: 0 },
  patientDashboard: { appointments: [], prescriptions: [], labReports: [] },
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

export const { clearBookingState, clearDataError } = dataSlice.actions;
export default dataSlice.reducer;
