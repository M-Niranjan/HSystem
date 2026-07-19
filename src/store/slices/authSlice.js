import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { getApiUrl } from '../../utils/api';
import { auth } from '../../utils/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult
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
        if (fbError.code === 'ERR_NETWORK' || fbError.message === 'Network Error' || fbError.message?.includes('network')) {
          throw fbError;
        }
        
        // If login in Firebase failed, check if the account exists locally (pre-seeded doctor or admin accounts)
        // If they do, they can log in via backend first, then we automatically create them in Firebase!
        if (fbError.code === 'auth/user-not-found' || fbError.code === 'auth/invalid-credential') {
          try {
            const localResponse = await axios.post(`${API_URL}/auth/login`, { email, password, bypass });
            
            // If local check succeeds, register this user in Firebase automatically if they don't exist yet
            try {
              const newCredential = await createUserWithEmailAndPassword(auth, email, password);
              firebaseUser = newCredential.user;
            } catch (createError) {
              console.log('Firebase user creation skipped or user already exists:', createError.message);
            }
            
            return localResponse.data;
          } catch (localError) {
            if (localError.code === 'ERR_NETWORK' || localError.message === 'Network Error') {
              throw localError;
            }
            const message = localError.response?.data?.message || fbError.message || 'Login attempt failed';
            return rejectWithValue(message);
          }
        } else {
          return rejectWithValue(fbError.message || 'Firebase login failed');
        }
      }

      // Sync with our backend database to obtain role/JWT token
      try {
        const response = await axios.post(`${API_URL}/auth/login`, {
          email: firebaseUser.email,
          firebase: true
        });
        return response.data;
      } catch (syncError) {
        throw syncError;
      }
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, running login in local sandbox mode...');
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        const allUsers = [
          { email: 'admin@medicare.com', role: 'admin', fullName: 'Super Admin Staff' },
          { email: 'shalini.sharma@medicare.com', role: 'doctor', fullName: 'Dr. Shalini Sharma' },
          { email: 'rajesh.malhotra@medicare.com', role: 'doctor', fullName: 'Dr. Rajesh Malhotra' },
          { email: 'ananya.sen@medicare.com', role: 'doctor', fullName: 'Dr. Ananya Sen' },
          { email: 'amit.verma@medicare.com', role: 'doctor', fullName: 'Dr. Amit Verma' },
          { email: 'divya.patel@medicare.com', role: 'doctor', fullName: 'Dr. Divya Patel' },
          { email: 'sanjay.gupta@medicare.com', role: 'doctor', fullName: 'Dr. Sanjay Gupta' },
          { email: 'alice@example.com', role: 'patient', fullName: 'Alice Miller' },
          ...mockUsers
        ];
        const matched = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (matched) {
          return {
            id: matched.id || `usr_${matched.email}`,
            email: matched.email,
            role: matched.role,
            fullName: matched.fullName,
            token: 'mock_jwt_token_123'
          };
        } else {
          return rejectWithValue('User credentials not found in local sandbox storage. Please sign up first.');
        }
      }
      const message = error.response?.data?.message || error.message || 'Login attempt failed';
      return rejectWithValue(message);
    }
  }
);

