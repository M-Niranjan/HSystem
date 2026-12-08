import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true,
    index: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: { 
    type: String, 
    required: true, 
    enum: [
      'PLATFORM_SUPER_ADMIN',
      'HOSPITAL_ADMIN',
      'DOCTOR',
      'PATIENT',
      'RECEPTIONIST',
      'NURSE',
      'PHARMACIST',
      'LAB_TECHNICIAN',
      'RADIOLOGIST',
      'ACCOUNTANT',
      'HR_MANAGER',
      'INVENTORY_MANAGER',
      // Legacy backwards-compatible lowercase strings
      'admin',
      'staff',
      'doctor',
      'patient',
      'receptionist',
      'nurse',
      'pharmacist',
      'lab_technician',
      'radiologist',
      'accountant',
      'hr_manager',
      'hr',
      'inventory_manager',
      'inventory'
    ],
    index: true 
  },
  fullName: { 
    type: String, 
    required: true,
    trim: true 
  },
  phoneNumber: { 
    type: String,
    trim: true 
  },
  gender: { 
    type: String,
    enum: ['Male', 'Female', 'Other'],
    default: 'Other'
  },
  avatarUrl: { 
    type: String 
  },
  // Multi-tenant primary hospital scoping
  hospitalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    default: null,
    index: true
  },
  // Account Status
  status: {
    type: String,
    enum: ['active', 'approved', 'pending', 'disabled', 'suspended'],
    default: 'active',
    index: true
  },
  department: {
    type: String,
    default: ''
  },
  specialization: {
    type: String,
    default: ''
  },
  employeeId: {
    type: String,
    default: ''
  },
  // Global Patient Identity (e.g. MED-PAT-0001)
  globalPatientId: {
    type: String,
    trim: true,
    index: true
  },
  // Patient hospital memberships (for patients attending multiple hospitals)
  hospitalMemberships: [{
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
    registeredAt: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});

// Compound index for role-based tenant lookups
userSchema.index({ hospitalId: 1, role: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
