import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { DoctorProfile, Service, MedicareAppointment } from '../models/MedicareEntities.js';
import User from '../models/User.js';
import { sandboxDB as apiSandboxDB } from './apiController.js';

// --- SEED DATA FOR SANDBOX MODE ---
const sandboxDB = {
  doctors: [
    {
      _id: "doc_1", id: "doc_1", hospitalId: "hosp_default_1",
      name: "Dr. Shalini Sharma", specialty: "Cardiology", gender: "Female", rating: 4.9, reviewsCount: 124, successRate: "98%", fees: 150,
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
      _id: "doc_2", id: "doc_2", hospitalId: "hosp_default_1",
      name: "Dr. Rajesh Malhotra", specialty: "Neurology", gender: "Male", rating: 4.8, reviewsCount: 98, successRate: "95%", fees: 180,
      image: "/doctor_rajesh_malhotra.jpg",
      email: "rajesh.malhotra@medicare.com",
      bio: "Dr. Malhotra is a leading clinical neurologist specializing in stroke prevention, headache disorders, and neuro-therapies.",
      availableDays: ["Tuesday", "Thursday"],
      availableSlots: ["10:00 AM", "11:30 AM", "01:30 PM", "03:00 PM"],
      reviews: [{ name: "Robert Chen", rating: 4.8, comment: "Professional and knowledgeable. treatment has made a huge difference." }]
    },
    {
      _id: "doc_3", id: "doc_3", hospitalId: "hosp_default_1",
      name: "Dr. Ananya Sen", specialty: "Pediatrics", gender: "Female", rating: 4.9, reviewsCount: 215, successRate: "99%", fees: 120,
      image: "/doctor_ananya_sen.jpg",
      email: "ananya.sen@medicare.com",
      bio: "Dr. Sen has over a decade of experience in child care, neonatology, and adolescent developmental health.",
      availableDays: ["Monday", "Tuesday", "Thursday"],
      availableSlots: ["09:30 AM", "10:30 AM", "02:30 PM", "04:00 PM"],
      reviews: [{ name: "Emily Watson", rating: 5, comment: "My kids absolutely love Dr. Ananya. Warm and patient." }]
    },
    {
      _id: "doc_4", id: "doc_4", hospitalId: "hosp_default_1",
      name: "Dr. Amit Verma", specialty: "General Physician", gender: "Male", rating: 4.8, reviewsCount: 142, successRate: "96%", fees: 100,
      image: "/doctor_amit_verma.jpg",
      email: "amit.verma@medicare.com",
      bio: "Dr. Verma is dedicated to family medicine, focusing on preventative care, lifestyle health counseling, and chronic illness management.",
      availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      availableSlots: ["08:00 AM", "09:30 AM", "11:00 AM", "01:00 PM", "03:00 PM"],
      reviews: [{ name: "Sarah Connor", rating: 5, comment: "Very polite and explains things clearly." }]
    },
    {
      _id: "doc_5", id: "doc_5", hospitalId: "hosp_default_1",
      name: "Dr. Divya Patel", specialty: "Gynecologist", gender: "Female", rating: 4.9, reviewsCount: 167, successRate: "97%", fees: 130,
      image: "/doctor_divya_patel.jpg",
      email: "divya.patel@medicare.com",
      bio: "Dr. Patel specializes in women's reproductive health, high-risk prenatal care, and comprehensive gynecological treatments.",
      availableDays: ["Monday", "Tuesday", "Thursday"],
      availableSlots: ["09:00 AM", "10:30 AM", "02:00 PM", "04:30 PM"],
      reviews: [{ name: "Jessica Alba", rating: 5, comment: "Attentive, empathetic, and highly professional!" }]
    },
    {
      _id: "doc_6", id: "doc_6", hospitalId: "hosp_default_1",
      name: "Dr. Sanjay Gupta", specialty: "Dermatologist", gender: "Male", rating: 4.7, reviewsCount: 84, successRate: "94%", fees: 140,
      image: "/doctor_sanjay_gupta.jpg",
      email: "sanjay.gupta@medicare.com",
      bio: "Dr. Gupta is an expert in clinical dermatology, skin cancer screenings, and advanced cosmetic therapies.",
      availableDays: ["Wednesday", "Friday"],
      availableSlots: ["10:00 AM", "11:30 AM", "01:30 PM", "03:00 PM"],
      reviews: [{ name: "Bruce Wayne", rating: 4.5, comment: "Excellent treatment for skin rashes." }]
    },
    {
      _id: "doc_7", id: "doc_7", hospitalId: "hosp_default_1",
      name: "Dr. Vikram Rathore", specialty: "Orthopedics", gender: "Male", rating: 4.8, reviewsCount: 112, successRate: "97%", fees: 160,
      image: "/doctor_male_default.jpg",
      email: "vikram.rathore@medicare.com",
      bio: "Senior Orthopedic Surgeon specializing in joint replacement, sports injuries, spine care, and fracture rehabilitation.",
      availableDays: ["Monday", "Wednesday", "Thursday", "Saturday"],
      availableSlots: ["09:00 AM", "11:00 AM", "02:30 PM", "04:30 PM"],
      reviews: [{ name: "Karan Mehta", rating: 5, comment: "Recovered mobility quickly after my knee consultation." }]
    },
    {
      _id: "doc_8", id: "doc_8", hospitalId: "hosp_default_1",
      name: "Dr. Priya Nair", specialty: "Cardiology", gender: "Female", rating: 4.9, reviewsCount: 138, successRate: "98%", fees: 170,
      image: "/doctor_female_default.jpg",
      email: "priya.nair@medicare.com",
      bio: "Non-invasive cardiologist focused on hypertension control, preventive ECG screening, lipid management, and chest pain triage.",
      availableDays: ["Tuesday", "Thursday", "Friday"],
      availableSlots: ["09:30 AM", "11:30 AM", "02:00 PM", "04:00 PM"],
      reviews: [{ name: "Meenakshi Rao", rating: 5, comment: "Thorough cardiac evaluation and clear guidance." }]
    },
    {
      _id: "doc_9", id: "doc_9", hospitalId: "hosp_default_1",
      name: "Dr. Rohan Deshmukh", specialty: "General Physician", gender: "Male", rating: 4.7, reviewsCount: 156, successRate: "96%", fees: 90,
      image: "/doctor_male_default.jpg",
      email: "rohan.deshmukh@medicare.com",
      bio: "Primary care & internal medicine consultant treating viral fever, cold & cough, sinusitis, digestive issues, and diabetes care.",
      availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      availableSlots: ["08:30 AM", "10:00 AM", "12:00 PM", "03:00 PM", "05:00 PM"],
      reviews: [{ name: "Suresh Babu", rating: 5, comment: "Fast recovery plan for seasonal flu and cough." }]
    },
    {
      _id: "doc_10", id: "doc_10", hospitalId: "hosp_default_1",
      name: "Dr. Kavita Iyer", specialty: "Dermatology", gender: "Female", rating: 4.8, reviewsCount: 94, successRate: "96%", fees: 150,
      image: "/doctor_female_default.jpg",
      email: "kavita.iyer@medicare.com",
      bio: "Consultant dermatologist treating clinical acne, hairfall, scalp wellness, eczema, and chronic skin allergies.",
      availableDays: ["Monday", "Wednesday", "Saturday"],
      availableSlots: ["10:30 AM", "12:30 PM", "03:30 PM"],
      reviews: [{ name: "Nisha Verma", rating: 5, comment: "Effective acne & hair care plan with visible improvement." }]
    },
    {
      _id: "doc_cch_1", id: "doc_cch_1", hospitalId: "hosp_cch_2",
      name: "Dr. Sunita Kulkarni", specialty: "Endocrinology", gender: "Female", rating: 4.9, reviewsCount: 89, successRate: "97%", fees: 200,
      image: "/doctor_female_default.jpg",
      email: "sunita.kulkarni@citycare.org",
      bio: "Senior Endocrinologist & Diabetologist serving patients at City Care Hospital, Bengaluru.",
      availableDays: ["Monday", "Wednesday", "Friday"],
      availableSlots: ["09:30 AM", "11:00 AM", "03:00 PM"],
      reviews: []
    },
    {
      _id: "doc_cch_2", id: "doc_cch_2", hospitalId: "hosp_cch_2",
      name: "Dr. Arjun Menon", specialty: "Orthopedics", gender: "Male", rating: 4.8, reviewsCount: 74, successRate: "96%", fees: 180,
      image: "/doctor_male_default.jpg",
      email: "arjun.menon@citycare.org",
      bio: "Orthopedic & Sports Injury specialist focused on joint pain, back alignment, and arthroscopy at City Care Hospital.",
      availableDays: ["Tuesday", "Thursday", "Saturday"],
      availableSlots: ["10:00 AM", "12:00 PM", "03:30 PM"],
      reviews: []
    },
    {
      _id: "doc_cch_3", id: "doc_cch_3", hospitalId: "hosp_cch_2",
      name: "Dr. Neha Kapoor", specialty: "General Physician", gender: "Female", rating: 4.8, reviewsCount: 105, successRate: "97%", fees: 110,
      image: "/doctor_female_default.jpg",
      email: "neha.kapoor@citycare.org",
      bio: "Family medicine consultant for fever, respiratory infections, thyroid monitoring, and preventive wellness at City Care.",
      availableDays: ["Monday", "Tuesday", "Wednesday", "Friday"],
      availableSlots: ["09:00 AM", "11:30 AM", "04:00 PM"],
      reviews: []
    },
    {
      _id: "doc_amh_1", id: "doc_amh_1", hospitalId: "hosp_amh_3",
      name: "Dr. Meera Nambiar", specialty: "Pulmonology", gender: "Female", rating: 4.9, reviewsCount: 112, successRate: "98%", fees: 220,
      image: "/doctor_female_default.jpg",
      email: "meera.nambiar@apollomulti.org",
      bio: "Lead Pulmonology & Allergy Specialist at Apollo Multispeciality Hospital, Chennai.",
      availableDays: ["Tuesday", "Thursday", "Saturday"],
      availableSlots: ["10:00 AM", "12:00 PM", "04:00 PM"],
      reviews: []
    },
    {
      _id: "doc_amh_2", id: "doc_amh_2", hospitalId: "hosp_amh_3",
      name: "Dr. Karthik Subramanian", specialty: "Cardiology", gender: "Male", rating: 4.9, reviewsCount: 146, successRate: "98%", fees: 210,
      image: "/doctor_male_default.jpg",
      email: "karthik.subramanian@apollomulti.org",
      bio: "Interventional Cardiologist specializing in echo diagnostics, arrhythmia care, and cardiac rehabilitation.",
      availableDays: ["Monday", "Wednesday", "Friday"],
      availableSlots: ["09:30 AM", "11:30 AM", "03:00 PM"],
      reviews: []
    },
    {
      _id: "doc_amh_3", id: "doc_amh_3", hospitalId: "hosp_amh_3",
      name: "Dr. Lakshmi Venkat", specialty: "Pediatrics", gender: "Female", rating: 4.9, reviewsCount: 121, successRate: "99%", fees: 140,
      image: "/doctor_female_default.jpg",
      email: "lakshmi.venkat@apollomulti.org",
      bio: "Pediatrician & Immunization specialist caring for infants, children, and adolescents at Apollo Multispeciality.",
      availableDays: ["Monday", "Tuesday", "Thursday", "Saturday"],
      availableSlots: ["09:00 AM", "11:00 AM", "02:30 PM"],
      reviews: []
    }
  ],
  services: [
    // 1. Basic Health Check-up
    {
      _id: "serv_1", id: "serv_1", hospitalId: "hosp_default_1",
      name: "Blood Pressure (BP) Check", category: "Basic Health Check-up", fees: 15,
      description: "Routine blood pressure measurement to evaluate heart health and screen for hypertension.",
      image: "/blood_pressure_3d.png",
      checklist: ["Relax for 5 minutes before the test.", "Avoid caffeine or smoking 30 minutes prior.", "Sit with back supported and feet flat."]
    },
    {
      _id: "serv_2", id: "serv_2", hospitalId: "hosp_default_1",
      name: "Body Weight & BMI Check", category: "Basic Health Check-up", fees: 10,
      description: "Assessment of body weight, height, and calculation of Body Mass Index (BMI) to evaluate weight category.",
      image: "/weight_scale_3d.png",
      checklist: ["Wear lightweight clothing.", "Remove heavy shoes or items from pockets."]
    },
    {
      _id: "serv_3", id: "serv_3", hospitalId: "hosp_default_1",
      name: "Blood Sugar Test", category: "Basic Health Check-up", fees: 20,
      description: "Rapid finger-stick blood glucose test to measure active blood sugar levels.",
      image: "/blood_sugar_3d.png",
      checklist: ["Wash hands thoroughly.", "Inform if you have eaten in the last 2 hours."]
    },
    {
      _id: "serv_4", id: "serv_4", hospitalId: "hosp_default_1",
      name: "Temperature Check", category: "Basic Health Check-up", fees: 5,
      description: "Body temperature measurement using digital thermometer to check for fever or infection.",
      image: "/thermometer_3d.png",
      checklist: ["Avoid drinking hot or cold liquids 10 minutes prior.", "Ensure forehead/underarm is dry."]
    },
    {
      _id: "serv_5", id: "serv_5", hospitalId: "hosp_default_1",
      name: "Heart Rate/Pulse Check", category: "Basic Health Check-up", fees: 10,
      description: "Assessment of resting heart rate and rhythm to check cardiovascular fitness.",
      image: "/pulse_rate_3d.png",
      checklist: ["Remain resting quietly for 5 minutes.", "Avoid talking during measurement."]
    },

    // 2. Laboratory Tests
    {
      _id: "serv_6", id: "serv_6", hospitalId: "hosp_default_1",
      name: "Complete Blood Count (CBC)", category: "Laboratory Tests", fees: 45,
      description: "Comprehensive evaluation of red blood cells, white blood cells, platelets, and hemoglobin levels.",
      image: "/blood_vials_3d.png",
      checklist: ["No fasting required.", "Hydrate well before the blood draw.", "Inform about any medications."]
    },
    {
      _id: "serv_7", id: "serv_7", hospitalId: "hosp_default_1",
      name: "Blood Sugar (Fasting/PP)", category: "Laboratory Tests", fees: 25,
      description: "Measures glucose levels after fasting and 2 hours post-meal to screen for diabetes.",
      image: "/blood_sugar_3d.png",
      checklist: ["Fast for 8-12 hours for fasting test.", "For PP, have a meal exactly 2 hours before the second draw.", "Do not eat or drink during the wait."]
    },
    {
      _id: "serv_8", id: "serv_8", hospitalId: "hosp_default_1",
      name: "Lipid Profile (Cholesterol)", category: "Laboratory Tests", fees: 55,
      description: "Measures HDL, LDL, triglycerides, and total cholesterol to evaluate cardiovascular risk.",
      image: "/cholesterol_3d.png",
      checklist: ["Fast for 9-12 hours prior to the test.", "Water is permitted during fasting."]
    },
    {
      _id: "serv_9", id: "serv_9", hospitalId: "hosp_default_1",
      name: "Liver Function Test (LFT)", category: "Laboratory Tests", fees: 60,
      description: "Measures enzymes, proteins, and bilirubin to evaluate liver health and function.",
      image: "/blood_vials_3d.png",
      checklist: ["No strict fasting needed, but recommended 4-6 hours.", "Inform if taking regular medications."]
    },
    {
      _id: "serv_10", id: "serv_10", hospitalId: "hosp_default_1",
      name: "Kidney Function Test (KFT)", category: "Laboratory Tests", fees: 50,
      description: "Measures blood urea, nitrogen, creatinine, and electrolytes to evaluate kidney filtration.",
      image: "/blood_vials_3d.png",
      checklist: ["Fasting is not strictly required.", "Drink normal amounts of water.", "Avoid eating large amounts of meat before."]
    },
    {
      _id: "serv_11", id: "serv_11", hospitalId: "hosp_default_1",
      name: "Urine Analysis", category: "Laboratory Tests", fees: 20,
      description: "Chemical and microscopic examination of urine to detect infections, kidney disorders, or diabetes.",
      image: "/urine_test_3d.png",
      checklist: ["Collect mid-stream clean catch sample.", "Use the sterile container provided.", "Inform if menstruating."]
    },

    // 3. Heart & Lung Check-up
    {
      _id: "serv_12", id: "serv_12", hospitalId: "hosp_default_1",
      name: "ECG (Electrocardiogram)", category: "Heart & Lung Check-up", fees: 65,
      description: "Records electrical activity of the heart to check for abnormal rhythms and cardiovascular distress.",
      image: "/ecg_chart_3d.png",
      checklist: ["Avoid applying body lotions or creams.", "Wear comfortable clothing."]
    },
    {
      _id: "serv_13", id: "serv_13", hospitalId: "hosp_default_1",
      name: "Chest X-Ray", category: "Heart & Lung Check-up", fees: 80,
      description: "Radiological imaging of the chest to check lungs, heart size, and surrounding structures.",
      image: "/xray_film_3d.png",
      checklist: ["Remove all metallic jewelry and shirts with metal buttons.", "Notify the technologist if pregnant.", "Be prepared to hold breath."]
    },
    {
      _id: "serv_14", id: "serv_14", hospitalId: "hosp_default_1",
      name: "Pulmonary Function Test (PFT)", category: "Heart & Lung Check-up", fees: 95,
      description: "Measures lung volume, capacity, and rates of flow to assess respiratory function.",
      image: "/lungs_3d.png",
      checklist: ["Avoid heavy meals 2 hours before.", "Do not use bronchodilator inhalers for 4-6 hours.", "Wear non-restrictive clothing."]
    },

    // 4. Specialized Screenings
    {
      _id: "serv_15", id: "serv_15", hospitalId: "hosp_default_1",
      name: "Diabetes Screening", category: "Specialized Screenings", fees: 40,
      description: "Comprehensive screening including HbA1c test to evaluate average blood sugar over 3 months.",
      image: "/blood_sugar_3d.png",
      checklist: ["Fasting is not required for HbA1c.", "Drink water normally.", "Inform if you have history of anemia."]
    },
    {
      _id: "serv_16", id: "serv_16", hospitalId: "hosp_default_1",
      name: "Hypertension Screening", category: "Specialized Screenings", fees: 30,
      description: "Multi-reading blood pressure analysis and lifestyle assessment to identify chronic high blood pressure.",
      image: "/blood_pressure_3d.png",
      checklist: ["Avoid strenuous exercise 1 hour before.", "Do not consume caffeine or nicotine.", "Rest quietly before readings."]
    },
    {
      _id: "serv_17", id: "serv_17", hospitalId: "hosp_default_1",
      name: "Thyroid Function Test", category: "Specialized Screenings", fees: 55,
      description: "Measures T3, T4, and TSH levels to evaluate thyroid gland activity and metabolic health.",
      image: "/thyroid_3d.png",
      checklist: ["No fasting required.", "Recommended to test in the morning.", "Inform if taking thyroid medications."]
    },
    {
      _id: "serv_18", id: "serv_18", hospitalId: "hosp_default_1",
      name: "Cancer Screening", category: "Specialized Screenings", fees: 150,
      description: "Basic tumor marker panel (such as PSA for men or CA-125 for women) and preventative consult.",
      image: "/dna_3d.png",
      checklist: ["No fasting required.", "Discuss family history of cancer.", "Review age-specific screening guidelines."]
    },
    {
      _id: "serv_19", id: "serv_19", hospitalId: "hosp_default_1",
      name: "Eye Examination", category: "Specialized Screenings", fees: 50,
      description: "Visual acuity assessment, refraction testing, and screening for glaucoma or cataracts.",
      image: "/eye_chart_3d.png",
      checklist: ["Bring current prescription glasses or contacts.", "Be prepared for temporary pupil dilation.", "Wear sunglasses after."]
    },
    {
      _id: "serv_20", id: "serv_20", hospitalId: "hosp_default_1",
      name: "Dental Check-up", category: "Specialized Screenings", fees: 45,
      description: "Comprehensive check of teeth, gums, and oral hygiene, including plaque check.",
      image: "/brain_3d.png",
      checklist: ["Brush teeth prior to appointment.", "Bring list of current oral care products.", "Inform if pregnant."]
    },

    // 5. Doctor Consultation
    {
      _id: "serv_21", id: "serv_21", hospitalId: "hosp_default_1",
      name: "General Physician Review", category: "Doctor Consultation", fees: 60,
      description: "Detailed medical review, checking vital stats, medical history, and counseling by a general physician.",
      image: "/heart_3d.png",
      checklist: ["Bring list of active medications.", "Gather previous medical records and reports.", "Write down questions."]
    },
    {
      _id: "serv_22", id: "serv_22", hospitalId: "hosp_default_1",
      name: "Specialist Consultation (if required)", category: "Doctor Consultation", fees: 120,
      description: "Dedicated consultation with a specialized medical expert (Cardiology, Neurology, etc.) based on initial triage.",
      image: "/heart_3d.png",
      checklist: ["Obtain general physician referral.", "Bring diagnostic lab reports.", "Prepare symptom timeline."]
    },
    {
      _id: "serv_23", id: "serv_23", hospitalId: "hosp_default_1",
      name: "Health Risk Assessment", category: "Doctor Consultation", fees: 35,
      description: "Evaluation of lifestyle factors, genetic history, and biometrics to assess long-term health risks.",
      image: "/dna_3d.png",
      checklist: ["Fill out the online intake questionnaire.", "Provide family medical history.", "Be honest about lifestyle habits."]
    },
    {
      _id: "serv_24", id: "serv_24", hospitalId: "hosp_default_1",
      name: "Lifestyle & Diet Advice", category: "Doctor Consultation", fees: 40,
      description: "Personalized counseling by clinical experts to align diet, exercise, and sleep patterns with health goals.",
      image: "/dna_3d.png",
      checklist: ["Keep a 3-day food diary before consultation.", "List physical activities and constraints.", "State dietary preferences."]
    },

    // 6. Preventive Care
    {
      _id: "serv_25", id: "serv_25", hospitalId: "hosp_default_1",
      name: "Vaccination Review", category: "Preventive Care", fees: 30,
      description: "Assessment of immunization history and recommendations for age-specific vaccines (Flu, Tdap, Shingles, etc.).",
      image: "/blood_vials_3d.png",
      checklist: ["Bring childhood or past immunization booklets.", "Inform if traveling abroad soon.", "List allergy history."]
    },
    {
      _id: "serv_26", id: "serv_26", hospitalId: "hosp_default_1",
      name: "Nutrition Counseling", category: "Preventive Care", fees: 50,
      description: "Clinical guidance on macro/micronutrient intake, weight management, and custom meal planning.",
      image: "/dna_3d.png",
      checklist: ["Bring recent lipid and HbA1c reports.", "Note dietary allergies or restrictions.", "Outline typical daily routine."]
    },
    {
      _id: "serv_27", id: "serv_27", hospitalId: "hosp_default_1",
      name: "Fitness Assessment", category: "Preventive Care", fees: 45,
      description: "Evaluation of cardiovascular endurance, flexibility, and muscle strength to design a safe exercise program.",
      image: "/pulse_rate_3d.png",
      checklist: ["Wear athletic shoes and clothing.", "Avoid heavy food for 2 hours.", "Report joint or back pain to therapist."]
    },
    {
      _id: "serv_28", id: "serv_28", hospitalId: "hosp_default_1",
      name: "Mental Health Screening", category: "Preventive Care", fees: 40,
      description: "Standardized screening questionnaires (PHQ-9, GAD-7) and counselor discussion for anxiety, depression, and stress.",
      image: "/brain_3d.png",
      checklist: ["Find a quiet space if doing online consult.", "Be ready to share current emotional states.", "Self-assessments are confidential."]
    },

    // 7. Health Report
    {
      _id: "serv_29", id: "serv_29", hospitalId: "hosp_default_1",
      name: "Comprehensive Health Report", category: "Health Report", fees: 50,
      description: "Compilation of all laboratory, heart-lung, and physical metrics into a single, structured digital health record.",
      image: "/dna_3d.png",
      checklist: ["Complete all diagnostic procedures first.", "Report is published online to your portal within 24-48 hours.", "Requires physician signature."]
    },
    {
      _id: "serv_30", id: "serv_30", hospitalId: "hosp_default_1",
      name: "Doctor Recommendations", category: "Health Report", fees: 40,
      description: "Personalized medical insights, lifestyle recommendations, and prescription guidelines based on health test results.",
      image: "/brain_3d.png",
      checklist: ["Available after comprehensive check-up completes.", "Review instructions carefully before starting therapies.", "Follow up if side effects occur."]
    },
    {
      _id: "serv_31", id: "serv_31", hospitalId: "hosp_default_1",
      name: "Follow-up Plan", category: "Health Report", fees: 30,
      description: "Structured roadmap for subsequent health monitoring, timeline of future screenings, and routine care intervals.",
      image: "/brain_3d.png",
      checklist: ["Includes schedule suggestions for next 6-12 months.", "Link checkups directly with portal booking.", "Set calendar reminders."]
    },
    {
      _id: "serv_32", id: "serv_32", hospitalId: "hosp_default_1",
      name: "Brain MRI Scan", category: "Specialized Screenings", fees: 220,
      description: "High-resolution 3T magnetic resonance brain imaging for migraines, vertigo, and neurological diagnostics.",
      image: "/brain_3d.png",
      checklist: ["Remove all metallic jewelry, watches, and cards.", "Inform radiologist about any implants or pacemakers."]
    },
    {
      _id: "serv_33", id: "serv_33", hospitalId: "hosp_default_1",
      name: "CT Chest & Sinus Scan", category: "Heart & Lung Check-up", fees: 180,
      description: "Detailed cross-sectional CT scan of lungs, airways, and sinus cavities for fast respiratory diagnosis.",
      image: "/xray_film_3d.png",
      checklist: ["Avoid heavy meals 3 hours prior if contrast dye is used.", "Notify technician of allergies or pregnancy."]
    },
    {
      _id: "serv_34", id: "serv_34", hospitalId: "hosp_default_1",
      name: "Genomic DNA & Carrier Screening", category: "Specialized Screenings", fees: 260,
      description: "Next-generation DNA sequencing panel assessing inherited cardiac, metabolic, and hereditary risk markers.",
      image: "/dna_3d.png",
      checklist: ["No fasting required.", "Avoid eating or drinking 30 mins before buccal/saliva swab."]
    },
    {
      _id: "serv_35", id: "serv_35", hospitalId: "hosp_default_1",
      name: "Vitamin D & B12 Pathology Panel", category: "Laboratory Tests", fees: 75,
      description: "Comprehensive blood pathology assay measuring Vitamin D3, Vitamin B12, calcium, and fatigue biomarkers.",
      image: "/blood_vials_3d.png",
      checklist: ["Morning sample preferred.", "Stay well hydrated prior to blood draw."]
    },
    {
      _id: "serv_cch_1", id: "serv_cch_1", hospitalId: "hosp_cch_2",
      name: "Complete Blood Count (CBC) & Pathology", category: "Laboratory Tests", fees: 45,
      description: "Full hematology blood panel at City Care Hospital laboratory.",
      image: "/blood_vials_3d.png",
      checklist: ["No fasting required.", "Hydrate normally prior to draw."]
    },
    {
      _id: "serv_cch_2", id: "serv_cch_2", hospitalId: "hosp_cch_2",
      name: "Cardiac ECG & Lipid Panel", category: "Heart & Lung Check-up", fees: 95,
      description: "12-lead ECG heart rhythm evaluation combined with fasting cholesterol screening.",
      image: "/ecg_chart_3d.png",
      checklist: ["Fast for 10 hours prior to blood draw.", "Avoid caffeine on test morning."]
    },
    {
      _id: "serv_cch_3", id: "serv_cch_3", hospitalId: "hosp_cch_2",
      name: "Brain MRI & Neuro Screening", category: "Specialized Screenings", fees: 210,
      description: "High-definition neurological MRI scan for headache, spine, and nerve evaluations.",
      image: "/brain_3d.png",
      checklist: ["Remove metallic accessories before entering MRI bay."]
    },
    {
      _id: "serv_amh_1", id: "serv_amh_1", hospitalId: "hosp_amh_3",
      name: "Pulmonary Lung & Chest X-Ray Pack", category: "Heart & Lung Check-up", fees: 130,
      description: "Combined spirometry PFT and digital Chest X-Ray respiratory evaluation at Apollo.",
      image: "/lungs_3d.png",
      checklist: ["Avoid inhaler 4 hours before testing if advised."]
    },
    {
      _id: "serv_amh_2", id: "serv_amh_2", hospitalId: "hosp_amh_3",
      name: "DNA Wellness & Thyroid Screening", category: "Specialized Screenings", fees: 185,
      description: "Genomic hereditary risk screen paired with T3, T4, and TSH hormone assay.",
      image: "/dna_3d.png",
      checklist: ["Morning blood sample recommended."]
    },
    {
      _id: "serv_amh_3", id: "serv_amh_3", hospitalId: "hosp_amh_3",
      name: "Comprehensive Cardiac Checkup", category: "Laboratory Tests", fees: 140,
      description: "Full blood panel, HbA1c, lipid profile, and resting ECG wellness package.",
      image: "/heart_3d.png",
      checklist: ["Fast 8-10 hours prior; water permitted."]
    }
  ],
  appointments: []
};

