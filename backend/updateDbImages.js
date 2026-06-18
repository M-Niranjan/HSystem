import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Service } from './models/MedicareEntities.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smarthospital';

const updateImages = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('📡 Connected to MongoDB to update service images...');

    const services = await Service.find({});
    console.log(`Found ${services.length} services in database.`);

    for (const service of services) {
      let imagePath = '/brain_3d.png'; // default fallback
      const nameLower = service.name.toLowerCase();
      const catLower = service.category.toLowerCase();

      if (nameLower.includes('blood pressure') || nameLower.includes('bp check')) {
        imagePath = '/blood_pressure_3d.png';
      } else if (nameLower.includes('weight') || nameLower.includes('bmi')) {
        imagePath = '/weight_scale_3d.png';
      } else if (nameLower.includes('blood sugar') || nameLower.includes('sugar test') || nameLower.includes('sugar (fasting') || nameLower.includes('diabetes')) {
        imagePath = '/blood_sugar_3d.png';
      } else if (nameLower.includes('temperature') || nameLower.includes('temp check')) {
        imagePath = '/thermometer_3d.png';
      } else if (nameLower.includes('heart rate') || nameLower.includes('pulse')) {
        imagePath = '/pulse_rate_3d.png';
      } else if (nameLower.includes('urine')) {
        imagePath = '/urine_test_3d.png';
      } else if (nameLower.includes('ecg') || nameLower.includes('electrocardiogram')) {
        imagePath = '/ecg_chart_3d.png';
      } else if (nameLower.includes('x-ray') || nameLower.includes('chest x-ray')) {
        imagePath = '/xray_film_3d.png';
      } else if (nameLower.includes('thyroid')) {
        imagePath = '/thyroid_3d.png';
      } else if (nameLower.includes('eye examination') || nameLower.includes('eye exam')) {
        imagePath = '/eye_chart_3d.png';
      } else if (nameLower.includes('blood count') || nameLower.includes('cbc') || nameLower.includes('lft') || nameLower.includes('kft') || nameLower.includes('liver') || nameLower.includes('kidney') || nameLower.includes('vaccination')) {
        imagePath = '/blood_vials_3d.png';
      } else if (nameLower.includes('lipid') || nameLower.includes('cholesterol')) {
        imagePath = '/cholesterol_3d.png';
      } else if (nameLower.includes('hypertension') || nameLower.includes('fitness') || nameLower.includes('physician') || nameLower.includes('consultation')) {
        imagePath = '/heart_3d.png';
      } else if (nameLower.includes('lung') || nameLower.includes('pulmonary') || nameLower.includes('pft')) {
        imagePath = '/lungs_3d.png';
      } else if (catLower.includes('laboratory')) {
        imagePath = '/blood_vials_3d.png';
      } else {
        imagePath = '/brain_3d.png';
      }

      service.image = imagePath;
      await service.save();
      console.log(`Updated "${service.name}" -> ${imagePath}`);
    }

    console.log('✅ All services updated in MongoDB.');
    mongoose.connection.close();
  } catch (error) {
    console.error('Error updating services:', error);
    process.exit(1);
  }
};

updateImages();