export const loginWithGoogleThunk = createAsyncThunk(
  'auth/loginWithGoogle',
  async (targetRole = 'patient', { rejectWithValue }) => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account'
      });

      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile) {
        localStorage.setItem('oauth_target_role', targetRole);
        await signInWithRedirect(auth, provider);
        return null; // Page redirects, return null
      }

      try {
        const userCredential = await signInWithPopup(auth, provider);
        const firebaseUser = userCredential.user;

        // Sync with our backend database to obtain role/JWT token
        let response;
        try {
          // First try to register this user on the backend
          response = await axios.post(`${API_URL}/auth/register`, {
            email: firebaseUser.email,
            password: 'google_oauth_bypass_pwd_123',
            role: targetRole,
            fullName: firebaseUser.displayName || 'Google User',
            phoneNumber: firebaseUser.phoneNumber || '',
            gender: 'Other'
          });
        } catch (regError) {
          if (regError.code === 'ERR_NETWORK' || regError.message === 'Network Error') {
            throw regError;
          }
          // If they already exist on backend, perform login
          response = await axios.post(`${API_URL}/auth/login`, {
            email: firebaseUser.email,
            firebase: true
          });
        }
        return response.data;
      } catch (popupError) {
        if (popupError.code === 'ERR_NETWORK' || popupError.message === 'Network Error') {
          throw popupError;
        }
        console.warn('Popup login failed:', popupError.message);
        if (popupError.code === 'auth/popup-blocked') {
          console.warn('Popup was blocked. Redirecting fallback...');
          localStorage.setItem('oauth_target_role', targetRole);
          await signInWithRedirect(auth, provider);
          return null;
        }
        throw popupError;
      }
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, authenticating Google user via local storage...');
        const user = auth.currentUser || { email: 'patient@medicare.com', displayName: 'Google User', uid: 'google_sandbox_user' };
        const mockUser = {
          id: `usr_${user.uid}`,
          email: user.email,
          role: targetRole,
          fullName: user.displayName || 'Google User',
          token: 'mock_jwt_token_123'
        };
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        if (!mockUsers.some(u => u.email === mockUser.email)) {
          mockUsers.push(mockUser);
          localStorage.setItem('sh_mock_users', JSON.stringify(mockUsers));
        }
        return mockUser;
      }
      console.error('Firebase Google Auth error:', error.code, error.message, error);
      let friendlyMessage = error.message;
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        friendlyMessage = 'Sign-in was cancelled. Please choose a Google account in the popup window to proceed.';
      } else if (error.code === 'auth/popup-blocked') {
        friendlyMessage = 'Popup was blocked by your browser. Please enable popups in your browser settings to continue.';
      } else if (error.code === 'auth/cancelled-popup-request') {
        friendlyMessage = 'Another sign-in window is already open. Please complete authentication in that window.';
      } else if (error.code === 'auth/network-request-failed') {
        friendlyMessage = 'Network connection error. Please check your internet connection and try again.';
      } else if (error.code === 'auth/operation-not-allowed') {
        friendlyMessage = 'Google Sign-in is not enabled in your Firebase console. Please enable it under Authentication -> Sign-in Method.';
      } else if (error.code === 'auth/unauthorized-domain') {
        friendlyMessage = 'This domain/IP is not authorized for OAuth. Please add it to the authorized domains in your Firebase Console.';
      }
      return rejectWithValue(friendlyMessage);
    }
  }
);

export const loginWithFacebookThunk = createAsyncThunk(
  'auth/loginWithFacebook',
  async (targetRole = 'patient', { rejectWithValue }) => {
    try {
      const provider = new FacebookAuthProvider();
      provider.setCustomParameters({
        auth_type: 'reauthenticate'
      });

      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile) {
        localStorage.setItem('oauth_target_role', targetRole);
        await signInWithRedirect(auth, provider);
        return null;
      }

      try {
        const userCredential = await signInWithPopup(auth, provider);
        const firebaseUser = userCredential.user;

        // Sync with our backend database to obtain role/JWT token
        let response;
        try {
          response = await axios.post(`${API_URL}/auth/register`, {
            email: firebaseUser.email || `${firebaseUser.uid}@facebook.com`,
            password: 'facebook_oauth_bypass_pwd_123',
            role: targetRole,
            fullName: firebaseUser.displayName || 'Facebook User',
            phoneNumber: firebaseUser.phoneNumber || '',
            gender: 'Other'
          });
        } catch (regError) {
          if (regError.code === 'ERR_NETWORK' || regError.message === 'Network Error') {
            throw regError;
          }
          response = await axios.post(`${API_URL}/auth/login`, {
            email: firebaseUser.email || `${firebaseUser.uid}@facebook.com`,
            firebase: true
          });
        }
        return response.data;
      } catch (popupError) {
        if (popupError.code === 'ERR_NETWORK' || popupError.message === 'Network Error') {
          throw popupError;
        }
        console.warn('Popup login failed:', popupError.message);
        if (popupError.code === 'auth/popup-blocked') {
          console.warn('Popup was blocked. Redirecting fallback...');
          localStorage.setItem('oauth_target_role', targetRole);
          await signInWithRedirect(auth, provider);
          return null;
        }
        throw popupError;
      }
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, authenticating Facebook user via local storage...');
        const user = auth.currentUser || { email: 'patient@medicare.com', displayName: 'Facebook User', uid: 'facebook_sandbox_user' };
        const mockUser = {
          id: `usr_${user.uid}`,
          email: user.email || `${user.uid}@facebook.com`,
          role: targetRole,
          fullName: user.displayName || 'Facebook User',
          token: 'mock_jwt_token_123'
        };
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        if (!mockUsers.some(u => u.email === mockUser.email)) {
          mockUsers.push(mockUser);
          localStorage.setItem('sh_mock_users', JSON.stringify(mockUsers));
        }
        return mockUser;
      }
      console.error('Firebase Facebook Auth error:', error.code, error.message, error);
      let friendlyMessage = error.message;
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        friendlyMessage = 'Sign-in was cancelled. Please choose a Facebook account in the popup window to proceed.';
      } else if (error.code === 'auth/popup-blocked') {
        friendlyMessage = 'Popup was blocked by your browser. Please enable popups in your browser settings to continue.';
      } else if (error.code === 'auth/operation-not-allowed') {
        friendlyMessage = 'Facebook Sign-in is not enabled in your Firebase console. Please enable it under Authentication -> Sign-in Method.';
      } else if (error.code === 'auth/unauthorized-domain') {
        friendlyMessage = 'This domain/IP is not authorized for OAuth. Please add it to the authorized domains in your Firebase Console.';
      }
      return rejectWithValue(friendlyMessage);
    }
  }
);

