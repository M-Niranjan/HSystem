import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { DoctorProfile } from './models/MedicareEntities.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smarthospital';

const updateDoctorImages = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('📡 Connected to MongoDB to update doctor images...');

    const doctors = await DoctorProfile.find({});
    console.log(`Found ${doctors.length} doctors in database.`);

    for (const doc of doctors) {
      const nameLower = (doc.name || '').toLowerCase();
      let imagePath = doc.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';

      if (nameLower.includes('shalini') || nameLower.includes('sharma')) {
        imagePath = '/doctor_shalini_sharma.jpg';
      } else if (nameLower.includes('rajesh') || nameLower.includes('malhotra')) {
        imagePath = '/doctor_rajesh_malhotra.jpg';
      } else if (nameLower.includes('ananya') || nameLower.includes('sen')) {
        imagePath = '/doctor_ananya_sen.jpg';
      } else if (nameLower.includes('amit') || nameLower.includes('verma')) {
        imagePath = '/doctor_amit_verma.jpg';
      } else if (nameLower.includes('divya') || nameLower.includes('patel')) {
        imagePath = '/doctor_divya_patel.jpg';
      } else if (nameLower.includes('sanjay') || nameLower.includes('gupta')) {
        imagePath = '/doctor_sanjay_gupta.jpg';
      }

      doc.image = imagePath;
      await doc.save();
      console.log(`Updated Doctor "${doc.name}" -> ${imagePath}`);
    }

    console.log('✅ All doctor images updated in MongoDB.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Database update notice:', error.message);
    process.exit(0);
  }
};

updateDoctorImages();
