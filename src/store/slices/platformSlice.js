import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { getApiUrl } from '../../utils/api';
import { fetchPublicHospitalsThunk } from './medicareSlice';
import {
  isNetworkOfflineError,
  getOfflinePlatformDashboard,
  getOfflinePlatformHospitals,
  updateOfflineHospitalStatus,
  updateOfflineHospitalSubscription,
  getLocalHospitals,
  upsertLocalHospital,
  deleteOfflineHospital,
  mergeServerHospitalsWithLocal
} from '../../utils/localHospitals';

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
      if (isNetworkOfflineError(error)) {
        return getOfflinePlatformDashboard();
      }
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
      const serverHospitals = Array.isArray(response.data?.hospitals) ? response.data.hospitals : [];
      const mergedAll = mergeServerHospitalsWithLocal(serverHospitals, { onlyActive: false });
      const filteredMerged = mergedAll.filter((h) => {
        if (status && status !== 'ALL' && h.status !== status.toUpperCase()) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            (h.hospitalName || h.name || '').toLowerCase().includes(q) ||
            (h.hospitalCode || '').toLowerCase().includes(q) ||
            (h.city || '').toLowerCase().includes(q) ||
            (h.email || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
      return {
        ...response.data,
        hospitals: filteredMerged,
        total: filteredMerged.length
      };
    } catch (error) {
      if (isNetworkOfflineError(error)) {
        return getOfflinePlatformHospitals({ status, search });
      }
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
      if (isNetworkOfflineError(error)) {
        const hosp = getLocalHospitals().find((h) => h._id === id || h.id === id) || getLocalHospitals()[0];
        return { hospital: hosp, stats: { doctorsCount: 6, staffCount: 4, appointmentsCount: 15 } };
      }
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
      if (response.data?.hospital) {
        upsertLocalHospital(response.data.hospital, { persistedOffline: false });
      }
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      dispatch(fetchPublicHospitalsThunk());
      return response.data;
    } catch (error) {
      if (isNetworkOfflineError(error)) {
        const hospital = updateOfflineHospitalStatus(id, 'ACTIVE', 'Approved by Platform Super Administrator');
        dispatch(fetchPlatformDashboardThunk());
        dispatch(fetchHospitalsThunk());
        dispatch(fetchPublicHospitalsThunk());
        return { message: `Hospital '${hospital?.hospitalName || 'Branch'}' approved and activated.`, hospital };
      }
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
      if (response.data?.hospital) {
        upsertLocalHospital(response.data.hospital, { persistedOffline: false });
      }
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      dispatch(fetchPublicHospitalsThunk());
      return response.data;
    } catch (error) {
      if (isNetworkOfflineError(error)) {
        const hospital = updateOfflineHospitalStatus(id, 'REJECTED', reason);
        dispatch(fetchPlatformDashboardThunk());
        dispatch(fetchHospitalsThunk());
        dispatch(fetchPublicHospitalsThunk());
        return { message: `Hospital '${hospital?.hospitalName || 'Branch'}' rejected.`, hospital };
      }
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
      if (response.data?.hospital) {
        upsertLocalHospital(response.data.hospital, { persistedOffline: false });
      }
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      dispatch(fetchPublicHospitalsThunk());
      return response.data;
    } catch (error) {
      if (isNetworkOfflineError(error)) {
        const hospital = updateOfflineHospitalStatus(id, status, reason);
        dispatch(fetchPlatformDashboardThunk());
        dispatch(fetchHospitalsThunk());
        dispatch(fetchPublicHospitalsThunk());
        return { message: `Hospital status updated to ${status}.`, hospital };
      }
      return rejectWithValue(error.response?.data?.message || 'Failed to update hospital status');
    }
  }
);

// 7. Permanently Remove / Delete Hospital (Platform Super Admin Only)
export const deleteHospitalThunk = createAsyncThunk(
  'platform/deleteHospital',
  async (hospitalOrId, { rejectWithValue, dispatch }) => {
    const id = typeof hospitalOrId === 'string'
      ? hospitalOrId
      : (hospitalOrId?._id || hospitalOrId?.id || hospitalOrId?.hospitalCode);
    try {
      const response = await axios.delete(`${API_URL}/platform/hospitals/${id}`, getAuthHeaders());
      deleteOfflineHospital(hospitalOrId);
      dispatch(fetchPlatformDashboardThunk());
      dispatch(fetchHospitalsThunk());
      dispatch(fetchPublicHospitalsThunk());
      return { ...response.data, removedId: id };
    } catch (error) {
      if (isNetworkOfflineError(error) || error?.response?.status === 404) {
        const removed = deleteOfflineHospital(hospitalOrId);
        dispatch(fetchPlatformDashboardThunk());
        dispatch(fetchHospitalsThunk());
        dispatch(fetchPublicHospitalsThunk());
        return {
          success: true,
          removedId: id,
          message: `Hospital '${removed?.hospitalName || removed?.name || 'Branch'}' permanently removed by Admin.`
        };
      }
      return rejectWithValue(error.response?.data?.message || 'Failed to remove hospital');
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
      if (isNetworkOfflineError(error)) {
        return [
          { code: 'BASIC', name: 'Basic Clinic', priceMonthly: 99, maxDoctors: 10, maxStaff: 20 },
          { code: 'PROFESSIONAL', name: 'Professional Hospital', priceMonthly: 249, maxDoctors: 35, maxStaff: 75 },
          { code: 'ENTERPRISE', name: 'Enterprise Medical Center', priceMonthly: 599, maxDoctors: 150, maxStaff: 300 }
        ];
      }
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
      if (isNetworkOfflineError(error)) {
        const hospital = updateOfflineHospitalSubscription(id, plan || subscriptionPlan, subscriptionStatus);
        dispatch(fetchPlatformDashboardThunk());
        dispatch(fetchHospitalsThunk());
        return { message: 'Subscription updated.', hospital };
      }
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
      // Delete / Remove Hospital
      .addCase(deleteHospitalThunk.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(deleteHospitalThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.actionSuccess = action.payload?.message || 'Hospital permanently removed.';
        const removedId = action.payload?.removedId;
        if (removedId && Array.isArray(state.hospitals)) {
          state.hospitals = state.hospitals.filter(
            (h) => h._id !== removedId && h.id !== removedId && h.hospitalCode !== removedId
          );
          state.total = state.hospitals.length;
        }
      })
      .addCase(deleteHospitalThunk.rejected, (state, action) => {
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
