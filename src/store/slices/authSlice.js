import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { getApiUrl } from '../../utils/api';
import { auth } from '../../utils/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut 
} from 'firebase/auth';

const API_URL = getApiUrl();

// Retrieve initial state from LocalStorage if exists
const initialUser = localStorage.getItem('sh_user') ? JSON.parse(localStorage.getItem('sh_user')) : null;
const initialToken = localStorage.getItem('sh_token') || null;

const initialState = {
  user: initialUser,
  token: initialToken,
  role: initialUser ? initialUser.role : null,
  isAuthenticated: !!initialToken,
  loading: false,
  error: null
};

// Async Thunks for Authentication
export const loginUserThunk = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    const { email, password, bypass } = credentials;
    try {
      let firebaseUser;
      
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        firebaseUser = userCredential.user;
      } catch (fbError) {
        // If login in Firebase failed, check if the account exists locally (pre-seeded doctor or admin accounts)
        // If they do, they can log in via backend first, then we automatically create them in Firebase!
        if (fbError.code === 'auth/user-not-found' || fbError.code === 'auth/invalid-credential') {
          try {
            const localResponse = await axios.post(`${API_URL}/auth/login`, { email, password });
            
            // If local check succeeds, register this user in Firebase automatically!
            const newCredential = await createUserWithEmailAndPassword(auth, email, password);
            firebaseUser = newCredential.user;
            
            return localResponse.data;
          } catch (localError) {
            const message = localError.response?.data?.message || fbError.message || 'Login attempt failed';
            return rejectWithValue(message);
          }
        } else {
          return rejectWithValue(fbError.message || 'Firebase login failed');
        }
      }

      // Sync with our backend database to obtain role/JWT token
      const response = await axios.post(`${API_URL}/auth/login`, {
        email: firebaseUser.email,
        firebase: true
      });
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Login attempt failed';
      return rejectWithValue(message);
    }
  }
);

export const registerUserThunk = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const { email, password, fullName, phoneNumber, gender, role } = userData;
      
      // 1. Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // 2. Sync profile details with local backend database
      const response = await axios.post(`${API_URL}/auth/register`, {
        email: firebaseUser.email,
        password,
        role,
        fullName,
        phoneNumber,
        gender
      });
      return response.data;
    } catch (error) {
      if (error.code === 'auth/email-already-in-use') {
        return rejectWithValue(userData.email);
      }
      const message = error.response?.data?.message || error.message || 'Registration failed';
      return rejectWithValue(message);
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.role = null;
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem('sh_user');
      localStorage.removeItem('sh_token');
      signOut(auth).catch(err => console.error('Firebase signout failed:', err));
    },
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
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
        state.user = {
          id: action.payload.id,
          email: action.payload.email,
          fullName: action.payload.fullName
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(loginUserThunk.rejected, (state, action) => {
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
        state.user = {
          id: action.payload.id,
          email: action.payload.email,
          fullName: action.payload.fullName
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(registerUserThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
