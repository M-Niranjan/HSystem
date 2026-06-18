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
  // Navigation / Custom Router State
  currentView: 'patient-home', // patient-home, doctor-profile, diagnostics, my-appointments, doctor-dashboard, admin-panel
  selectedDoctorId: null,
  selectedServiceId: null,

  doctors: [],
  services: [],
  appointments: [],
  adminStats: null,
  loading: false,
  error: null,
  bookingSuccess: false,
  toast: null
};

// --- ASYNC THUNKS ---

export const fetchDoctorsThunk = createAsyncThunk(
  'medicare/fetchDoctors',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/doctors`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch doctors list');
    }
  }
);

export const onboardDoctorThunk = createAsyncThunk(
  'medicare/onboardDoctor',
  async (docData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/doctors/onboard`, docData, getAuthHeaders());
      dispatch(fetchDoctorsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Doctor onboarding failed');
    }
  }
);

export const pruneDoctorThunk = createAsyncThunk(
  'medicare/pruneDoctor',
  async (docId, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.delete(`${API_URL}/doctors/${docId}`, getAuthHeaders());
      dispatch(fetchDoctorsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Pruning doctor profile failed');
    }
  }
);

export const updateDoctorScheduleThunk = createAsyncThunk(
  'medicare/updateDoctorSchedule',
  async ({ id, availableDays, availableSlots }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/doctors/schedule/${id}`, { availableDays, availableSlots }, getAuthHeaders());
      dispatch(fetchDoctorsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Updating doctor schedule failed');
    }
  }
);

export const updateDoctorFeesThunk = createAsyncThunk(
  'medicare/updateDoctorFees',
  async ({ id, fees }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/doctors/fees/${id}`, { fees }, getAuthHeaders());
      dispatch(fetchDoctorsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Updating doctor fees failed');
    }
  }
);

export const fetchServicesThunk = createAsyncThunk(
  'medicare/fetchServices',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/services`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch diagnostic services');
    }
  }
);

export const onboardServiceThunk = createAsyncThunk(
  'medicare/onboardService',
  async (servData, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.post(`${API_URL}/services/onboard`, servData, getAuthHeaders());
      dispatch(fetchServicesThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Diagnostic service onboarding failed');
    }
  }
);

export const fetchPatientAppointmentsThunk = createAsyncThunk(
  'medicare/fetchPatientAppointments',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/appointments/patient`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load patient appointments');
    }
  }
);

export const fetchDoctorAppointmentsThunk = createAsyncThunk(
  'medicare/fetchDoctorAppointments',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/appointments/doctor`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load doctor visit queue');
    }
  }
);

export const bookMedicareAppointmentThunk = createAsyncThunk(
  'medicare/bookAppointment',
  async (appData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/appointments/book`, appData, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Overlapping timeslot. Schedule already reserved.');
    }
  }
);

export const updateAppointmentStatusThunk = createAsyncThunk(
  'medicare/updateStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const response = await axios.put(`${API_URL}/appointments/status/${id}`, { status }, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update status');
    }
  }
);

export const fetchMedicareAdminStatsThunk = createAsyncThunk(
  'medicare/fetchAdminStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/admin/stats`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load admin metrics');
    }
  }
);

// --- SLICE CONFIG ---
const medicareSlice = createSlice({
  name: 'medicare',
  initialState,
  reducers: {
    setView: (state, action) => {
      state.currentView = action.payload;
    },
    viewDoctorProfile: (state, action) => {
      state.selectedDoctorId = action.payload;
      state.currentView = 'doctor-profile';
    },
    viewServiceDetails: (state, action) => {
      state.selectedServiceId = action.payload;
      state.currentView = 'diagnostics';
    },
    clearBookingState: (state) => {
      state.bookingSuccess = false;
    },
    clearMedicareError: (state) => {
      state.error = null;
    },
    setToast: (state, action) => {
      state.toast = action.payload;
    },
    clearToast: (state) => {
      state.toast = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDoctorsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.doctors = action.payload;
      })
      .addCase(fetchServicesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.services = action.payload;
      })
      .addCase(fetchPatientAppointmentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.appointments = action.payload;
      })
      .addCase(fetchDoctorAppointmentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.appointments = action.payload;
      })
      .addCase(bookMedicareAppointmentThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.bookingSuccess = true;
        state.appointments.unshift(action.payload);
      })
      .addCase(updateAppointmentStatusThunk.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload;
        state.appointments = state.appointments.map(a => 
          (a._id === updated._id || a.id === updated.id) ? updated : a
        );
        if (state.adminStats && state.adminStats.appointments) {
          state.adminStats.appointments = state.adminStats.appointments.map(a => 
            (a._id === updated._id || a.id === updated.id) ? updated : a
          );
        }
      })
      .addCase(fetchMedicareAdminStatsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.adminStats = action.payload;
      })
      .addMatcher(
        (action) => action.type.startsWith('medicare/') && action.type.endsWith('/pending'),
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )
      .addMatcher(
        (action) => action.type.startsWith('medicare/') && action.type.endsWith('/rejected'),
        (state, action) => {
          state.loading = false;
          state.error = action.payload || 'API query error occurred';
        }
      );
  }
});

export const { 
  setView, 
  viewDoctorProfile, 
  viewServiceDetails, 
  clearBookingState, 
  clearMedicareError,
  setToast,
  clearToast
} = medicareSlice.actions;

export const triggerToast = (message, type = 'success') => (dispatch) => {
  dispatch(setToast({ message, type }));
  setTimeout(() => {
    dispatch(clearToast());
  }, 4500);
};

export default medicareSlice.reducer;
