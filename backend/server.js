import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import platformRoutes from './routes/platformRoutes.js';
import hospitalRoutes from './routes/hospitalRoutes.js';
import medicareRoutes from './routes/medicareRoutes.js';
import apiRoutes from './routes/apiRoutes.js';
import unifiedPatientRoutes from './routes/unifiedPatientRoutes.js';
import saasRoutes from './routes/saasRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import { securityHeaders, createRateLimiter, sanitizeInputs } from './middleware/securityMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { runMultiTenantMigration } from './migrations/migrateToMultiTenant.js';
import { seedUnifiedPatientData } from './migrations/seedUnifiedPatientData.js';

// Seed models if DB online
import User from './models/User.js';
import { DoctorProfile, Service, MedicareAppointment } from './models/MedicareEntities.js';

// Load ENV variables
dotenv.config();

const app = express();

// Security Middlewares, CORS & Rate Limiting
const configuredOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(securityHeaders);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        configuredOrigins.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(origin) ||
        /^capacitor:\/\/localhost$/i.test(origin)
      ) {
        return callback(null, true);
      }
      return configuredOrigins.length === 0 ? callback(null, true) : callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(sanitizeInputs);

const authLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 60, keyPrefix: 'auth' });
const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 350, keyPrefix: 'api' });
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/platform/auth/login', authLimiter);
app.use('/api', apiLimiter);

// Database Connection
const dbOnline = await connectDB();