export const loginWithAppleThunk = createAsyncThunk(
  'auth/loginWithApple',
  async (targetRole = 'patient', { rejectWithValue }) => {
    try {
      const provider = new OAuthProvider('apple.com');

      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile) {
        localStorage.setItem('oauth_target_role', targetRole);
        await signInWithRedirect(auth, provider);
        return null;
      }

      try {
        const userCredential = await signInWithPopup(auth, provider);
        const firebaseUser = userCredential.user;

        // Sync with our backend database to obtain role/JWT token
        let response;
        try {
          response = await axios.post(`${API_URL}/auth/register`, {
            email: firebaseUser.email || `${firebaseUser.uid}@apple.com`,
            password: 'apple_oauth_bypass_pwd_123',
            role: targetRole,
            fullName: firebaseUser.displayName || 'Apple User',
            phoneNumber: firebaseUser.phoneNumber || '',
            gender: 'Other'
          });
        } catch (regError) {
          if (regError.code === 'ERR_NETWORK' || regError.message === 'Network Error') {
            throw regError;
          }
          response = await axios.post(`${API_URL}/auth/login`, {
            email: firebaseUser.email || `${firebaseUser.uid}@apple.com`,
            firebase: true
          });
        }
        return response.data;
      } catch (popupError) {
        if (popupError.code === 'ERR_NETWORK' || popupError.message === 'Network Error') {
          throw popupError;
        }
        console.warn('Popup login failed:', popupError.message);
        if (popupError.code === 'auth/popup-blocked') {
          console.warn('Popup was blocked. Redirecting fallback...');
          localStorage.setItem('oauth_target_role', targetRole);
          await signInWithRedirect(auth, provider);
          return null;
        }
        throw popupError;
      }
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, authenticating Apple user via local storage...');
        const user = auth.currentUser || { email: 'patient@medicare.com', displayName: 'Apple User', uid: 'apple_sandbox_user' };
        const mockUser = {
          id: `usr_${user.uid}`,
          email: user.email || `${user.uid}@apple.com`,
          role: targetRole,
          fullName: user.displayName || 'Apple User',
          token: 'mock_jwt_token_123'
        };
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        if (!mockUsers.some(u => u.email === mockUser.email)) {
          mockUsers.push(mockUser);
          localStorage.setItem('sh_mock_users', JSON.stringify(mockUsers));
        }
        return mockUser;
      }
      console.error('Firebase Apple Auth error:', error.code, error.message, error);
      let friendlyMessage = error.message;
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        friendlyMessage = 'Sign-in was cancelled. Please select your Apple ID to proceed.';
      } else if (error.code === 'auth/popup-blocked') {
        friendlyMessage = 'Popup was blocked by your browser. Please enable popups in your browser settings to continue.';
      } else if (error.code === 'auth/operation-not-allowed') {
        friendlyMessage = 'Apple Sign-in is not enabled in your Firebase console. Please enable it under Authentication -> Sign-in Method.';
      } else if (error.code === 'auth/unauthorized-domain') {
        friendlyMessage = 'This domain/IP is not authorized for OAuth. Please add it to the authorized domains in your Firebase Console.';
      }
      return rejectWithValue(friendlyMessage);
    }
  }
);