const isDBConnected = () => mongoose.connection.readyState === 1;

// --- DOCTORS CONTROLLERS (Multi-Tenant Scoped) ---

export const getDoctors = async (req, res) => {
  const hospitalId = req.query.hospitalId || req.headers['x-hospital-id'] || req.hospitalId;

  if (isDBConnected()) {
    try {
      if (!hospitalId || !mongoose.Types.ObjectId.isValid(hospitalId)) {
        return res.json([]);
      }
      const docs = await DoctorProfile.find({ hospitalId });
      // Filter out any doctors whose linked staff user account is pending/disabled/suspended
      const docEmails = docs.map((d) => (d.email || '').toLowerCase()).filter(Boolean);
      const staffUsers = docEmails.length
        ? await User.find({ hospitalId, email: { $in: docEmails } }).select('email status')
        : [];
      const userStatusByEmail = new Map(
        staffUsers.map((u) => [(u.email || '').toLowerCase(), (u.status || 'active').toLowerCase()])
      );
      const activeDocs = docs.filter((d) => {
        const status = userStatusByEmail.get((d.email || '').toLowerCase());
        return !status || status === 'active' || status === 'approved';
      });
      res.json(activeDocs);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId ? String(hospitalId) : '';
    if (!targetHosp) {
      return res.json([]);
    }
    const sandboxUsers = Array.isArray(sandboxDB.users) ? sandboxDB.users : [];
    const statusByEmail = new Map(
      sandboxUsers
        .filter((u) => String(u.hospitalId || 'hosp_default_1') === targetHosp)
        .map((u) => [(u.email || '').toLowerCase(), (u.status || 'active').toLowerCase()])
    );
    const activeSandboxDocs = sandboxDB.doctors.filter((d) => {
      if (String(d.hospitalId || 'hosp_default_1') !== targetHosp) return false;
      const status = statusByEmail.get((d.email || '').toLowerCase());
      return !status || status === 'active' || status === 'approved';
    });
    res.json(activeSandboxDocs);
  }
};

export const onboardDoctor = async (req, res) => {
  const { name, gender, specialty, fees, email, bio, successRate, availableDays, availableSlots, image, password } = req.body;
  const hospitalId = req.hospitalId;

  if (!hospitalId) {
    return res.status(400).json({ message: 'Hospital context is required to onboard a doctor.' });
  }

  const cleanEmail = (email || '').toLowerCase().trim();
  const defaultImage = gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
  const resolvedImage = image || defaultImage;

  if (isDBConnected()) {
    try {
      if (cleanEmail) {
        const existingDoc = await DoctorProfile.findOne({ hospitalId, email: cleanEmail });
        const existingUser = await User.findOne({ email: cleanEmail });
        if (existingDoc || existingUser) {
          const samePass =
            existingUser && password
              ? await bcrypt.compare(password, existingUser.password || '')
              : false;
          if (samePass) {
            return res.status(409).json({
              code: 'DUPLICATE_ENTRY',
              section: 'Admin Staff & Doctor Onboarding',
              field: 'Email & Password',
              value: cleanEmail,
              message: `Doctor account "${cleanEmail}" with this exact password already exists in the hospital directory.`
            });
          }
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Admin Staff & Doctor Onboarding',
            field: 'Doctor Email',
            value: cleanEmail,
            message: `A practitioner or staff profile with email "${cleanEmail}" already exists.`
          });
        }
      }

      const doc = await DoctorProfile.create({
        hospitalId,
        name,
        gender: gender || 'Male',
        specialty,
        fees: Number(fees),
        email: cleanEmail,
        bio,
        successRate: successRate || "95%",
        availableDays: availableDays || ["Monday", "Wednesday"],
        availableSlots: availableSlots || ["09:00 AM", "11:00 AM"],
        image: resolvedImage,
        reviews: [{ name: "System", rating: 5, comment: "Practitioner profile onboarded successfully." }]
      });

      // Create matching credentials user account if not exists
      if (cleanEmail) {
        const userExists = await User.findOne({ email: cleanEmail });
        if (!userExists) {
          await User.create({
            email: cleanEmail,
            password: password || 'password',
            role: 'doctor',
            fullName: name,
            gender: gender || 'Male',
            hospitalId,
            status: 'active'
          });
        }
      }

      res.status(201).json(doc);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const duplicateSandboxDoc = cleanEmail && sandboxDB.doctors.find(
      (d) => (d.email || '').toLowerCase() === cleanEmail && (!d.hospitalId || d.hospitalId === hospitalId)
    );
    if (duplicateSandboxDoc) {
      return res.status(409).json({
        code: 'DUPLICATE_ENTRY',
        section: 'Admin Staff & Doctor Onboarding',
        field: 'Doctor Email',
        value: cleanEmail,
        message: `Doctor "${duplicateSandboxDoc.name || cleanEmail}" (${cleanEmail}) already exists in this hospital directory.`
      });
    }

    const newDoc = {
      _id: `doc_${Date.now()}`, 
      id: `doc_${Date.now()}`,
      hospitalId,
      name,
      gender: gender || 'Male',
      specialty,
      fees: Number(fees),
      email: cleanEmail,
      bio,
      successRate: successRate || "95%",
      availableDays: availableDays || ["Monday", "Wednesday"],
      availableSlots: availableSlots || ["09:00 AM", "11:00 AM"],
      image: resolvedImage,
      rating: 4.8,
      reviewsCount: 1,
      reviews: [{ name: "System", rating: 5, comment: "Practitioner profile onboarded successfully." }]
    };
    sandboxDB.doctors.push(newDoc);
    res.status(201).json(newDoc);
  }
};