// Proactive Database Seeding (when connected to MongoDB)
if (dbOnline) {
  try {
    // 1. Run Multi-Tenant Data Migration & Verification FIRST to guarantee defaultHospital exists
    const migrationResult = await runMultiTenantMigration();
    const defaultHospitalId = migrationResult?.defaultHospitalId;

    // 1b. Seed Connected Multi-Hospital Unified Patient Health Records
    await seedUnifiedPatientData();

    // 2. Seed Default User credentials if empty
    const userCount = await User.countDocuments({});
    if (userCount === 0) {
      console.log('🌱 Seeding initial user accounts to MongoDB...');
      
      // Seed default sandbox accounts with defaultHospitalId
      await User.create([
        { email: 'admin@medicare.com', password: 'admin123', role: 'HOSPITAL_ADMIN', fullName: 'Central Hospital Administrator', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'shalini.sharma@medicare.com', password: 'password', role: 'doctor', fullName: 'Dr. Shalini Sharma', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'rajesh.malhotra@medicare.com', password: 'password', role: 'doctor', fullName: 'Dr. Rajesh Malhotra', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'ananya.sen@medicare.com', password: 'password', role: 'doctor', fullName: 'Dr. Ananya Sen', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'amit.verma@medicare.com', password: 'password', role: 'doctor', fullName: 'Dr. Amit Verma', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'divya.patel@medicare.com', password: 'password', role: 'doctor', fullName: 'Dr. Divya Patel', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'sanjay.gupta@medicare.com', password: 'password', role: 'doctor', fullName: 'Dr. Sanjay Gupta', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'alice@example.com', password: 'password', role: 'patient', fullName: 'Alice Miller', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'recep@medicare.com', password: 'password', role: 'receptionist', fullName: 'John Receptionist', department: 'Front Desk', employeeId: 'REC-301', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'pharm@medicare.com', password: 'password', role: 'pharmacist', fullName: 'Mary Pharmacist', department: 'Pharmacy', employeeId: 'PHM-401', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'lab@medicare.com', password: 'password', role: 'lab_technician', fullName: 'David Labtech', department: 'Diagnostic Lab', employeeId: 'LAB-501', hospitalId: defaultHospitalId, status: 'active' },
        { email: 'nurse.sarah@medicare.com', password: 'password', role: 'nurse', fullName: 'Sarah Jenkins, RN', department: 'ICU Ward', employeeId: 'NUR-201', hospitalId: defaultHospitalId, status: 'active' }
      ]);
      console.log('✅ Users collection seeded.');
    } else if (defaultHospitalId) {
      const existingDemoNurse = await User.findOne({ email: 'nurse.sarah@medicare.com' });
      if (!existingDemoNurse) {
        await User.create({
          email: 'nurse.sarah@medicare.com',
          password: 'password',
          role: 'nurse',
          fullName: 'Sarah Jenkins, RN',
          department: 'ICU Ward',
          employeeId: 'NUR-201',
          hospitalId: defaultHospitalId,
          status: 'active'
        });
      }
    }

    // 3. Seed default doctor profiles if empty
    const docCount = await DoctorProfile.countDocuments({});
    if (docCount === 0) {
      console.log('🌱 Seeding initial doctor profiles to MongoDB...');
      await DoctorProfile.create([
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Shalini Sharma", specialty: "Cardiology", rating: 4.9, reviewsCount: 124, successRate: "98%", fees: 150,
          image: "/doctor_shalini_sharma.jpg",
          email: "shalini.sharma@medicare.com",
          bio: "Dr. Sharma is a board-certified cardiologist with over 15 years of experience managing cardiovascular health in India.",
          availableDays: ["Monday", "Wednesday", "Friday"],
          availableSlots: ["09:00 AM", "10:30 AM", "11:00 AM", "02:00 PM", "03:30 PM"],
          reviews: [
            { name: "John Doe", rating: 5, comment: "Dr. Sharma was extremely thorough. Highly recommended!" },
            { name: "Maria Garcia", rating: 5, comment: "Amazing doctor! Very caring and attentive to details." }
          ]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Rajesh Malhotra", specialty: "Neurology", rating: 4.8, reviewsCount: 98, successRate: "95%", fees: 180,
          image: "/doctor_rajesh_malhotra.jpg",
          email: "rajesh.malhotra@medicare.com",
          bio: "Dr. Malhotra is a leading clinical neurologist specializing in stroke prevention, headache disorders, and neuro-therapies.",
          availableDays: ["Tuesday", "Thursday"],
          availableSlots: ["10:00 AM", "11:30 AM", "01:30 PM", "03:00 PM"],
          reviews: [{ name: "Robert Chen", rating: 4.8, comment: "Professional and knowledgeable." }]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Ananya Sen", specialty: "Pediatrics", rating: 4.9, reviewsCount: 215, successRate: "99%", fees: 120,
          image: "/doctor_ananya_sen.jpg",
          email: "ananya.sen@medicare.com",
          bio: "Dr. Sen has over a decade of experience in child care, neonatology, and adolescent developmental health.",
          availableDays: ["Monday", "Tuesday", "Thursday"],
          availableSlots: ["09:30 AM", "10:30 AM", "02:30 PM", "04:00 PM"],
          reviews: [{ name: "Emily Watson", rating: 5, comment: "My kids absolutely love Dr. Ananya." }]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Amit Verma", specialty: "General Physician", rating: 4.8, reviewsCount: 142, successRate: "96%", fees: 100,
          image: "/doctor_amit_verma.jpg",
          email: "amit.verma@medicare.com",
          bio: "Dr. Verma is dedicated to family medicine, focusing on preventative care, lifestyle health counseling, and chronic illness management.",
          availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          availableSlots: ["08:00 AM", "09:30 AM", "11:00 AM", "01:00 PM", "03:00 PM"],
          reviews: [{ name: "Sarah Connor", rating: 5, comment: "Very polite and explains things clearly." }]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Divya Patel", specialty: "Gynecologist", rating: 4.9, reviewsCount: 167, successRate: "97%", fees: 130,
          image: "/doctor_divya_patel.jpg",
          email: "divya.patel@medicare.com",
          bio: "Dr. Patel specializes in women's reproductive health, high-risk prenatal care, and comprehensive gynecological treatments.",
          availableDays: ["Monday", "Tuesday", "Thursday"],
          availableSlots: ["09:00 AM", "10:30 AM", "02:00 PM", "04:30 PM"],
          reviews: [{ name: "Jessica Alba", rating: 5, comment: "Attentive, empathetic, and highly professional!" }]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Sanjay Gupta", specialty: "Dermatologist", gender: "Male", rating: 4.7, reviewsCount: 84, successRate: "94%", fees: 140,
          image: "/doctor_sanjay_gupta.jpg",
          email: "sanjay.gupta@medicare.com",
          bio: "Dr. Gupta is an expert in clinical dermatology, skin cancer screenings, and advanced cosmetic therapies.",
          availableDays: ["Wednesday", "Friday"],
          availableSlots: ["10:00 AM", "11:30 AM", "01:30 PM", "03:00 PM"],
          reviews: [{ name: "Bruce Wayne", rating: 4.5, comment: "Excellent treatment for skin rashes." }]
        }
      ]);
      console.log('✅ DoctorProfile collection seeded.');
    }

    // Ensure extended default testing doctors exist on defaultHospitalId even on pre-seeded DBs
    if (defaultHospitalId) {
      const extraSeedDoctors = [
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Vikram Rathore", specialty: "Orthopedics", gender: "Male", rating: 4.8, reviewsCount: 112, successRate: "97%", fees: 160,
          image: "/doctor_male_default.jpg",
          email: "vikram.rathore@medicare.com",
          bio: "Senior Orthopedic Surgeon specializing in joint replacement, sports injuries, spine care, and fracture rehabilitation.",
          availableDays: ["Monday", "Wednesday", "Thursday", "Saturday"],
          availableSlots: ["09:00 AM", "11:00 AM", "02:30 PM", "04:30 PM"],
          reviews: [{ name: "Karan Mehta", rating: 5, comment: "Recovered mobility quickly after my knee consultation." }]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Priya Nair", specialty: "Cardiology", gender: "Female", rating: 4.9, reviewsCount: 138, successRate: "98%", fees: 170,
          image: "/doctor_female_default.jpg",
          email: "priya.nair@medicare.com",
          bio: "Non-invasive cardiologist focused on hypertension control, preventive ECG screening, lipid management, and chest pain triage.",
          availableDays: ["Tuesday", "Thursday", "Friday"],
          availableSlots: ["09:30 AM", "11:30 AM", "02:00 PM", "04:00 PM"],
          reviews: [{ name: "Meenakshi Rao", rating: 5, comment: "Thorough cardiac evaluation and clear guidance." }]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Rohan Deshmukh", specialty: "General Physician", gender: "Male", rating: 4.7, reviewsCount: 156, successRate: "96%", fees: 90,
          image: "/doctor_male_default.jpg",
          email: "rohan.deshmukh@medicare.com",
          bio: "Primary care & internal medicine consultant treating viral fever, cold & cough, sinusitis, digestive issues, and diabetes care.",
          availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          availableSlots: ["08:30 AM", "10:00 AM", "12:00 PM", "03:00 PM", "05:00 PM"],
          reviews: [{ name: "Suresh Babu", rating: 5, comment: "Fast recovery plan for seasonal flu and cough." }]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Dr. Kavita Iyer", specialty: "Dermatology", gender: "Female", rating: 4.8, reviewsCount: 94, successRate: "96%", fees: 150,
          image: "/doctor_female_default.jpg",
          email: "kavita.iyer@medicare.com",
          bio: "Consultant dermatologist treating clinical acne, hairfall, scalp wellness, eczema, and chronic skin allergies.",
          availableDays: ["Monday", "Wednesday", "Saturday"],
          availableSlots: ["10:30 AM", "12:30 PM", "03:30 PM"],
          reviews: [{ name: "Nisha Verma", rating: 5, comment: "Effective acne & hair care plan with visible improvement." }]
        }
      ];
      for (const seedDoc of extraSeedDoctors) {
        const exists = await DoctorProfile.findOne({ hospitalId: defaultHospitalId, email: seedDoc.email });
        if (!exists) {
          await DoctorProfile.create(seedDoc);
        }
      }
    }

    // 4. Seed default diagnostic services if empty
    const servCount = await Service.countDocuments({});
    if (servCount === 0) {
      console.log('🌱 Seeding diagnostic services to MongoDB...');
      await Service.create([
        // 1. Basic Health Check-up
        {
          hospitalId: defaultHospitalId,
          name: "Blood Pressure (BP) Check", category: "Basic Health Check-up", fees: 15,
          description: "Routine blood pressure measurement to evaluate heart health and screen for hypertension.",
          image: "/blood_pressure_3d.png",
          checklist: ["Relax for 5 minutes before the test.", "Avoid caffeine or smoking 30 minutes prior.", "Sit with back supported and feet flat."]
        },
        {
          name: "Body Weight & BMI Check", category: "Basic Health Check-up", fees: 10,
          description: "Assessment of body weight, height, and calculation of Body Mass Index (BMI) to evaluate weight category.",
          image: "/weight_scale_3d.png",
          checklist: ["Wear lightweight clothing.", "Remove heavy shoes or items from pockets."]
        },
        {
          name: "Blood Sugar Test", category: "Basic Health Check-up", fees: 20,
          description: "Rapid finger-stick blood glucose test to measure active blood sugar levels.",
          image: "/blood_sugar_3d.png",
          checklist: ["Wash hands thoroughly.", "Inform if you have eaten in the last 2 hours."]
        },
        {
          name: "Temperature Check", category: "Basic Health Check-up", fees: 5,
          description: "Body temperature measurement using digital thermometer to check for fever or infection.",
          image: "/thermometer_3d.png",
          checklist: ["Avoid drinking hot or cold liquids 10 minutes prior.", "Ensure forehead/underarm is dry."]
        },
        {
          name: "Heart Rate/Pulse Check", category: "Basic Health Check-up", fees: 10,
          description: "Assessment of resting heart rate and rhythm to check cardiovascular fitness.",
          image: "/pulse_rate_3d.png",
          checklist: ["Remain resting quietly for 5 minutes.", "Avoid talking during measurement."]
        },

        // 2. Laboratory Tests
        {
          name: "Complete Blood Count (CBC)", category: "Laboratory Tests", fees: 45,
          description: "Comprehensive evaluation of red blood cells, white blood cells, platelets, and hemoglobin levels.",
          image: "/blood_vials_3d.png",
          checklist: ["No fasting required.", "Hydrate well before the blood draw.", "Inform about any medications."]
        },
        {
          name: "Blood Sugar (Fasting/PP)", category: "Laboratory Tests", fees: 25,
          description: "Measures glucose levels after fasting and 2 hours post-meal to screen for diabetes.",
          image: "/blood_sugar_3d.png",
          checklist: ["Fast for 8-12 hours for fasting test.", "For PP, have a meal exactly 2 hours before the second draw.", "Do not eat or drink during the wait."]
        },
        {
          name: "Lipid Profile (Cholesterol)", category: "Laboratory Tests", fees: 55,
          description: "Measures HDL, LDL, triglycerides, and total cholesterol to evaluate cardiovascular risk.",
          image: "/cholesterol_3d.png",
          checklist: ["Fast for 9-12 hours prior to the test.", "Water is permitted during fasting.", "Avoid high-fat meals the night before."]
        },
        {
          name: "Liver Function Test (LFT)", category: "Laboratory Tests", fees: 60,
          description: "Measures enzymes, proteins, and bilirubin to evaluate liver health and function.",
          image: "/blood_vials_3d.png",
          checklist: ["No strict fasting needed, but recommended 4-6 hours.", "Inform if taking regular medications."]
        },
        {
          name: "Kidney Function Test (KFT)", category: "Laboratory Tests", fees: 50,
          description: "Measures blood urea, nitrogen, creatinine, and electrolytes to evaluate kidney filtration.",
          image: "/blood_vials_3d.png",
          checklist: ["Fasting is not strictly required.", "Drink normal amounts of water.", "Avoid eating large amounts of meat before."]
        },
        {
          name: "Urine Analysis", category: "Laboratory Tests", fees: 20,
          description: "Chemical and microscopic examination of urine to detect infections, kidney disorders, or diabetes.",
          image: "/urine_test_3d.png",
          checklist: ["Collect mid-stream clean catch sample.", "Use the sterile container provided.", "Inform if menstruating."]
        },

        // 3. Heart & Lung Check-up
        {
          name: "ECG (Electrocardiogram)", category: "Heart & Lung Check-up", fees: 65,
          description: "Records electrical activity of the heart to check for abnormal rhythms and cardiovascular distress.",
          image: "/ecg_chart_3d.png",
          checklist: ["Avoid applying body lotions or creams.", "Wear comfortable clothing that allows electrode placement.", "Inform about pacemakers."]
        },
        {
          name: "Chest X-Ray", category: "Heart & Lung Check-up", fees: 80,
          description: "Radiological imaging of the chest to check lungs, heart size, and surrounding structures.",
          image: "/xray_film_3d.png",
          checklist: ["Remove all metallic jewelry and shirts with metal buttons.", "Notify the technologist if pregnant.", "Be prepared to hold breath."]
        },
        {
          name: "Pulmonary Function Test (PFT)", category: "Heart & Lung Check-up", fees: 95,
          description: "Measures lung volume, capacity, and rates of flow to assess respiratory function.",
          image: "/lungs_3d.png",
          checklist: ["Avoid heavy meals 2 hours before.", "Do not use bronchodilator inhalers for 4-6 hours.", "Wear non-restrictive clothing."]
        },

        // 4. Specialized Screenings
        {
          name: "Diabetes Screening", category: "Specialized Screenings", fees: 40,
          description: "Comprehensive screening including HbA1c test to evaluate average blood sugar over 3 months.",
          image: "/blood_sugar_3d.png",
          checklist: ["Fasting is not required for HbA1c.", "Drink water normally.", "Inform if you have history of anemia."]
        },
        {
          name: "Hypertension Screening", category: "Specialized Screenings", fees: 30,
          description: "Multi-reading blood pressure analysis and lifestyle assessment to identify chronic high blood pressure.",
          image: "/blood_pressure_3d.png",
          checklist: ["Avoid strenuous exercise 1 hour before.", "Do not consume caffeine or nicotine.", "Rest quietly before readings."]
        },
        {
          name: "Thyroid Function Test", category: "Specialized Screenings", fees: 55,
          description: "Measures T3, T4, and TSH levels to evaluate thyroid gland activity and metabolic health.",
          image: "/thyroid_3d.png",
          checklist: ["No fasting required.", "Recommended to test in the morning.", "Inform if taking thyroid medications."]
        },
        {
          name: "Cancer Screening", category: "Specialized Screenings", fees: 150,
          description: "Basic tumor marker panel (such as PSA for men or CA-125 for women) and preventative consult.",
          image: "/dna_3d.png",
          checklist: ["No fasting required.", "Discuss family history of cancer.", "Review age-specific screening guidelines."]
        },
        {
          name: "Eye Examination", category: "Specialized Screenings", fees: 50,
          description: "Visual acuity assessment, refraction testing, and screening for glaucoma or cataracts.",
          image: "/eye_chart_3d.png",
          checklist: ["Bring current prescription glasses or contacts.", "Be prepared for temporary pupil dilation.", "Wear sunglasses after."]
        },
        {
          name: "Dental Check-up", category: "Specialized Screenings", fees: 45,
          description: "Comprehensive check of teeth, gums, and oral hygiene, including plaque check.",
          image: "/brain_3d.png",
          checklist: ["Brush teeth prior to appointment.", "Bring list of current oral care products.", "Inform if pregnant."]
        },

        // 5. Doctor Consultation
        {
          name: "General Physician Review", category: "Doctor Consultation", fees: 60,
          description: "Detailed medical review, checking vital stats, medical history, and counseling by a general physician.",
          image: "/heart_3d.png",
          checklist: ["Bring list of active medications.", "Gather previous medical records and reports.", "Write down questions."]
        },
        {
          name: "Specialist Consultation (if required)", category: "Doctor Consultation", fees: 120,
          description: "Dedicated consultation with a specialized medical expert (Cardiology, Neurology, etc.) based on initial triage.",
          image: "/heart_3d.png",
          checklist: ["Obtain general physician referral.", "Bring diagnostic lab reports.", "Prepare symptom timeline."]
        },
        {
          name: "Health Risk Assessment", category: "Doctor Consultation", fees: 35,
          description: "Evaluation of lifestyle factors, genetic history, and biometrics to assess long-term health risks.",
          image: "/dna_3d.png",
          checklist: ["Fill out the online intake questionnaire.", "Provide family medical history.", "Be honest about lifestyle habits."]
        },
        {
          name: "Lifestyle & Diet Advice", category: "Doctor Consultation", fees: 40,
          description: "Personalized counseling by clinical experts to align diet, exercise, and sleep patterns with health goals.",
          image: "/dna_3d.png",
          checklist: ["Keep a 3-day food diary before consultation.", "List physical activities and constraints.", "State dietary preferences."]
        },

        // 6. Preventive Care
        {
          name: "Vaccination Review", category: "Preventive Care", fees: 30,
          description: "Assessment of immunization history and recommendations for age-specific vaccines (Flu, Tdap, Shingles, etc.).",
          image: "/blood_vials_3d.png",
          checklist: ["Bring childhood or past immunization booklets.", "Inform if traveling abroad soon.", "List allergy history."]
        },
        {
          name: "Nutrition Counseling", category: "Preventive Care", fees: 50,
          description: "Clinical guidance on macro/micronutrient intake, weight management, and custom meal planning.",
          image: "/dna_3d.png",
          checklist: ["Bring recent lipid and HbA1c reports.", "Note dietary allergies or restrictions.", "Outline typical daily routine."]
        },
        {
          name: "Fitness Assessment", category: "Preventive Care", fees: 45,
          description: "Evaluation of cardiovascular endurance, flexibility, and muscle strength to design a safe exercise program.",
          image: "/pulse_rate_3d.png",
          checklist: ["Wear athletic shoes and clothing.", "Avoid heavy food for 2 hours.", "Report joint or back pain to therapist."]
        },
        {
          name: "Mental Health Screening", category: "Preventive Care", fees: 40,
          description: "Standardized screening questionnaires (PHQ-9, GAD-7) and counselor discussion for anxiety, depression, and stress.",
          image: "/brain_3d.png",
          checklist: ["Find a quiet space if doing online consult.", "Be ready to share current emotional states.", "Self-assessments are confidential."]
        },

        // 7. Health Report
        {
          name: "Comprehensive Health Report", category: "Health Report", fees: 50,
          description: "Compilation of all laboratory, heart-lung, and physical metrics into a single, structured digital health record.",
          image: "/dna_3d.png",
          checklist: ["Complete all diagnostic procedures first.", "Report is published online to your portal within 24-48 hours.", "Requires physician signature."]
        },
        {
          name: "Doctor Recommendations", category: "Health Report", fees: 40,
          description: "Personalized medical insights, lifestyle recommendations, and prescription guidelines based on health test results.",
          image: "/brain_3d.png",
          checklist: ["Available after comprehensive check-up completes.", "Review instructions carefully before starting therapies.", "Follow up if side effects occur."]
        },
        {
          name: "Follow-up Plan", category: "Health Report", fees: 30,
          description: "Structured roadmap for subsequent health monitoring, timeline of future screenings, and routine care intervals.",
          image: "/brain_3d.png",
          checklist: ["Includes schedule suggestions for next 6-12 months.", "Link checkups directly with portal booking.", "Set calendar reminders."]
        }
      ]);
      console.log('✅ Service collection seeded.');
    } else {
      // Ensure existing records in MongoDB have correct matching 3D image assets dynamically
      console.log('🔄 Synchronizing existing service records with their proper 3D image assets in MongoDB...');
      const allServices = await Service.find({});
      for (const service of allServices) {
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

        if (service.image !== imagePath || (!service.hospitalId && defaultHospitalId)) {
          service.image = imagePath;
          if (!service.hospitalId && defaultHospitalId) {
            service.hospitalId = defaultHospitalId;
          }
          await service.save();
        }
      }
      console.log('✅ Synchronized service images in MongoDB.');
    }

    if (defaultHospitalId) {
      const extraSeedServices = [
        {
          hospitalId: defaultHospitalId,
          name: "Brain MRI Scan", category: "Specialized Screenings", fees: 220,
          description: "High-resolution 3T magnetic resonance brain imaging for migraines, vertigo, and neurological diagnostics.",
          image: "/brain_3d.png",
          checklist: ["Remove all metallic jewelry, watches, and cards.", "Inform radiologist about any implants or pacemakers."]
        },
        {
          hospitalId: defaultHospitalId,
          name: "CT Chest & Sinus Scan", category: "Heart & Lung Check-up", fees: 180,
          description: "Detailed cross-sectional CT scan of lungs, airways, and sinus cavities for fast respiratory diagnosis.",
          image: "/xray_film_3d.png",
          checklist: ["Avoid heavy meals 3 hours prior if contrast dye is used.", "Notify technician of allergies or pregnancy."]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Genomic DNA & Carrier Screening", category: "Specialized Screenings", fees: 260,
          description: "Next-generation DNA sequencing panel assessing inherited cardiac, metabolic, and hereditary risk markers.",
          image: "/dna_3d.png",
          checklist: ["No fasting required.", "Avoid eating or drinking 30 mins before buccal/saliva swab."]
        },
        {
          hospitalId: defaultHospitalId,
          name: "Vitamin D & B12 Pathology Panel", category: "Laboratory Tests", fees: 75,
          description: "Comprehensive blood pathology assay measuring Vitamin D3, Vitamin B12, calcium, and fatigue biomarkers.",
          image: "/blood_vials_3d.png",
          checklist: ["Morning sample preferred.", "Stay well hydrated prior to blood draw."]
        }
      ];
      for (const extraServ of extraSeedServices) {
        const exists = await Service.findOne({ hospitalId: defaultHospitalId, name: extraServ.name });
        if (!exists) {
          await Service.create(extraServ);
        }
      }
    }
  } catch (error) {
    console.error('⚠️ Database Seeding Fail:', error.message);
  }
}

// Health endpoint for load balancers & monitoring
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'medicare-saas-api',
    database: dbOnline ? 'connected' : 'sandbox',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// REST API routes mount
app.use('/api/platform', platformRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/hospital', hospitalRoutes); // Alias
app.use('/api/saas', saasRoutes);
app.use('/api', settingsRoutes);
app.use('/api', unifiedPatientRoutes); // Unified Patient Health Records & Consent Sharing
app.use('/api', medicareRoutes);
app.use('/api', apiRoutes); // Enable pharmacy, lab, beds, emergency, receptionist routes on /api
app.use('/api/v1', apiRoutes); // Fallback

// Base route info
app.get('/', (req, res) => {
  res.json({ 
    message: 'MediCare+ Multi-Hospital Management SaaS API Server', 
    architecture: 'Multi-Tenant SaaS with Tenant Scoping',
    database: dbOnline ? 'MongoDB Online (Persisted)' : 'Sandbox Mode (In-Memory Database)',
    time: new Date()
  });
});

// Catch 404 and global errors
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 8088;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});
// Nodemon trigger comment
