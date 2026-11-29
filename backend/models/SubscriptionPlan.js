import mongoose from 'mongoose';

const subscriptionPlanSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    unique: true 
  },
  code: { 
    type: String, 
    required: true, 
    unique: true, 
    uppercase: true 
  },
  description: { 
    type: String 
  },
  priceMonthly: { 
    type: Number, 
    required: true, 
    default: 0 
  },
  priceAnnual: { 
    type: Number, 
    required: true, 
    default: 0 
  },
  maxDoctors: { 
    type: Number, 
    required: true, 
    default: 10 
  },
  maxStaff: { 
    type: Number, 
    required: true, 
    default: 25 
  },
  maxDepartments: { 
    type: Number, 
    required: true, 
    default: 5 
  },
  features: [{ 
    type: String 
  }],
  isActive: { 
    type: Boolean, 
    default: true 
  }
}, {
  timestamps: true
});

export const DEFAULT_PLANS = [
  {
    name: 'Basic Clinic',
    code: 'BASIC',
    description: 'Essential management for outpatient clinics and single-location health centers.',
    priceMonthly: 99,
    priceAnnual: 990,
    maxDoctors: 10,
    maxStaff: 20,
    maxDepartments: 5,
    features: [
      'Doctor & Staff Directory',
      'Appointment Scheduling',
      'Basic Diagnostic Services',
      'Patient Medical Records',
      'Email Notifications',
      'Community Support'
    ],
    isActive: true
  },
  {
    name: 'Professional Hospital',
    code: 'PROFESSIONAL',
    description: 'Advanced hospital management suite for established multispecialty hospitals.',
    priceMonthly: 249,
    priceAnnual: 2490,
    maxDoctors: 35,
    maxStaff: 75,
    maxDepartments: 15,
    features: [
      'All Basic Plan Features',
      'Pharmacy & Medicine Stock Alerts',
      'Laboratory Test Reporting',
      'Bed & Ward Allocation Matrix',
      'Emergency Case Dispatch',
      'Priority 24/7 Phone Support'
    ],
    isActive: true
  },
  {
    name: 'Enterprise Medical Center',
    code: 'ENTERPRISE',
    description: 'Full-featured enterprise tier for hospital networks and super-specialty research institutes.',
    priceMonthly: 599,
    priceAnnual: 5990,
    maxDoctors: 150,
    maxStaff: 300,
    maxDepartments: 40,
    features: [
      'All Professional Features',
      'Ambulance Fleet Management',
      'Multi-Department Custom Routing',
      'Custom Branding & Theming',
      'Financial & Revenue Analytics',
      'Dedicated Account Manager & SLA'
    ],
    isActive: true
  }
];

const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
export default SubscriptionPlan;
