import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import Hospital from '../models/Hospital.js';
import SubscriptionPlan, { DEFAULT_PLANS } from '../models/SubscriptionPlan.js';
import User from '../models/User.js';
import { DoctorProfile, Service, MedicareAppointment } from '../models/MedicareEntities.js';
import { 
  Department, 
  Appointment, 
  Prescription, 
  LabReport, 
  Medicine, 
  BedRoom, 
  EmergencyCase, 
  Ambulance, 
  Notification 
} from '../models/HospitalEntities.js';

dotenv.config();

export const runMultiTenantMigration = async () => {
  console.log('🔄 Starting Multi-Tenant Database Migration...');

  // 1. Seed or Verify Default Subscription Plans
  for (const planData of DEFAULT_PLANS) {
    const existingPlan = await SubscriptionPlan.findOne({ code: planData.code });
    if (!existingPlan) {
      await SubscriptionPlan.create(planData);
      console.log(`✅ Seeded subscription plan: ${planData.name} (${planData.code})`);
    }
  }

  // 2. Ensure Primary Legacy Hospital Exists
  let defaultHospital = await Hospital.findOne({ 
    $or: [{ slug: 'medicare-central' }, { hospitalCode: 'MED-001' }] 
  });

  if (!defaultHospital) {
    console.log('🏥 Creating default legacy hospital (MediCare+ Central Hospital)...');
    defaultHospital = await Hospital.create({
      hospitalName: 'MediCare+ Central Hospital',
      hospitalCode: 'MED-001',
      slug: 'medicare-central',
      email: 'contact@medicare.com',
      phone: '+1-555-MEDICARE',
      address: '100 Medical Center Blvd, Health District',
      city: 'Metro City',
      state: 'Central',
      country: 'India',
      postalCode: '110001',
      registrationNumber: 'MED-REG-2026-001',
      hospitalType: 'Multispecialty Hospital',
      logo: '/hospital_default.png',
      adminInfo: {
        fullName: 'Central Hospital Administrator',
        email: 'admin@medicare.com',
        phone: '+1-555-0199'
      },
      status: 'ACTIVE',
      subscriptionPlan: 'ENTERPRISE',
      subscriptionStatus: 'ACTIVE',
      subscriptionExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      settings: {
        themeColor: '#10b981',
        maxDoctors: 150,
        maxStaff: 300,
        maxDepartments: 40,
        currency: 'USD'
      }
    });
    console.log(`✅ Default hospital created with ID: ${defaultHospital._id}`);
  } else {
    console.log(`ℹ️ Default hospital exists: ${defaultHospital.hospitalName} [${defaultHospital._id}]`);
  }

  const legacyHospitalId = defaultHospital._id;

  // 3. Ensure Platform Super Admin Exists
  const superAdminEmail = 'superadmin@medicare.com';
  let superAdmin = await User.findOne({ email: superAdminEmail });
  if (!superAdmin) {
    console.log('👑 Provisioning Platform Super Admin account...');
    superAdmin = await User.create({
      email: superAdminEmail,
      password: 'SuperAdmin@2026!',
      role: 'PLATFORM_SUPER_ADMIN',
      fullName: 'SaaS Platform Owner',
      phoneNumber: '+1-800-PLATFORM',
      status: 'active',
      hospitalId: null // Platform owner is not bound to a single tenant
    });
    console.log(`✅ Platform Super Admin provisioned (${superAdminEmail})`);
  } else if (superAdmin.role !== 'PLATFORM_SUPER_ADMIN') {
    superAdmin.role = 'PLATFORM_SUPER_ADMIN';
    superAdmin.status = 'active';
    superAdmin.hospitalId = null;
    await superAdmin.save();
    console.log(`✅ Super Admin role updated to PLATFORM_SUPER_ADMIN`);
  }

  // 4. Backfill hospitalId for Users lacking hospitalId
  const userResult = await User.updateMany(
    { 
      hospitalId: null, 
      role: { $nin: ['PLATFORM_SUPER_ADMIN'] } 
    },
    { 
      $set: { 
        hospitalId: legacyHospitalId,
        // Upgrade legacy 'admin' role to 'HOSPITAL_ADMIN'
        ...( { status: 'active' } )
      } 
    }
  );
  if (userResult.modifiedCount > 0) {
    console.log(`✅ Backfilled hospitalId for ${userResult.modifiedCount} Users.`);
  }

  // Specifically upgrade legacy hospital admin user
  await User.updateMany(
    { email: 'admin@medicare.com' },
    { $set: { role: 'HOSPITAL_ADMIN', hospitalId: legacyHospitalId, status: 'active' } }
  );

  // 5. Backfill DoctorProfile
  const docResult = await DoctorProfile.updateMany(
    { hospitalId: { $exists: false } },
    { $set: { hospitalId: legacyHospitalId } }
  );
  if (docResult.modifiedCount > 0) {
    console.log(`✅ Backfilled hospitalId for ${docResult.modifiedCount} DoctorProfiles.`);
  }

  // 6. Backfill Service
  const servResult = await Service.updateMany(
    { hospitalId: { $exists: false } },
    { $set: { hospitalId: legacyHospitalId } }
  );
  if (servResult.modifiedCount > 0) {
    console.log(`✅ Backfilled hospitalId for ${servResult.modifiedCount} Services.`);
  }

  // 7. Backfill MedicareAppointment
  const medAppResult = await MedicareAppointment.updateMany(
    { hospitalId: { $exists: false } },
    { $set: { hospitalId: legacyHospitalId } }
  );
  if (medAppResult.modifiedCount > 0) {
    console.log(`✅ Backfilled hospitalId for ${medAppResult.modifiedCount} MedicareAppointments.`);
  }

  // 8. Backfill HospitalEntities: Department, Appointment, Prescription, LabReport, Medicine, BedRoom, EmergencyCase, Ambulance, Notification
  const entities = [
    { model: Department, name: 'Department' },
    { model: Appointment, name: 'Appointment' },
    { model: Prescription, name: 'Prescription' },
    { model: LabReport, name: 'LabReport' },
    { model: Medicine, name: 'Medicine' },
    { model: BedRoom, name: 'BedRoom' },
    { model: EmergencyCase, name: 'EmergencyCase' },
    { model: Ambulance, name: 'Ambulance' },
    { model: Notification, name: 'Notification' }
  ];

  for (const { model, name } of entities) {
    const res = await model.updateMany(
      { hospitalId: { $exists: false } },
      { $set: { hospitalId: legacyHospitalId } }
    );
    if (res.modifiedCount > 0) {
      console.log(`✅ Backfilled hospitalId for ${res.modifiedCount} ${name} documents.`);
    }
  }

  console.log('🎉 Multi-Tenant Migration Completed Successfully!');
  return { success: true, defaultHospitalId: legacyHospitalId };
};

// Allow standalone invocation: node backend/migrations/migrateToMultiTenant.js
if (process.argv[1] && process.argv[1].endsWith('migrateToMultiTenant.js')) {
  const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smarthospital';
  mongoose.connect(mongoURI)
    .then(async () => {
      console.log('Connected to MongoDB for migration.');
      await runMultiTenantMigration();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}
