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
  kpis: {
    totalHospitals: 0,
    activeHospitals: 0,
    pendingHospitals: 0,
    suspendedHospitals: 0,
    rejectedHospitals: 0,
    totalUsers: 0,
    totalDoctors: 0,
    totalPatients: 0,
    monthlyRevenue: 0,
    annualProjectedRevenue: 0
  },
  dashboardStats: null,
  filterStatus: 'ALL',
  searchTerm: '',
  hospitals: [],
  total: 0,
  page: 1,
  pages: 1,
  selectedHospitalDetails: null,
  subscriptionStats: [],
  subscriptionPlans: [],
  recentRegistrations: [],
  activityLogs: [],
  loading: false,
  actionLoading: false,
  error: null,
  actionSuccess: null
};

// 1. Fetch Platform KPI Dashboard
export const fetchPlatformDashboardThunk = createAsyncThunk(
  'platform/fetchDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/platform/dashboard`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load platform dashboard');
    }
  }
);

// 2. Fetch Hospitals Directory with Filters
export const fetchHospitalsThunk = createAsyncThunk(
  'platform/fetchHospitals',
  async ({ status = 'ALL', search = '', page = 1 } = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/platform/hospitals`, {
        ...getAuthHeaders(),
        params: { status, search, page }
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load hospitals list');
    }
  }
);

// 3. Fetch Specific Hospital Dossier
export const fetchHospitalByIdThunk = createAsyncThunk(
  'platform/fetchHospitalById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/platform/hospitals/${id}`, getAuthHeaders());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load hospital details');
    }
  }
);

// 4. Approve Hospital Registration
export const approveHospitalThunk = createAsyncThunk(
  'platform/approveHospital',
  async (id, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/platform/hospitals/${id}/approve`, {}, getAuthHeaders());
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to approve hospital');
    }
  }
);

// 5. Reject Hospital Registration
export const rejectHospitalThunk = createAsyncThunk(
  'platform/rejectHospital',
  async ({ id, reason }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/platform/hospitals/${id}/reject`, { reason }, getAuthHeaders());
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to reject hospital');
    }
  }
);

// 6. Update Hospital Status (Activate / Suspend)
export const updateHospitalStatusThunk = createAsyncThunk(
  'platform/updateStatus',
  async ({ id, status, reason }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/platform/hospitals/${id}/status`, { status, reason }, getAuthHeaders());
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update hospital status');
    }
  }
);

// 7. Fetch Subscription Plans
export const fetchSubscriptionPlansThunk = createAsyncThunk(
  'platform/fetchPlans',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/platform/subscriptions`, getAuthHeaders());
      return response.data.plans;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load subscription plans');
    }
  }
);

// 8. Update Hospital Subscription
export const updateHospitalSubscriptionThunk = createAsyncThunk(
  'platform/updateSubscription',
  async ({ id, plan, subscriptionPlan, subscriptionStatus, durationMonths }, { rejectWithValue, dispatch }) => {
    try {
      const response = await axios.put(`${API_URL}/platform/hospitals/${id}/subscription`, {
        subscriptionPlan: plan || subscriptionPlan,
        subscriptionStatus,
        durationMonths
      }, getAuthHeaders());
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update subscription');
    }
  }
);

// Compatibility Export
export const fetchPlatformHospitalsThunk = fetchHospitalsThunk;

const platformSlice = createSlice({
  name: 'platform',
  initialState,
  reducers: {
    clearPlatformError: (state) => {
      state.error = null;
    },
    clearActionSuccess: (state) => {
      state.actionSuccess = null;
    },
    setSelectedHospitalDetails: (state, action) => {
      state.selectedHospitalDetails = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
    setSearchTerm: (state, action) => {
      state.searchTerm = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      // Dashboard
      .addCase(fetchPlatformDashboardThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPlatformDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.kpis = action.payload.kpis;
        state.dashboardStats = {
          totalHospitals: action.payload.kpis?.totalHospitals,
          activeHospitals: action.payload.kpis?.activeHospitals,
          pendingHospitals: action.payload.kpis?.pendingHospitals,
          totalDoctors: action.payload.kpis?.totalDoctors,
          totalPatients: action.payload.kpis?.totalPatients,
          estimatedMRR: action.payload.kpis?.monthlyRevenue
        };
        state.subscriptionStats = action.payload.subscriptionStats;
        state.recentRegistrations = action.payload.recentRegistrations;
        state.activityLogs = action.payload.activityLogs;
      })
      .addCase(fetchPlatformDashboardThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Hospitals List
      .addCase(fetchHospitalsThunk.fulfilled, (state, action) => {
        state.hospitals = action.payload.hospitals;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
      })
      // Specific Hospital
      .addCase(fetchHospitalByIdThunk.fulfilled, (state, action) => {
        state.selectedHospitalDetails = action.payload;
      })
      // Approvals & Status Updates
      .addCase(approveHospitalThunk.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(approveHospitalThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.actionSuccess = action.payload.message;
      })
      .addCase(approveHospitalThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(rejectHospitalThunk.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(rejectHospitalThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.actionSuccess = action.payload.message;
      })
      .addCase(rejectHospitalThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(updateHospitalStatusThunk.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateHospitalStatusThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.actionSuccess = action.payload.message;
      })
      .addCase(updateHospitalStatusThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      // Subscriptions
      .addCase(fetchSubscriptionPlansThunk.fulfilled, (state, action) => {
        state.subscriptionPlans = action.payload;
      });
  }
});

export const { 
  clearPlatformError, 
  clearActionSuccess, 
  setSelectedHospitalDetails,
  setFilterStatus,
  setSearchTerm
} = platformSlice.actions;
export default platformSlice.reducer;
