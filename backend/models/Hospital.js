import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema({
  hospitalName: { 
    type: String, 
    required: [true, 'Hospital name is required'], 
    trim: true 
  },
  hospitalCode: { 
    type: String, 
    required: [true, 'Hospital code is required'], 
    unique: true, 
    uppercase: true,
    trim: true,
    index: true 
  },
  slug: { 
    type: String, 
    required: [true, 'Hospital slug is required'], 
    unique: true, 
    lowercase: true,
    trim: true,
    index: true 
  },
  email: { 
    type: String, 
    required: [true, 'Hospital contact email is required'], 
    unique: true, 
    lowercase: true,
    trim: true 
  },
  phone: { 
    type: String, 
    required: [true, 'Hospital phone is required'],
    trim: true 
  },
  address: { 
    type: String, 
    required: [true, 'Hospital address is required'] 
  },
  city: { 
    type: String, 
    required: [true, 'City is required'],
    trim: true 
  },
  state: { 
    type: String, 
    required: [true, 'State is required'],
    trim: true 
  },
  country: { 
    type: String, 
    required: true, 
    default: 'India',
    trim: true 
  },
  postalCode: { 
    type: String, 
    required: [true, 'Postal / ZIP code is required'],
    trim: true 
  },
  registrationNumber: { 
    type: String, 
    required: [true, 'Medical registration / license number is required'], 
    unique: true,
    trim: true 
  },
  hospitalType: { 
    type: String, 
    enum: [
      'General Hospital', 
      'Multispecialty Hospital', 
      'Super Specialty Clinic', 
      'Research Institute', 
      'Community Health Center'
    ], 
    default: 'Multispecialty Hospital' 
  },
  logo: { 
    type: String, 
    default: '/hospital_default.png' 
  },
  adminInfo: {
    fullName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' }
  },
  status: { 
    type: String, 
    enum: ['PENDING', 'ACTIVE', 'REJECTED', 'SUSPENDED'], 
    default: 'PENDING',
    index: true 
  },
  statusReason: {
    type: String,
    default: ''
  },
  subscriptionPlan: { 
    type: String, 
    enum: ['BASIC', 'PROFESSIONAL', 'ENTERPRISE'], 
    default: 'BASIC' 
  },
  subscriptionStatus: { 
    type: String, 
    enum: ['TRIAL', 'ACTIVE', 'EXPIRED', 'CANCELLED'], 
    default: 'ACTIVE' 
  },
  subscriptionExpiresAt: { 
    type: Date,
    default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year default
  },
  settings: {
    themeColor: { type: String, default: '#10b981' },
    maxDoctors: { type: Number, default: 25 },
    maxStaff: { type: Number, default: 50 },
    maxDepartments: { type: Number, default: 15 },
    currency: { type: String, default: 'USD' }
  }
}, {
  timestamps: true
});

const Hospital = mongoose.models.Hospital || mongoose.model('Hospital', hospitalSchema);
export default Hospital;
