import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import medicareReducer from './slices/medicareSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    medicare: medicareReducer
  }
});

export default store;