export const pruneDoctor = async (req, res) => {
  const { id } = req.params;
  const { email } = req.query || {};
  const hospitalId = req.hospitalId;
  const cleanEmail = (email || '').toLowerCase().trim();

  if (isDBConnected()) {
    try {
      let doc = mongoose.Types.ObjectId.isValid(id)
        ? await DoctorProfile.findOneAndDelete({ _id: id, hospitalId })
        : null;
      if (!doc && cleanEmail) {
        doc = await DoctorProfile.findOneAndDelete({ email: cleanEmail, hospitalId });
      }
      if (!doc) {
        return res.status(404).json({ message: 'Doctor not found in this hospital' });
      }
      if (doc.email) {
        await User.findOneAndDelete({ email: doc.email.toLowerCase(), hospitalId });
      }
      res.json({ message: 'Doctor profile and credentials pruned successfully' });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const index = sandboxDB.doctors.findIndex(
      (d) =>
        ((d.id === id || d._id === id) || (cleanEmail && (d.email || '').toLowerCase() === cleanEmail)) &&
        String(d.hospitalId || 'hosp_default_1') === String(hospitalId)
    );
    if (index !== -1) {
      sandboxDB.doctors.splice(index, 1);
      res.json({ message: 'Doctor pruned successfully' });
    } else {
      res.status(404).json({ message: 'Doctor not found in sandbox' });
    }
  }
};

export const updateDoctorSchedule = async (req, res) => {
  const { id } = req.params;
  const { availableDays, availableSlots } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      const query = { _id: id };
      if (hospitalId) query.hospitalId = hospitalId;
      if (req.user?.email) query.email = req.user.email.toLowerCase();

      const doc = await DoctorProfile.findOneAndUpdate(
        query,
        { availableDays, availableSlots },
        { new: true }
      );
      if (!doc) return res.status(404).json({ message: 'Doctor profile not found in this hospital or unauthorized' });
      res.json(doc);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const doc = sandboxDB.doctors.find(d => (d.id === id || d._id === id) && d.hospitalId === targetHosp);
    if (!doc) {
      return res.status(404).json({ message: 'Doctor profile not found in this hospital' });
    }
    if (req.user?.email && doc.email && doc.email.toLowerCase() !== req.user.email.toLowerCase()) {
      return res.status(403).json({ message: 'Access denied: Cannot modify another doctor schedule.' });
    }
    doc.availableDays = availableDays;
    doc.availableSlots = availableSlots;
    res.json(doc);
  }
};