export const handleRedirectResultThunk = createAsyncThunk(
  'auth/handleRedirectResult',
  async (_, { rejectWithValue }) => {
    try {
      const userCredential = await getRedirectResult(auth);
      if (!userCredential) return null; // No redirect login completed
      const firebaseUser = userCredential.user;

      const targetRole = localStorage.getItem('oauth_target_role') || 'patient';
      localStorage.removeItem('oauth_target_role');

      // Sync with our backend database to obtain role/JWT token
      let response;
      try {
        response = await axios.post(`${API_URL}/auth/register`, {
          email: firebaseUser.email,
          password: 'google_oauth_bypass_pwd_123',
          role: targetRole,
          fullName: firebaseUser.displayName || 'OAuth User',
          phoneNumber: firebaseUser.phoneNumber || '',
          gender: 'Other'
        });
      } catch (regError) {
        if (regError.code === 'ERR_NETWORK' || regError.message === 'Network Error') {
          throw regError;
        }
        response = await axios.post(`${API_URL}/auth/login`, {
          email: firebaseUser.email,
          firebase: true
        });
      }
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline during redirect sync, completing locally...');
        const user = auth.currentUser;
        if (!user) return null;
        const targetRole = localStorage.getItem('oauth_target_role') || 'patient';
        const mockUser = {
          id: `usr_${user.uid}`,
          email: user.email,
          role: targetRole,
          fullName: user.displayName || 'OAuth User',
          token: 'mock_jwt_token_123'
        };
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        if (!mockUsers.some(u => u.email === mockUser.email)) {
          mockUsers.push(mockUser);
          localStorage.setItem('sh_mock_users', JSON.stringify(mockUsers));
        }
        return mockUser;
      }
      console.error('Firebase redirect result error:', error);
      return rejectWithValue(error.message);
    }
  }
);


export const registerUserThunk = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const { email, password, fullName, phoneNumber, gender, role } = userData;
      
      try {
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
      } catch (fbError) {
        if (fbError.code === 'ERR_NETWORK' || fbError.message === 'Network Error') {
          throw fbError;
        }

        // If Firebase says the email is already in use
        if (fbError.code === 'auth/email-already-in-use') {
          try {
            // Check if they exist locally by trying to save profile (sync)
            // If they are missing locally (e.g. database reset), this will create them!
            const response = await axios.post(`${API_URL}/auth/register`, {
              email,
              password,
              role,
              fullName,
              phoneNumber,
              gender
            });
            return response.data; // Successfully synced and logged in!
          } catch (localError) {
            if (localError.code === 'ERR_NETWORK' || localError.message === 'Network Error') {
              throw localError;
            }
            // If local register also fails, they truly exist in both places
            return rejectWithValue(email);
          }
        } else {
          throw fbError;
        }
      }
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        const { email, fullName, role, phoneNumber, gender } = userData;
        console.warn('Backend offline, registering locally in sandbox mode...');
        const newUser = {
          id: `usr_${Date.now()}`,
          email: email.toLowerCase(),
          role,
          fullName,
          phoneNumber,
          gender,
          token: 'mock_jwt_token_123'
        };
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        if (!mockUsers.some(u => u.email === newUser.email)) {
          mockUsers.push(newUser);
          localStorage.setItem('sh_mock_users', JSON.stringify(mockUsers));
        }
        return newUser;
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
          fullName: action.payload.fullName,
          role: action.payload.role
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
          fullName: action.payload.fullName,
          role: action.payload.role
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(registerUserThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Google Login
      .addCase(loginWithGoogleThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginWithGoogleThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.user = {
          id: action.payload.id,
          email: action.payload.email,
          fullName: action.payload.fullName,
          role: action.payload.role
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(loginWithGoogleThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Facebook Login
      .addCase(loginWithFacebookThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginWithFacebookThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.user = {
          id: action.payload.id,
          email: action.payload.email,
          fullName: action.payload.fullName,
          role: action.payload.role
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(loginWithFacebookThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Apple Login
      .addCase(loginWithAppleThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginWithAppleThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.user = {
          id: action.payload.id,
          email: action.payload.email,
          fullName: action.payload.fullName,
          role: action.payload.role
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(loginWithAppleThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Redirect Login Result
      .addCase(handleRedirectResultThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(handleRedirectResultThunk.fulfilled, (state, action) => {
        if (!action.payload) {
          state.loading = false;
          return;
        }
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.role = action.payload.role;
        state.user = {
          id: action.payload.id,
          email: action.payload.email,
          fullName: action.payload.fullName,
          role: action.payload.role
        };
        localStorage.setItem('sh_user', JSON.stringify(state.user));
        localStorage.setItem('sh_token', action.payload.token);
      })
      .addCase(handleRedirectResultThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
