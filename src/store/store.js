import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import medicareReducer from './slices/medicareSlice';
import dataReducer from './slices/dataSlice';
import platformReducer from './slices/platformSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    medicare: medicareReducer,
    data: dataReducer,
    platform: platformReducer
  }
});

export default store;