export const updateDoctorFees = async (req, res) => {
  const { id } = req.params;
  const { fees } = req.body;
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      const query = { _id: id };
      if (hospitalId) query.hospitalId = hospitalId;
      if (req.user?.email) query.email = req.user.email.toLowerCase();

      const doc = await DoctorProfile.findOneAndUpdate(
        query,
        { fees: Number(fees) },
        { new: true }
      );
      if (!doc) return res.status(404).json({ message: 'Doctor profile not found in this hospital or unauthorized' });
      res.json(doc);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    const doc = sandboxDB.doctors.find(d => (d.id === id || d._id === id) && d.hospitalId === targetHosp);
    if (!doc) {
      return res.status(404).json({ message: 'Doctor profile not found in this hospital' });
    }
    if (req.user?.email && doc.email && doc.email.toLowerCase() !== req.user.email.toLowerCase()) {
      return res.status(403).json({ message: 'Access denied: Cannot modify another doctor consultation fee.' });
    }
    doc.fees = Number(fees);
    res.json(doc);
  }
};

// --- SERVICES CONTROLLERS (Multi-Tenant Scoped) ---

export const getServices = async (req, res) => {
  const hospitalId = req.hospitalId || req.query.hospitalId || req.headers['x-hospital-id'];

  if (isDBConnected()) {
    try {
      if (hospitalId && !mongoose.Types.ObjectId.isValid(hospitalId)) {
        return res.json([]);
      }
      const query = hospitalId ? { hospitalId } : {};
      const servs = await Service.find(query);
      res.json(servs);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const targetHosp = hospitalId || 'hosp_default_1';
    res.json(sandboxDB.services.filter(s => s.hospitalId === targetHosp));
  }
};

export const onboardService = async (req, res) => {
  const { name, category, fees, description, image, checklist } = req.body;
  const hospitalId = req.hospitalId;
  const cleanName = (name || '').trim();

  if (!hospitalId) {
    return res.status(400).json({ message: 'Hospital context is required to onboard a service.' });
  }
  if (!cleanName) {
    return res.status(400).json({ message: 'Diagnostic service name is required.' });
  }

  if (isDBConnected()) {
    try {
      const existingServ = await Service.findOne({
        hospitalId,
        name: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      });
      if (existingServ) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Diagnostic Services Management',
          field: 'Service Name',
          value: cleanName,
          message: `Diagnostic service "${cleanName}" already exists in this hospital catalog.`
        });
      }

      const serv = await Service.create({
        hospitalId,
        name: cleanName,
        category,
        fees: Number(fees),
        description,
        image: image || "/blood_pressure_3d.png",
        checklist: checklist || ["Wear comfortable clothing."]
      });
      res.status(201).json(serv);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const existingSandboxServ = sandboxDB.services.find(
      (s) => (!s.hospitalId || s.hospitalId === hospitalId) && (s.name || '').trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (existingSandboxServ) {
      return res.status(409).json({
        code: 'DUPLICATE_ENTRY',
        section: 'Diagnostic Services Management',
        field: 'Service Name',
        value: cleanName,
        message: `Diagnostic service "${cleanName}" already exists in this hospital catalog.`
      });
    }

    const newServ = {
      _id: `serv_${Date.now()}`, 
      id: `serv_${Date.now()}`,
      hospitalId,
      name: cleanName,
      category,
      fees: Number(fees),
      description,
      image: image || "/blood_pressure_3d.png",
      checklist: checklist || ["Wear comfortable clothing."]
    };
    sandboxDB.services.push(newServ);
    res.status(201).json(newServ);
  }
};

