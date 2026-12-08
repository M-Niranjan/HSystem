import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { getApiUrl } from '../../utils/api';
import { cachedGet, invalidateCache } from '../../utils/requestCache';
import {
  DEFAULT_SEEDED_HOSPITALS,
  getOfflineActiveHospitalsPayload,
  mergeServerHospitalsWithLocal
} from '../../utils/localHospitals';
import {
  buildDuplicateConflictPayload,
  extractAxiosDuplicatePayload
} from '../../utils/duplicatePopup';

const API_URL = getApiUrl();

const FALLBACK_DOCTORS = [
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
];

const FALLBACK_SERVICES = [
  {
    _id: "serv_1", id: "serv_1",
    name: "Blood Pressure (BP) Check", category: "Basic Health Check-up", fees: 15,
    description: "Routine blood pressure measurement to evaluate heart health and screen for hypertension.",
    image: "/blood_pressure_3d.png",
    checklist: ["Relax for 5 minutes before the test.", "Avoid caffeine or smoking 30 minutes prior.", "Sit with back supported and feet flat."]
  },
  {
    _id: "serv_2", id: "serv_2",
    name: "Body Weight & BMI Check", category: "Basic Health Check-up", fees: 10,
    description: "Assessment of body weight, height, and calculation of Body Mass Index (BMI) to evaluate weight category.",
    image: "/weight_scale_3d.png",
    checklist: ["Wear lightweight clothing.", "Remove heavy shoes or items from pockets."]
  },
  {
    _id: "serv_3", id: "serv_3",
    name: "Blood Sugar Test", category: "Basic Health Check-up", fees: 20,
    description: "Rapid finger-stick blood glucose test to measure active blood sugar levels.",
    image: "/blood_sugar_3d.png",
    checklist: ["Wash hands thoroughly.", "Inform if you have eaten in the last 2 hours."]
  },
  {
    _id: "serv_4", id: "serv_4",
    name: "Temperature Check", category: "Basic Health Check-up", fees: 5,
    description: "Body temperature measurement using digital thermometer to check for fever or infection.",
    image: "/thermometer_3d.png",
    checklist: ["Avoid drinking hot or cold liquids 10 minutes prior.", "Ensure forehead/underarm is dry."]
  },
  {
    _id: "serv_5", id: "serv_5",
    name: "Heart Rate/Pulse Check", category: "Basic Health Check-up", fees: 10,
    description: "Assessment of resting heart rate and rhythm to check cardiovascular fitness.",
    image: "/pulse_rate_3d.png",
    checklist: ["Remain resting quietly for 5 minutes.", "Avoid talking during measurement."]
  },
  {
    _id: "serv_6", id: "serv_6",
    name: "Complete Blood Count (CBC)", category: "Laboratory Tests", fees: 45,
    description: "Comprehensive evaluation of red blood cells, white blood cells, platelets, and hemoglobin levels.",
    image: "/blood_vials_3d.png",
    checklist: ["No fasting required.", "Hydrate well before the blood draw.", "Inform about any medications."]
  },
  {
    _id: "serv_7", id: "serv_7",
    name: "Blood Sugar (Fasting/PP)", category: "Laboratory Tests", fees: 25,
    description: "Measures glucose levels after fasting and 2 hours post-meal to screen for diabetes.",
    image: "/blood_sugar_3d.png",
    checklist: ["Fast for 8-12 hours for fasting test.", "For PP, have a meal exactly 2 hours before the second draw.", "Do not eat or drink during the wait."]
  },
  {
    _id: "serv_8", id: "serv_8",
    name: "Lipid Profile (Cholesterol)", category: "Laboratory Tests", fees: 55,
    description: "Measures HDL, LDL, triglycerides, and total cholesterol to evaluate cardiovascular risk.",
    image: "/cholesterol_3d.png",
    checklist: ["Fast for 9-12 hours prior to the test.", "Water is permitted during fasting.", "Avoid high-fat meals the night before."]
  },
  {
    _id: "serv_9", id: "serv_9",
    name: "Liver Function Test (LFT)", category: "Laboratory Tests", fees: 60,
    description: "Measures enzymes, proteins, and bilirubin to evaluate liver health and function.",
    image: "/blood_vials_3d.png",
    checklist: ["No strict fasting needed, but recommended 4-6 hours.", "Inform if taking regular medications."]
  },
  {
    _id: "serv_10", id: "serv_10",
    name: "Kidney Function Test (KFT)", category: "Laboratory Tests", fees: 50,
    description: "Measures blood urea, nitrogen, creatinine, and electrolytes to evaluate kidney filtration.",
    image: "/blood_vials_3d.png",
    checklist: ["Fasting is not strictly required.", "Drink normal amounts of water.", "Avoid eating large amounts of meat before."]
  },
  {
    _id: "serv_11", id: "serv_11",
    name: "Urine Analysis", category: "Laboratory Tests", fees: 20,
    description: "Chemical and microscopic examination of urine to detect infections, kidney disorders, or diabetes.",
    image: "/urine_test_3d.png",
    checklist: ["Collect mid-stream clean catch sample.", "Use the sterile container provided.", "Inform if menstruating."]
  },
  {
    _id: "serv_12", id: "serv_12",
    name: "ECG (Electrocardiogram)", category: "Heart & Lung Check-up", fees: 65,
    description: "Records electrical activity of the heart to check for abnormal rhythms and cardiovascular distress.",
    image: "/ecg_chart_3d.png",
    checklist: ["Avoid applying body lotions or creams.", "Wear comfortable clothing that allows electrode placement.", "Inform about pacemakers."]
  },
  {
    _id: "serv_13", id: "serv_13",
    name: "Chest X-Ray", category: "Heart & Lung Check-up", fees: 80,
    description: "Radiological imaging of the chest to check lungs, heart size, and surrounding structures.",
    image: "/xray_film_3d.png",
    checklist: ["Remove all metallic jewelry and shirts with metal buttons.", "Notify the technologist if pregnant.", "Be prepared to hold breath."]
  },
  {
    _id: "serv_14", id: "serv_14",
    name: "Pulmonary Function Test (PFT)", category: "Heart & Lung Check-up", fees: 95,
    description: "Measures lung volume, capacity, and rates of flow to assess respiratory function.",
    image: "/lungs_3d.png",
    checklist: ["Avoid heavy meals 2 hours before.", "Do not use bronchodilator inhalers for 4-6 hours.", "Wear non-restrictive clothing."]
  },
  {
    _id: "serv_15", id: "serv_15",
    name: "Diabetes Screening", category: "Specialized Screenings", fees: 40,
    description: "Comprehensive screening including HbA1c test to evaluate average blood sugar over 3 months.",
    image: "/blood_sugar_3d.png",
    checklist: ["Fasting is not required for HbA1c.", "Drink water normally.", "Inform if you have history of anemia."]
  },
  {
    _id: "serv_16", id: "serv_16",
    name: "Hypertension Screening", category: "Specialized Screenings", fees: 30,
    description: "Multi-reading blood pressure analysis and lifestyle assessment to identify chronic high blood pressure.",
    image: "/blood_pressure_3d.png",
    checklist: ["Avoid strenuous exercise 1 hour before.", "Do not consume caffeine or nicotine.", "Rest quietly before readings."]
  },
  {
    _id: "serv_17", id: "serv_17",
    name: "Thyroid Function Test", category: "Specialized Screenings", fees: 55,
    description: "Measures T3, T4, and TSH levels to evaluate thyroid gland activity and metabolic health.",
    image: "/thyroid_3d.png",
    checklist: ["No fasting required.", "Recommended to test in the morning.", "Inform if taking thyroid medications."]
  },
  {
    _id: "serv_18", id: "serv_18",
    name: "Cancer Screening", category: "Specialized Screenings", fees: 150,
    description: "Basic tumor marker panel (such as PSA for men or CA-125 for women) and preventative consult.",
    image: "/dna_3d.png",
    checklist: ["No fasting required.", "Discuss family history of cancer.", "Review age-specific screening guidelines."]
  },
  {
    _id: "serv_19", id: "serv_19",
    name: "Eye Examination", category: "Specialized Screenings", fees: 50,
    description: "Visual acuity assessment, refraction testing, and screening for glaucoma or cataracts.",
    image: "/eye_chart_3d.png",
    checklist: ["Bring current prescription glasses or contacts.", "Be prepared for temporary pupil dilation.", "Wear sunglasses after."]
  },
  {
    _id: "serv_20", id: "serv_20",
    name: "Dental Check-up", category: "Specialized Screenings", fees: 45,
    description: "Comprehensive check of teeth, gums, and oral hygiene, including plaque check.",
    image: "/brain_3d.png",
    checklist: ["Brush teeth prior to appointment.", "Bring list of current oral care products.", "Inform if pregnant."]
  },
  {
    _id: "serv_21", id: "serv_21",
    name: "General Physician Review", category: "Doctor Consultation", fees: 60,
    description: "Detailed medical review, checking vital stats, medical history, and counseling by a general physician.",
    image: "/heart_3d.png",
    checklist: ["Bring list of active medications.", "Gather previous medical records and reports.", "Write down questions."]
  },
  {
    _id: "serv_22", id: "serv_22",
    name: "Specialist Consultation (if required)", category: "Doctor Consultation", fees: 120,
    description: "Dedicated consultation with a specialized medical expert (Cardiology, Neurology, etc.) based on initial triage.",
    image: "/heart_3d.png",
    checklist: ["Obtain general physician referral.", "Bring diagnostic lab reports.", "Prepare symptom timeline."]
  },
  {
    _id: "serv_23", id: "serv_23",
    name: "Health Risk Assessment", category: "Doctor Consultation", fees: 35,
    description: "Evaluation of lifestyle factors, genetic history, and biometrics to assess long-term health risks.",
    image: "/dna_3d.png",
    checklist: ["Fill out the online intake questionnaire.", "Provide family medical history.", "Be honest about lifestyle habits."]
  },
  {
    _id: "serv_24", id: "serv_24",
    name: "Lifestyle & Diet Advice", category: "Doctor Consultation", fees: 40,
    description: "Personalized counseling by clinical experts to align diet, exercise, and sleep patterns with health goals.",
    image: "/dna_3d.png",
    checklist: ["Keep a 3-day food diary before consultation.", "List physical activities and constraints.", "State dietary preferences."]
  },
  {
    _id: "serv_25", id: "serv_25",
    name: "Vaccination Review", category: "Preventive Care", fees: 30,
    description: "Assessment of immunization history and recommendations for age-specific vaccines (Flu, Tdap, Shingles, etc.).",
    image: "/blood_vials_3d.png",
    checklist: ["Bring childhood or past immunization booklets.", "Inform if traveling abroad soon.", "List allergy history."]
  },
  {
    _id: "serv_26", id: "serv_26",
    name: "Nutrition Counseling", category: "Preventive Care", fees: 50,
    description: "Clinical guidance on macro/micronutrient intake, weight management, and custom meal planning.",
    image: "/dna_3d.png",
    checklist: ["Bring recent lipid and HbA1c reports.", "Note dietary allergies or restrictions.", "Outline typical daily routine."]
  },
  {
    _id: "serv_27", id: "serv_27",
    name: "Fitness Assessment", category: "Preventive Care", fees: 45,
    description: "Evaluation of cardiovascular endurance, flexibility, and muscle strength to design a safe exercise program.",
    image: "/pulse_rate_3d.png",
    checklist: ["Wear athletic shoes and clothing.", "Avoid heavy food for 2 hours.", "Report joint or back pain to therapist."]
  },
  {
    _id: "serv_28", id: "serv_28",
    name: "Mental Health Screening", category: "Preventive Care", fees: 40,
    description: "Standardized screening questionnaires (PHQ-9, GAD-7) and counselor discussion for anxiety, depression, and stress.",
    image: "/brain_3d.png",
    checklist: ["Find a quiet space if doing online consult.", "Be ready to share current emotional states.", "Self-assessments are confidential."]
  },
  {
    _id: "serv_29", id: "serv_29",
    name: "Comprehensive Health Report", category: "Health Report", fees: 50,
    description: "Compilation of all laboratory, heart-lung, and physical metrics into a single, structured digital health record.",
    image: "/dna_3d.png",
    checklist: ["Complete all diagnostic procedures first.", "Report is published online to your portal within 24-48 hours.", "Requires physician signature."]
  },
  {
    _id: "serv_30", id: "serv_30",
    name: "Doctor Recommendations", category: "Health Report", fees: 40,
    description: "Personalized medical insights, lifestyle recommendations, and prescription guidelines based on health test results.",
    image: "/brain_3d.png",
    checklist: ["Available after comprehensive check-up completes.", "Review instructions carefully before starting therapies.", "Follow up if side effects occur."]
  },
  {
    _id: "serv_31", id: "serv_31",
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
];

const getAuthHeaders = (hospitalId) => {
  const token = localStorage.getItem('sh_token');
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (hospitalId) headers['x-hospital-id'] = hospitalId;
  return { headers };
};

const HOSPITAL_OVERRIDES_KEY = 'sh_hospital_contact_overrides';

const readHospitalOverrides = () => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(HOSPITAL_OVERRIDES_KEY) : null;
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeHospitalOverride = (hospital) => {
  if (!hospital) return;
  try {
    const map = readHospitalOverrides();
    const key = hospital._id || hospital.hospitalCode || 'hosp_default_1';
    map[key] = {
      ...(map[key] || {}),
      ...hospital,
      contactEmail: hospital.email || hospital.contactEmail || map[key]?.contactEmail
    };
    localStorage.setItem(HOSPITAL_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues
  }
};

const clearHospitalOverride = (hospital) => {
  if (!hospital) return;
  try {
    const map = readHospitalOverrides();
    const keys = [hospital._id, hospital.hospitalCode].filter(Boolean);
    keys.forEach((k) => {
      delete map[k];
    });
    localStorage.setItem(HOSPITAL_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues
  }
};

const mergeHospitalOverride = (hospital) => {
  if (!hospital) return hospital;
  const map = readHospitalOverrides();
  const ov = (hospital._id && map[hospital._id]) || (hospital.hospitalCode && map[hospital.hospitalCode]);
  if (!ov) return hospital;
  return {
    ...hospital,
    ...(ov.hospitalName ? { hospitalName: ov.hospitalName, name: ov.hospitalName } : {}),
    ...(ov.email ? { email: ov.email, contactEmail: ov.email } : {}),
    ...(ov.phone ? { phone: ov.phone } : {}),
    ...(ov.address ? { address: ov.address } : {}),
    ...(ov.city ? { city: ov.city } : {}),
    ...(ov.state ? { state: ov.state } : {}),
    ...(ov.postalCode ? { postalCode: ov.postalCode } : {})
  };
};

const getInitialSavedHospital = () => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('sh_selected_hospital') : null;
    return raw ? mergeHospitalOverride(JSON.parse(raw)) : null;
  } catch (_e) {
    return null;
  }
};

const initialState = {
  // Navigation / Custom Router State
  currentView: 'patient-home', // patient-home, doctor-profile, diagnostics, my-appointments, doctor-dashboard, admin-panel, super-admin-dashboard, hospital-registration
  patientDashboardTab: 'overview',
  selectedDoctorId: null,
  selectedServiceId: null,

  publicHospitals: [],
  pendingHospitalsCount: 0,
  selectedHospital: getInitialSavedHospital(),

  doctors: [],
  services: [],
  appointments: [],
  adminStats: null,
  loading: false,
  error: null,
  bookingSuccess: false,
  toast: null,
  duplicatePopup: null
};

export const sanitizeDoctorImage = (doc) => {
  if (!doc) return doc;
  const name = (doc.name || '').toLowerCase();
  let img = doc.image;
  
  // If img is already a data URL (from camera/upload) or local relative path that is valid, preserve it
  if (img && (img.startsWith('data:image/') || img.startsWith('blob:') || img.startsWith('/doctor_'))) {
    // If it's the old generic default, upgrade it based on gender
    if (img === '/doctor_default.jpg') {
      img = doc.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
    }
    return { ...doc, image: img };
  }

  if (!img || img.includes('unsplash.com') || img.startsWith('http') || img.includes('photo-')) {
    if (name.includes('shalini') || name.includes('sharma')) {
      img = '/doctor_shalini_sharma.jpg';
    } else if (name.includes('rajesh') || name.includes('malhotra')) {
      img = '/doctor_rajesh_malhotra.jpg';
    } else if (name.includes('ananya') || name.includes('sen')) {
      img = '/doctor_ananya_sen.jpg';
    } else if (name.includes('amit') || name.includes('verma')) {
      img = '/doctor_amit_verma.jpg';
    } else if (name.includes('divya') || name.includes('patel')) {
      img = '/doctor_divya_patel.jpg';
    } else if (name.includes('sanjay') || name.includes('gupta')) {
      img = '/doctor_sanjay_gupta.jpg';
    } else if (doc.gender === 'Female') {
      img = '/doctor_female_default.jpg';
    } else if (doc.gender === 'Male') {
      img = '/doctor_male_default.jpg';
    } else {
      const femaleHints = ['mrs', 'ms', 'miss', 'dr. shalini', 'dr. ananya', 'dr. divya', 'priya', 'pooja', 'sneha', 'neha', 'anita', 'sunita', 'kavita', 'deepa', 'swati', 'sarah', 'emily', 'jessica', 'maria', 'elizabeth', 'rachel', 'lisa', 'laura', 'anna'];
      img = femaleHints.some(h => name.includes(h)) ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
    }
  }
  return { ...doc, image: img };
};

// --- ASYNC THUNKS ---

export const fetchPublicHospitalsThunk = createAsyncThunk(
  'medicare/fetchPublicHospitals',
  async () => {
    try {
      const data = await cachedGet(
        'medicare:publicHospitals',
        async () => {
          const response = await axios.get(`${API_URL}/hospitals/public`);
          return response.data;
        },
        { ttlMs: 25000 }
      );
      const list = Array.isArray(data) 
        ? data 
        : (data?.hospitals || []);
      const normalized = mergeServerHospitalsWithLocal(
        list.map(h => ({
          ...h,
          name: h.name || h.hospitalName || 'Hospital',
          hospitalName: h.hospitalName || h.name || 'Hospital',
          email: h.email || h.contactEmail || '',
          contactEmail: h.contactEmail || h.email || ''
        })),
        { onlyActive: true }
      );
      const offlinePending = getOfflineActiveHospitalsPayload()?.pendingCount || 0;
      return {
        hospitals: normalized,
        pendingCount: Math.max(data?.pendingCount || 0, offlinePending)
      };
    } catch (error) {
      console.warn('Backend server offline or unreachable. Using fallback public hospitals list:', error.message);
      const offline = getOfflineActiveHospitalsPayload();
      const baseList = offline.hospitals?.length ? offline.hospitals : [];
      return {
        hospitals: baseList.map(mergeHospitalOverride),
        pendingCount: offline.pendingCount || 0
      };
    }
  }
);

export const fetchHospitalProfileThunk = createAsyncThunk(
  'medicare/fetchHospitalProfile',
  async (targetHospitalId, { getState }) => {
    const state = getState();
    const currentSelected = state.medicare?.selectedHospital;
    const hospId = targetHospitalId || state.auth?.user?.hospitalId || currentSelected?._id;
    try {
      const response = await axios.get(`${API_URL}/hospitals/profile`, getAuthHeaders(hospId));
      const h = response.data?.hospital;
      if (h) {
        return {
          ...h,
          name: h.name || h.hospitalName || currentSelected?.name || 'MediCare+ Central Hospital',
          hospitalName: h.hospitalName || h.name || currentSelected?.hospitalName || 'MediCare+ Central Hospital',
          email: h.email || h.contactEmail || '',
          contactEmail: h.contactEmail || h.email || ''
        };
      }
    } catch {
      // Fallback to selected hospital or local override in sandbox/offline mode
    }
    const base = currentSelected || {
      _id: hospId || 'hosp_default_1',
      name: state.auth?.user?.hospitalName || 'MediCare+ Central Hospital',
      hospitalName: state.auth?.user?.hospitalName || 'MediCare+ Central Hospital',
      hospitalCode: state.auth?.user?.hospitalCode || 'MED-001',
      email: 'support@medicareplus.health',
      contactEmail: 'support@medicareplus.health',
      phone: '1800-452-9000',
      address: '100 Medical Center Blvd',
      city: 'Metro City',
      state: 'Central',
      postalCode: '110001'
    };
    return mergeHospitalOverride(base);
  }
);

export const updateHospitalProfileThunk = createAsyncThunk(
  'medicare/updateHospitalProfile',
  async (payload, { getState, rejectWithValue, dispatch }) => {
    const state = getState();
    const currentSelected = state.medicare?.selectedHospital;
    const hospId = payload.hospitalId || state.auth?.user?.hospitalId || currentSelected?._id || 'hosp_default_1';
    try {
      const response = await axios.put(`${API_URL}/hospitals/profile`, payload, getAuthHeaders(hospId));
      const serverHosp = response.data?.hospital || {};
      const merged = {
        ...(currentSelected || {}),
        ...serverHosp,
        _id: serverHosp._id || hospId,
        name: serverHosp.name || serverHosp.hospitalName || payload.hospitalName || currentSelected?.name || 'MediCare+ Central Hospital',
        hospitalName: serverHosp.hospitalName || serverHosp.name || payload.hospitalName || currentSelected?.hospitalName || 'MediCare+ Central Hospital',
        email: serverHosp.email || payload.email || currentSelected?.email || 'support@medicareplus.health',
        contactEmail: serverHosp.contactEmail || serverHosp.email || payload.email || currentSelected?.contactEmail || 'support@medicareplus.health',
        phone: serverHosp.phone || payload.phone || currentSelected?.phone || '1800-452-9000',
        address: serverHosp.address ?? payload.address ?? currentSelected?.address ?? '',
        city: serverHosp.city ?? payload.city ?? currentSelected?.city ?? '',
        state: serverHosp.state ?? payload.state ?? currentSelected?.state ?? '',
        postalCode: serverHosp.postalCode ?? payload.postalCode ?? currentSelected?.postalCode ?? ''
      };
      if (response.data?.message?.includes('sandbox mode')) {
        writeHospitalOverride(merged);
      } else {
        clearHospitalOverride(merged);
      }
      return merged;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || !error.response) {
        const cleanEmail = (payload.email || '').trim().toLowerCase();
        const normPhone = (payload.phone || '').replace(/\D/g, '');
        const otherHospitals = (state.medicare?.publicHospitals || DEFAULT_SEEDED_HOSPITALS).filter(
          (h) => h && h._id !== hospId && h.hospitalCode !== currentSelected?.hospitalCode
        );
        const dupEmailHosp = cleanEmail && otherHospitals.find((h) => (h.email || h.contactEmail || '').toLowerCase() === cleanEmail);
        if (dupEmailHosp) {
          const popupPayload = buildDuplicateConflictPayload({
            section: 'Hospital Contact Settings',
            field: 'Main Contact Email',
            value: cleanEmail,
            message: `Email "${cleanEmail}" is already assigned to "${dupEmailHosp.hospitalName || dupEmailHosp.name}".`
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        }
        const dupPhoneHosp = normPhone.length >= 6 && otherHospitals.find((h) => (h.phone || '').replace(/\D/g, '') === normPhone);
        if (dupPhoneHosp) {
          const popupPayload = buildDuplicateConflictPayload({
            section: 'Hospital Contact Settings',
            field: 'Main Phone Number',
            value: payload.phone,
            message: `Phone number "${payload.phone}" is already registered to "${dupPhoneHosp.hospitalName || dupPhoneHosp.name}".`
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        }

        const offlineMerged = {
          ...(currentSelected || {}),
          _id: hospId,
          hospitalCode: currentSelected?.hospitalCode || state.auth?.user?.hospitalCode || 'MED-001',
          name: payload.hospitalName || currentSelected?.name || 'MediCare+ Central Hospital',
          hospitalName: payload.hospitalName || currentSelected?.hospitalName || 'MediCare+ Central Hospital',
          email: payload.email,
          contactEmail: payload.email,
          phone: payload.phone,
          ...(payload.address !== undefined ? { address: payload.address } : {}),
          ...(payload.city !== undefined ? { city: payload.city } : {}),
          ...(payload.state !== undefined ? { state: payload.state } : {}),
          ...(payload.postalCode !== undefined ? { postalCode: payload.postalCode } : {})
        };
        writeHospitalOverride(offlineMerged);
        return offlineMerged;
      }
      const dupPayload = extractAxiosDuplicatePayload(error, 'Hospital Contact Settings');
      if (dupPayload) {
        dispatch(showDuplicatePopup(dupPayload));
      }
      return rejectWithValue(error.response?.data?.message || 'Failed to update hospital contact details');
    }
  }
);

const STAFF_SCOPED_ROLES = ['doctor', 'hospital_admin', 'admin', 'nurse', 'receptionist', 'pharmacist', 'lab_technician'];

const isActiveDoctorStatus = (status) => {
  if (!status) return true;
  const s = String(status).toLowerCase();
  return s === 'active' || s === 'approved';
};

export const fetchDoctorsThunk = createAsyncThunk(
  'medicare/fetchDoctors',
  async (targetHospitalId, { getState }) => {
    const state = getState();
    const userRole = String(state.auth?.user?.role || '').toLowerCase();
    const userHospId = state.auth?.user?.hospitalId;
    const isStaffUser = STAFF_SCOPED_ROLES.includes(userRole);
    const hospId =
      targetHospitalId ||
      (isStaffUser ? userHospId : null) ||
      state.medicare?.selectedHospital?._id ||
      userHospId ||
      'hosp_default_1';

    let docs;
    try {
      const url = `${API_URL}/doctors?hospitalId=${hospId}`;
      const rawData = await cachedGet(
        `medicare:doctors:${hospId}`,
        async () => {
          const response = await axios.get(url, getAuthHeaders(hospId));
          return response.data;
        },
        { ttlMs: 20000 }
      );
      const raw = Array.isArray(rawData) ? rawData : [];
      // Strictly enforce hospitalId match on response so cross-tenant records never render
      docs = raw.filter(
        (d) =>
          d &&
          String(d.hospitalId || 'hosp_default_1') === String(hospId) &&
          isActiveDoctorStatus(d.status)
      );
    } catch (error) {
      console.warn('Backend server offline or unreachable. Using fallback local doctors list:', error.message);
      const localDocs = localStorage.getItem('sh_doctors');
      const rawDocs = localDocs ? JSON.parse(localDocs) : FALLBACK_DOCTORS;
      docs = rawDocs.filter(
        (d) =>
          d &&
          String(d.hospitalId || 'hosp_default_1') === String(hospId) &&
          isActiveDoctorStatus(d.status)
      );
    }

    // Strictly merge ONLY active registered doctors belonging to the active hospital
    try {
      const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
      const statusByEmail = new Map(
        mockUsers
          .filter((u) => String(u.hospitalId || 'hosp_default_1') === String(hospId))
          .map((u) => [(u.email || '').toLowerCase(), u.status])
      );
      // Remove any cached doctor whose local staff account for this hospital was deactivated/pending
      docs = docs.filter((d) => {
        const localStatus = statusByEmail.get((d.email || '').toLowerCase());
        return isActiveDoctorStatus(localStatus) && isActiveDoctorStatus(d.status);
      });

      const mockDoctors = mockUsers.filter(
        (u) =>
          String(u.role || '').toLowerCase() === 'doctor' &&
          Boolean(u.hospitalId) &&
          String(u.hospitalId) === String(hospId) &&
          isActiveDoctorStatus(u.status)
      );
      for (const md of mockDoctors) {
        if (!docs.some((d) => d.email?.toLowerCase() === md.email?.toLowerCase())) {
          docs.push({
            _id: md.id || md.uid,
            id: md.id || md.uid,
            hospitalId: hospId,
            name: md.fullName,
            specialty: md.specialization || md.department || 'General Medicine',
            fees: md.fees || 150,
            email: md.email,
            image: md.image,
            rating: 4.9,
            reviewsCount: 1,
            successRate: '98%',
            availableDays: md.availableDays || ['Monday', 'Wednesday', 'Friday'],
            availableSlots: md.availableSlots || ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM']
          });
        }
      }
    } catch (_err) {
      // Ignore localStorage parse errors
    }

    return (docs || []).map(sanitizeDoctorImage);
  }
);

export const onboardDoctorThunk = createAsyncThunk(
  'medicare/onboardDoctor',
  async (docData, { rejectWithValue, dispatch, getState }) => {
    const state = getState();
    const hospId = docData.hospitalId || state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    const scopedPayload = { ...docData, hospitalId: hospId };
    try {
      const response = await axios.post(`${API_URL}/doctors/onboard`, scopedPayload, getAuthHeaders(hospId));
      invalidateCache(`medicare:doctors:${hospId}`, 'medicare:adminStats');
      dispatch(fetchDoctorsThunk(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, onboarding doctor in local storage...');
        const doctors = JSON.parse(localStorage.getItem('sh_doctors') || JSON.stringify(FALLBACK_DOCTORS));
        const cleanDocEmail = (docData.email || '').trim().toLowerCase();
        const duplicateDoc = cleanDocEmail && doctors.find(
          (d) => (d.hospitalId || 'hosp_default_1') === hospId && (d.email || '').toLowerCase() === cleanDocEmail
        );
        if (duplicateDoc) {
          const popupPayload = buildDuplicateConflictPayload({
            section: 'Admin Staff & Doctor Onboarding',
            field: 'Doctor Email',
            value: cleanDocEmail,
            message: `Doctor "${duplicateDoc.name || cleanDocEmail}" with email "${cleanDocEmail}" already exists in this hospital directory.`
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        }
        const newDoc = {
          _id: `doc_${Date.now()}`,
          id: `doc_${Date.now()}`,
          ...scopedPayload,
          hospitalId: hospId,
          rating: 5.0,
          reviewsCount: 0,
          reviews: []
        };
        doctors.push(newDoc);
        localStorage.setItem('sh_doctors', JSON.stringify(doctors));
        dispatch(fetchDoctorsThunk(hospId));
        return newDoc;
      }
      const dupPayload = extractAxiosDuplicatePayload(error, 'Admin Staff & Doctor Onboarding');
      if (dupPayload) {
        dispatch(showDuplicatePopup(dupPayload));
      }
      return rejectWithValue(error.response?.data?.message || 'Doctor onboarding failed');
    }
  }
);

export const pruneDoctorThunk = createAsyncThunk(
  'medicare/pruneDoctor',
  async (docPayload, { rejectWithValue, dispatch, getState }) => {
    const state = getState();
    const docId = typeof docPayload === 'object' ? docPayload?.id || docPayload?._id : docPayload;
    const docEmail = typeof docPayload === 'object' ? (docPayload?.email || '').toLowerCase().trim() : '';
    const hospId = state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    try {
      const query = docEmail ? `?email=${encodeURIComponent(docEmail)}` : '';
      const response = await axios.delete(`${API_URL}/doctors/${docId}${query}`, getAuthHeaders(hospId));
      invalidateCache(`medicare:doctors:${hospId}`, 'medicare:adminStats');
      dispatch(fetchDoctorsThunk(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, pruning doctor in local storage...');
        const doctors = JSON.parse(localStorage.getItem('sh_doctors') || JSON.stringify(FALLBACK_DOCTORS));
        const filtered = doctors.filter(
          (d) =>
            !(
              ((d._id === docId || d.id === docId) || (docEmail && (d.email || '').toLowerCase() === docEmail)) &&
              String(d.hospitalId || 'hosp_default_1') === String(hospId)
            )
        );
        localStorage.setItem('sh_doctors', JSON.stringify(filtered));
        dispatch(fetchDoctorsThunk(hospId));
        return { id: docId };
      }
      return rejectWithValue(error.response?.data?.message || 'Pruning doctor profile failed');
    }
  }
);

export const updateDoctorScheduleThunk = createAsyncThunk(
  'medicare/updateDoctorSchedule',
  async ({ id, availableDays, availableSlots }, { rejectWithValue, dispatch, getState }) => {
    const state = getState();
    const hospId = state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    try {
      const response = await axios.put(`${API_URL}/doctors/schedule/${id}`, { availableDays, availableSlots }, getAuthHeaders(hospId));
      invalidateCache(`medicare:doctors:${hospId}`);
      dispatch(fetchDoctorsThunk(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, updating doctor schedule in local storage...');
        const doctors = JSON.parse(localStorage.getItem('sh_doctors') || JSON.stringify(FALLBACK_DOCTORS));
        const updated = doctors.map(d => 
          ((d._id === id || d.id === id) && (d.hospitalId || 'hosp_default_1') === hospId)
            ? { ...d, availableDays, availableSlots }
            : d
        );
        localStorage.setItem('sh_doctors', JSON.stringify(updated));
        dispatch(fetchDoctorsThunk(hospId));
        return { id, availableDays, availableSlots };
      }
      return rejectWithValue(error.response?.data?.message || 'Updating doctor schedule failed');
    }
  }
);

export const updateDoctorFeesThunk = createAsyncThunk(
  'medicare/updateDoctorFees',
  async ({ id, fees }, { rejectWithValue, dispatch, getState }) => {
    const state = getState();
    const hospId = state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    try {
      const response = await axios.put(`${API_URL}/doctors/fees/${id}`, { fees }, getAuthHeaders(hospId));
      invalidateCache(`medicare:doctors:${hospId}`);
      dispatch(fetchDoctorsThunk(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, updating doctor fees in local storage...');
        const doctors = JSON.parse(localStorage.getItem('sh_doctors') || JSON.stringify(FALLBACK_DOCTORS));
        const updated = doctors.map(d => 
          ((d._id === id || d.id === id) && (d.hospitalId || 'hosp_default_1') === hospId)
            ? { ...d, fees: Number(fees) }
            : d
        );
        localStorage.setItem('sh_doctors', JSON.stringify(updated));
        dispatch(fetchDoctorsThunk(hospId));
        return { id, fees };
      }
      return rejectWithValue(error.response?.data?.message || 'Updating doctor fees failed');
    }
  }
);

export const fetchServicesThunk = createAsyncThunk(
  'medicare/fetchServices',
  async (targetHospitalId, { getState }) => {
    const state = getState();
    const hospId = targetHospitalId || state.medicare?.selectedHospital?._id || state.auth?.user?.hospitalId || 'hosp_default_1';
    try {
      const url = `${API_URL}/services?hospitalId=${hospId}`;
      return await cachedGet(
        `medicare:services:${hospId}`,
        async () => {
          const response = await axios.get(url, getAuthHeaders(hospId));
          return response.data;
        },
        { ttlMs: 25000 }
      );
    } catch (error) {
      console.warn('Backend server offline or unreachable. Using fallback local services list:', error.message);
      const localServices = localStorage.getItem('sh_services');
      const rawServices = localServices ? JSON.parse(localServices) : FALLBACK_SERVICES;
      return rawServices.filter((s) => (s.hospitalId || 'hosp_default_1') === hospId);
    }
  }
);

export const onboardServiceThunk = createAsyncThunk(
  'medicare/onboardService',
  async (servData, { rejectWithValue, dispatch, getState }) => {
    const state = getState();
    const hospId = servData.hospitalId || state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    try {
      const response = await axios.post(`${API_URL}/services/onboard`, { ...servData, hospitalId: hospId }, getAuthHeaders(hospId));
      invalidateCache(`medicare:services:${hospId}`, 'medicare:adminStats');
      dispatch(fetchServicesThunk(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, onboarding service in local storage...');
        const services = JSON.parse(localStorage.getItem('sh_services') || JSON.stringify(FALLBACK_SERVICES));
        const cleanName = (servData.name || '').trim();
        const existingServ = services.find(
          (s) => (s.hospitalId || 'hosp_default_1') === hospId && (s.name || '').trim().toLowerCase() === cleanName.toLowerCase()
        );
        if (existingServ) {
          const popupPayload = buildDuplicateConflictPayload({
            section: 'Diagnostic Services Management',
            field: 'Service Name',
            value: cleanName,
            message: `Diagnostic service "${cleanName}" already exists in this hospital catalog.`
          });
          dispatch(showDuplicatePopup(popupPayload));
          return rejectWithValue(popupPayload.message);
        }
        const newServ = {
          _id: `serv_${Date.now()}`,
          id: `serv_${Date.now()}`,
          ...servData,
          hospitalId: hospId,
          name: cleanName
        };
        services.push(newServ);
        localStorage.setItem('sh_services', JSON.stringify(services));
        dispatch(fetchServicesThunk(hospId));
        return newServ;
      }
      const dupPayload = extractAxiosDuplicatePayload(error, 'Diagnostic Services Management');
      if (dupPayload) {
        dispatch(showDuplicatePopup(dupPayload));
      }
      return rejectWithValue(error.response?.data?.message || 'Diagnostic service onboarding failed');
    }
  }
);

export const fetchPatientAppointmentsThunk = createAsyncThunk(
  'medicare/fetchPatientAppointments',
  async (_, { rejectWithValue, getState }) => {
    const state = getState();
    const hospId = state.medicare?.selectedHospital?._id;
    const patEmail = (state.auth?.user?.email || '').toLowerCase();
    try {
      const url = hospId ? `${API_URL}/appointments/patient?hospitalId=${hospId}` : `${API_URL}/appointments/patient`;
      const response = await axios.get(url, getAuthHeaders(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, loading patient appointments from local storage...');
        const appointments = JSON.parse(localStorage.getItem('sh_appointments') || '[]');
        return appointments.filter((a) => {
          const emailOk = !patEmail || (a.patientEmail || '').toLowerCase() === patEmail;
          const hospOk = !hospId || (a.hospitalId || 'hosp_default_1') === hospId;
          return emailOk && hospOk;
        });
      }
      return rejectWithValue(error.response?.data?.message || 'Failed to load patient appointments');
    }
  }
);

export const fetchDoctorAppointmentsThunk = createAsyncThunk(
  'medicare/fetchDoctorAppointments',
  async (_, { rejectWithValue, getState }) => {
    const state = getState();
    const hospId = state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    const docEmail = (state.auth?.user?.email || '').toLowerCase();
    const docName = (state.auth?.user?.fullName || '').toLowerCase();
    try {
      const response = await axios.get(`${API_URL}/appointments/doctor`, getAuthHeaders(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, loading doctor appointments from local storage...');
        const appointments = JSON.parse(localStorage.getItem('sh_appointments') || '[]');
        return appointments.filter((a) => {
          if ((a.hospitalId || 'hosp_default_1') !== hospId) return false;
          if (!docEmail && !docName) return true;
          return (
            (a.doctorEmail && a.doctorEmail.toLowerCase() === docEmail) ||
            (a.doctorName && a.doctorName.toLowerCase() === docName)
          );
        });
      }
      return rejectWithValue(error.response?.data?.message || 'Failed to load doctor visit queue');
    }
  }
);

export const bookMedicareAppointmentThunk = createAsyncThunk(
  'medicare/bookAppointment',
  async (appData, { getState, rejectWithValue, dispatch }) => {
    const state = getState();
    const hospId = appData.hospitalId || state.medicare?.selectedHospital?._id || state.auth?.user?.hospitalId;
    const payload = { ...appData, hospitalId: hospId };
    try {
      const response = await axios.post(`${API_URL}/appointments/book`, payload, getAuthHeaders(hospId));
      invalidateCache('medicare:adminStats', 'medicare:appointments');
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || error.response?.status === 404) {
        console.warn('Backend offline or unreachable, booking appointment in local storage...');
        const appointments = JSON.parse(localStorage.getItem('sh_appointments') || '[]');
        if (payload.type === 'Doctor') {
          const overlap = appointments.some(
            (a) =>
              (!hospId || !a.hospitalId || a.hospitalId === hospId) &&
              a.doctorId === payload.doctorId &&
              a.date === payload.date &&
              a.slot === payload.slot &&
              a.status !== 'Cancelled'
          );
          if (overlap) {
            const popupPayload = buildDuplicateConflictPayload({
              section: 'Appointment Scheduling',
              field: 'Doctor Timeslot',
              value: `${payload.date} • ${payload.slot}`,
              message: `Timeslot "${payload.slot}" on ${payload.date} is already booked for ${payload.doctorName || 'this doctor'}.`
            });
            dispatch(showDuplicatePopup(popupPayload));
            return rejectWithValue(popupPayload.message);
          }
        } else {
          const cleanPatEmail = (payload.patientEmail || '').trim().toLowerCase();
          const diagDup = appointments.some(
            (a) =>
              (!hospId || !a.hospitalId || a.hospitalId === hospId) &&
              (a.patientEmail || '').toLowerCase() === cleanPatEmail &&
              a.serviceId === payload.serviceId &&
              a.date === payload.date &&
              a.slot === payload.slot &&
              a.status !== 'Cancelled'
          );
          if (diagDup) {
            const popupPayload = buildDuplicateConflictPayload({
              section: 'Diagnostics Scheduling',
              field: 'Diagnostic Slot',
              value: `${payload.serviceName || 'Test'} • ${payload.date} • ${payload.slot}`,
              message: `You already have "${payload.serviceName || 'this diagnostic screening'}" scheduled on ${payload.date} at ${payload.slot}.`
            });
            dispatch(showDuplicatePopup(popupPayload));
            return rejectWithValue(popupPayload.message);
          }
        }

        const newAppointment = {
          _id: `app_${Date.now()}`,
          id: `app_${Date.now()}`,
          ...payload,
          paymentStatus: appData.paymentMethod === 'Stripe' ? 'Paid' : 'Pending',
          status: 'Confirmed'
        };
        appointments.unshift(newAppointment);
        localStorage.setItem('sh_appointments', JSON.stringify(appointments));
        return newAppointment;
      }
      const fallbackSection = payload.type === 'Diagnostics' ? 'Diagnostics Scheduling' : 'Appointment Scheduling';
      const dupPayload = extractAxiosDuplicatePayload(error, fallbackSection);
      if (dupPayload) {
        dispatch(showDuplicatePopup(dupPayload));
      }
      return rejectWithValue(error.response?.data?.message || error.message || 'Failed to book appointment. Please try again.');
    }
  }
);

export const updateAppointmentStatusThunk = createAsyncThunk(
  'medicare/updateStatus',
  async ({ id, status }, { rejectWithValue, getState }) => {
    const state = getState();
    const hospId = state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    try {
      const response = await axios.put(`${API_URL}/appointments/status/${id}`, { status }, getAuthHeaders(hospId));
      invalidateCache('medicare:adminStats', 'medicare:appointments');
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, updating appointment status in local storage...');
        const appointments = JSON.parse(localStorage.getItem('sh_appointments') || '[]');
        const updated = appointments.map(a => 
          ((a._id === id || a.id === id) && (a.hospitalId || 'hosp_default_1') === hospId)
            ? { ...a, status }
            : a
        );
        localStorage.setItem('sh_appointments', JSON.stringify(updated));
        
        const appointment = updated.find(a => a._id === id || a.id === id);
        return appointment || { _id: id, status };
      }
      return rejectWithValue(error.response?.data?.message || 'Failed to update status');
    }
  }
);

export const fetchMedicareAdminStatsThunk = createAsyncThunk(
  'medicare/fetchAdminStats',
  async (_, { rejectWithValue, getState }) => {
    const state = getState();
    const hospId = state.auth?.user?.hospitalId || state.medicare?.selectedHospital?._id || 'hosp_default_1';
    try {
      const response = await axios.get(`${API_URL}/admin/stats`, getAuthHeaders(hospId));
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        console.warn('Backend offline, generating scoped mock admin stats...');
        const appointments = JSON.parse(localStorage.getItem('sh_appointments') || '[]')
          .filter((a) => (a.hospitalId || 'hosp_default_1') === hospId);
        const docs = JSON.parse(localStorage.getItem('sh_doctors') || JSON.stringify(FALLBACK_DOCTORS))
          .filter((d) => (d.hospitalId || 'hosp_default_1') === hospId);
        return {
          appointments,
          totalActiveDoctors: docs.length,
          doctorsCount: docs.length,
          totalRegisteredUsers: new Set(appointments.map((a) => (a.patientEmail || '').toLowerCase()).filter(Boolean)).size,
          combinedEarnings: appointments.filter((a) => a.status === 'Completed' || a.paymentStatus === 'Paid').reduce((sum, a) => sum + (Number(a.fees) || 0), 0),
          revenue: appointments.reduce((sum, a) => sum + (a.fees || 0), 0),
          queriesCount: 0
        };
      }
      return rejectWithValue(error.response?.data?.message || 'Failed to load admin metrics');
    }
  }
);

// --- SLICE CONFIG ---
const medicareSlice = createSlice({
  name: 'medicare',
  initialState,
  reducers: {
    setView: (state, action) => {
      state.currentView = action.payload;
    },
    setPatientDashboardTab: (state, action) => {
      state.patientDashboardTab = action.payload;
      state.currentView = 'patient-dashboard';
    },
    viewDoctorProfile: (state, action) => {
      state.selectedDoctorId = action.payload;
      state.currentView = 'doctor-profile';
    },
    viewServiceDetails: (state, action) => {
      state.selectedServiceId = action.payload;
      state.currentView = 'diagnostics';
    },
    clearBookingState: (state) => {
      state.bookingSuccess = false;
    },
    clearMedicareError: (state) => {
      state.error = null;
    },
    setToast: (state, action) => {
      state.toast = action.payload;
    },
    clearToast: (state) => {
      state.toast = null;
    },
    showDuplicatePopup: (state, action) => {
      state.duplicatePopup = action.payload;
    },
    clearDuplicatePopup: (state) => {
      state.duplicatePopup = null;
    },
    setSelectedHospital: (state, action) => {
      const prevId = state.selectedHospital?._id;
      const nextId = action.payload?._id;
      if (prevId !== nextId) {
        state.doctors = [];
        state.services = [];
      }
      state.selectedHospital = action.payload;
      if (action.payload) {
        localStorage.setItem('sh_selected_hospital', JSON.stringify(action.payload));
      } else {
        localStorage.removeItem('sh_selected_hospital');
      }
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPublicHospitalsThunk.fulfilled, (state, action) => {
        state.loading = false;
        const list = Array.isArray(action.payload) ? action.payload : (action.payload?.hospitals || []);
        state.publicHospitals = list;
        state.pendingHospitalsCount = Array.isArray(action.payload) ? 0 : (action.payload?.pendingCount || 0);
        try {
          localStorage.setItem('sh_public_hospitals', JSON.stringify(list));
        } catch {
          // Ignore storage quota issues
        }
        if (!state.selectedHospital && list.length > 0) {
          state.selectedHospital = list[0];
          localStorage.setItem('sh_selected_hospital', JSON.stringify(list[0]));
        } else if (state.selectedHospital) {
          const fresh = list.find(
            (h) =>
              (h._id && state.selectedHospital._id && h._id === state.selectedHospital._id) ||
              (h.hospitalCode && state.selectedHospital.hospitalCode && h.hospitalCode === state.selectedHospital.hospitalCode)
          );
          if (fresh) {
            state.selectedHospital = { ...state.selectedHospital, ...fresh };
            localStorage.setItem('sh_selected_hospital', JSON.stringify(state.selectedHospital));
          } else if (list.length > 0) {
            state.selectedHospital = list[0];
            localStorage.setItem('sh_selected_hospital', JSON.stringify(list[0]));
          } else {
            state.selectedHospital = null;
            localStorage.removeItem('sh_selected_hospital');
          }
        }
      })
      .addCase(fetchDoctorsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.doctors = action.payload;
      })
      .addCase(fetchServicesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.services = action.payload;
      })
      .addCase(fetchPatientAppointmentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.appointments = action.payload;
      })
      .addCase(fetchDoctorAppointmentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.appointments = action.payload;
      })
      .addCase(bookMedicareAppointmentThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.bookingSuccess = true;
        state.appointments.unshift(action.payload);
      })
      .addCase(updateAppointmentStatusThunk.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload;
        state.appointments = state.appointments.map(a => 
          (a._id === updated._id || a.id === updated.id) ? updated : a
        );
        if (state.adminStats && state.adminStats.appointments) {
          state.adminStats.appointments = state.adminStats.appointments.map(a => 
            (a._id === updated._id || a.id === updated.id) ? updated : a
          );
        }
      })
      .addCase(fetchMedicareAdminStatsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.adminStats = action.payload;
      })
      .addCase('auth/logout', (state) => {
        state.doctors = [];
        state.appointments = [];
        state.adminStats = null;
        state.bookingSuccess = false;
      })
      .addCase(fetchHospitalProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        const h = action.payload;
        if (!h) return;
        const matchesSelected =
          !state.selectedHospital ||
          state.selectedHospital._id === h._id ||
          (state.selectedHospital.hospitalCode && state.selectedHospital.hospitalCode === h.hospitalCode);
        if (matchesSelected) {
          state.selectedHospital = { ...(state.selectedHospital || {}), ...h };
          try {
            localStorage.setItem('sh_selected_hospital', JSON.stringify(state.selectedHospital));
          } catch {
            // Ignore storage errors
          }
        }
      })
      .addCase(updateHospitalProfileThunk.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload;
        if (!updated) return;
        const matchesSelected =
          !state.selectedHospital ||
          state.selectedHospital._id === updated._id ||
          (state.selectedHospital.hospitalCode && state.selectedHospital.hospitalCode === updated.hospitalCode);
        if (matchesSelected) {
          state.selectedHospital = { ...(state.selectedHospital || {}), ...updated };
          try {
            localStorage.setItem('sh_selected_hospital', JSON.stringify(state.selectedHospital));
          } catch {
            // Ignore storage errors
          }
        }
        if (Array.isArray(state.publicHospitals) && state.publicHospitals.length > 0) {
          state.publicHospitals = state.publicHospitals.map((h) => {
            const match =
              (h._id && updated._id && h._id === updated._id) ||
              (h.hospitalCode && updated.hospitalCode && h.hospitalCode === updated.hospitalCode);
            return match ? { ...h, ...updated } : h;
          });
          try {
            localStorage.setItem('sh_public_hospitals', JSON.stringify(state.publicHospitals));
          } catch {
            // Ignore storage errors
          }
        }
      })
      .addMatcher(
        (action) => action.type.startsWith('medicare/') && action.type.endsWith('/pending'),
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )
      .addMatcher(
        (action) => action.type.startsWith('medicare/') && action.type.endsWith('/rejected'),
        (state, action) => {
          state.loading = false;
          state.error = action.payload || 'API query error occurred';
        }
      );
  }
});

export const { 
  setView, 
  setPatientDashboardTab,
  viewDoctorProfile, 
  viewServiceDetails, 
  clearBookingState, 
  clearMedicareError,
  setToast,
  clearToast,
  showDuplicatePopup,
  clearDuplicatePopup,
  setSelectedHospital
} = medicareSlice.actions;

export const triggerToast = (message, type = 'success') => (dispatch) => {
  dispatch(setToast({ message, type }));
  setTimeout(() => {
    dispatch(clearToast());
  }, 4500);
};

export default medicareSlice.reducer;