// --- APPOINTMENTS CONTROLLERS (Multi-Tenant Scoped) ---

export const getPatientAppointments = async (req, res) => {
  const email = req.user.email.toLowerCase();
  const hospitalId = req.hospitalId || req.query.hospitalId;

  if (isDBConnected()) {
    try {
      const query = { patientEmail: email };
      if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
        query.hospitalId = hospitalId;
      }
      const apps = await MedicareAppointment.find(query).sort({ date: -1 });
      res.json(apps);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    let apps = sandboxDB.appointments.filter(a => a.patientEmail?.toLowerCase() === email);
    if (hospitalId) {
      apps = apps.filter(a => a.hospitalId === hospitalId);
    }
    res.json(apps);
  }
};

export const getDoctorAppointments = async (req, res) => {
  const email = req.user.email.toLowerCase();
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      const doc = await DoctorProfile.findOne({ email, hospitalId });
      if (doc) {
        const apps = await MedicareAppointment.find({
          hospitalId,
          $or: [
            { doctorId: doc._id },
            { doctorId: doc._id.toString() },
            { doctorId: doc.id }
          ]
        }).sort({ date: 1 });
        res.json(apps);
      } else {
        res.json([]);
      }
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const doc = sandboxDB.doctors.find(d => d.email.toLowerCase() === email && d.hospitalId === hospitalId);
    if (doc) {
      const apps = sandboxDB.appointments.filter(a => 
        (a.doctorId === doc._id || a.doctorId === doc.id) && a.hospitalId === hospitalId
      );
      res.json(apps);
    } else {
      res.json([]);
    }
  }
};

export const bookMedicareAppointment = async (req, res) => {
  const { doctorId, doctorName, serviceId, serviceName, type, date, slot, fees, paymentMethod, notes } = req.body;
  const patientName = req.user.fullName;
  const patientEmail = req.user.email.toLowerCase();
  const hospitalId = req.hospitalId;

  if (!hospitalId) {
    return res.status(400).json({ message: 'Hospital context is required to book an appointment.' });
  }

  if (isDBConnected()) {
    try {
      if (type === 'Doctor') {
        const overlap = await MedicareAppointment.findOne({
          hospitalId,
          doctorId,
          date,
          slot,
          status: { $ne: 'Cancelled' }
        });

        if (overlap) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Appointment Scheduling',
            field: 'Doctor Timeslot',
            value: `${date} • ${slot}`,
            message: `Timeslot "${slot}" on ${date} is already booked for ${doctorName || 'this doctor'}. Please choose another slot.`
          });
        }
      } else {
        const patientDiagDup = await MedicareAppointment.findOne({
          hospitalId,
          patientEmail,
          serviceId,
          date,
          slot,
          status: { $ne: 'Cancelled' }
        });
        if (patientDiagDup) {
          return res.status(409).json({
            code: 'DUPLICATE_ENTRY',
            section: 'Diagnostics Scheduling',
            field: 'Diagnostic Slot',
            value: `${serviceName || 'Test'} • ${date} • ${slot}`,
            message: `You already have a "${serviceName || 'Diagnostics'}" appointment booked on ${date} at ${slot}.`
          });
        }
      }

      const app = await MedicareAppointment.create({
        hospitalId,
        patientName,
        patientEmail,
        patientPhone: req.body.patientPhone || "+1 555-0198",
        doctorId,
        doctorName,
        serviceId,
        serviceName,
        type,
        date,
        slot,
        fees: Number(fees),
        paymentMethod,
        paymentStatus: paymentMethod === 'Stripe' ? 'Paid' : 'Pending',
        status: paymentMethod === 'Stripe' ? 'Confirmed' : 'Pending',
        notes
      });
      res.status(201).json(app);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    if (type === 'Doctor') {
      const overlap = sandboxDB.appointments.some(a => 
        a.hospitalId === hospitalId && a.doctorId === doctorId && a.date === date && a.slot === slot && a.status !== 'Cancelled'
      );

      if (overlap) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Appointment Scheduling',
          field: 'Doctor Timeslot',
          value: `${date} • ${slot}`,
          message: `Timeslot "${slot}" on ${date} is already booked for ${doctorName || 'this doctor'}. Please choose another slot.`
        });
      }
    } else {
      const patientDiagDup = sandboxDB.appointments.some(
        (a) =>
          a.hospitalId === hospitalId &&
          a.patientEmail?.toLowerCase() === patientEmail &&
          a.serviceId === serviceId &&
          a.date === date &&
          a.slot === slot &&
          a.status !== 'Cancelled'
      );
      if (patientDiagDup) {
        return res.status(409).json({
          code: 'DUPLICATE_ENTRY',
          section: 'Diagnostics Scheduling',
          field: 'Diagnostic Slot',
          value: `${serviceName || 'Test'} • ${date} • ${slot}`,
          message: `You already have a "${serviceName || 'Diagnostics'}" appointment booked on ${date} at ${slot}.`
        });
      }
    }

    const newApp = {
      _id: `app_${Date.now()}`, 
      id: `app_${Date.now()}`,
      hospitalId,
      patientName,
      patientEmail,
      patientPhone: req.body.patientPhone || "+1 555-0198",
      doctorId,
      doctorName,
      serviceId,
      serviceName,
      type,
      date,
      slot,
      fees: Number(fees),
      paymentMethod,
      paymentStatus: paymentMethod === 'Stripe' ? 'Paid' : 'Pending',
      status: paymentMethod === 'Stripe' ? 'Confirmed' : 'Pending',
      notes
    };
    sandboxDB.appointments.unshift(newApp);
    res.status(201).json(newApp);
  }
};

export const updateAppointmentStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const user = req.user;
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    try {
      let app = await MedicareAppointment.findById(id);
      if (!app) {
        app = await MedicareAppointment.findOne({ $or: [{ _id: id }, { id }] });
      }

      if (app) {
        const userRole = (user.role || '').toUpperCase();
        if (userRole === 'PATIENT') {
          if (app.patientEmail.toLowerCase() !== user.email.toLowerCase()) {
            return res.status(403).json({ message: 'You are only authorized to manage your own appointments.' });
          }
          if (status !== 'Cancelled') {
            return res.status(400).json({ message: 'Patients can only cancel appointments.' });
          }
        } else if (hospitalId && app.hospitalId && app.hospitalId.toString() !== hospitalId.toString()) {
          return res.status(403).json({ message: 'Access denied: Appointment belongs to another hospital.' });
        }

        app.status = status;
        if (status === 'Completed') {
          app.paymentStatus = 'Paid';
        }
        await app.save();
        res.json(app);
      } else {
        res.status(404).json({ message: 'Appointment not found' });
      }
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const app = sandboxDB.appointments.find(a => a._id === id || a.id === id);
    if (app) {
      const userRole = (user.role || '').toUpperCase();
      if (userRole === 'PATIENT') {
        if (app.patientEmail.toLowerCase() !== user.email.toLowerCase()) {
          return res.status(403).json({ message: 'You are only authorized to manage your own appointments.' });
        }
        if (status !== 'Cancelled') {
          return res.status(400).json({ message: 'Patients can only cancel appointments.' });
        }
      } else if (hospitalId && app.hospitalId && app.hospitalId.toString() !== hospitalId.toString()) {
        return res.status(403).json({ message: 'Access denied: Appointment belongs to another hospital.' });
      }

      app.status = status;
      if (status === 'Completed') {
        app.paymentStatus = 'Paid';
      }
      res.json(app);
    } else {
      res.status(404).json({ message: 'Appointment not found' });
    }
  }
};

export const getMedicareAdminStats = async (req, res) => {
  const hospitalId = req.hospitalId;

  if (isDBConnected()) {
    if (!mongoose.Types.ObjectId.isValid(hospitalId)) {
      return res.json({
        totalRegisteredUsers: 0,
        totalActiveDoctors: 0,
        combinedEarnings: 0,
        platformAppointments: 0,
        appointments: []
      });
    }
    try {
      const [totalDocs, totalApps, apps] = await Promise.all([
        DoctorProfile.countDocuments({ hospitalId }),
        MedicareAppointment.countDocuments({ hospitalId }),
        MedicareAppointment.find({ hospitalId })
      ]);

      const combinedEarnings = apps
        .filter(a => a.status === 'Completed' || a.paymentStatus === 'Paid')
        .reduce((sum, a) => sum + a.fees, 0);

      const patientEmails = new Set(apps.map(a => a.patientEmail.toLowerCase()));
      
      res.json({
        totalRegisteredUsers: patientEmails.size,
        totalActiveDoctors: totalDocs,
        combinedEarnings,
        platformAppointments: totalApps,
        appointments: apps
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  } else {
    const hId = hospitalId || 'hosp_default_1';
    const totalDocs = sandboxDB.doctors.filter(d => d.hospitalId === hId).length;
    const apps = sandboxDB.appointments.filter(a => a.hospitalId === hId);
    const combinedEarnings = apps
      .filter(a => a.status === 'Completed' || a.paymentStatus === 'Paid')
      .reduce((sum, a) => sum + a.fees, 0);
    const patientEmails = new Set(apps.map(a => a.patientEmail.toLowerCase()));

    res.json({
      totalRegisteredUsers: patientEmails.size,
      totalActiveDoctors: totalDocs,
      combinedEarnings,
      platformAppointments: apps.length,
      appointments: apps
    });
  }
};
