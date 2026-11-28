export const INITIAL_DOCTORS = [
  {
    id: "doc_1",
    name: "Dr. Shalini Sharma",
    specialty: "Cardiology",
    rating: 4.9,
    reviewsCount: 124,
    successRate: "98%",
    fees: 150,
    image: "/doctor_shalini_sharma.jpg",
    email: "shalini.sharma@medicare.com",
    bio: "Dr. Sharma is a board-certified cardiologist with over 15 years of experience managing cardiovascular health in India. She specializes in preventative cardiology and advanced echocardiography.",
    availableDays: ["Monday", "Wednesday", "Friday"],
    availableSlots: ["09:00 AM", "10:30 AM", "11:00 AM", "02:00 PM", "03:30 PM"],
    reviews: [
      { name: "John Doe", rating: 5, comment: "Dr. Sharma was extremely thorough and explained my test results in detail. Highly recommended!" },
      { name: "Maria Garcia", rating: 5, comment: "Amazing doctor! Very caring and attentive to details." }
    ]
  },
  {
    id: "doc_2",
    name: "Dr. Rajesh Malhotra",
    specialty: "Neurology",
    rating: 4.8,
    reviewsCount: 98,
    successRate: "95%",
    fees: 180,
    image: "/doctor_rajesh_malhotra.jpg",
    email: "rajesh.malhotra@medicare.com",
    bio: "Dr. Malhotra is a leading clinical neurologist specializing in stroke prevention, headache disorders, and neuro-therapies.",
    availableDays: ["Tuesday", "Thursday"],
    availableSlots: ["10:00 AM", "11:30 AM", "01:30 PM", "03:00 PM", "04:30 PM"],
    reviews: [
      { name: "Robert Chen", rating: 4.8, comment: "Professional and knowledgeable. His treatment plan has made a huge difference." }
    ]
  },
  {
    id: "doc_3",
    name: "Dr. Ananya Sen",
    specialty: "Pediatrics",
    rating: 4.9,
    reviewsCount: 215,
    successRate: "99%",
    fees: 120,
    image: "/doctor_ananya_sen.jpg",
    email: "ananya.sen@medicare.com",
    bio: "Dr. Sen has over a decade of experience in child care, neonatology, and adolescent developmental health.",
    availableDays: ["Monday", "Tuesday", "Thursday"],
    availableSlots: ["09:30 AM", "10:30 AM", "11:00 AM", "02:30 PM", "04:00 PM"],
    reviews: [
      { name: "Emily Watson", rating: 5, comment: "My kids absolutely love Dr. Ananya. She is patient, kind, and incredibly smart." }
    ]
  },
  {
    id: "doc_4",
    name: "Dr. Amit Verma",
    specialty: "General Physician",
    rating: 4.8,
    reviewsCount: 142,
    successRate: "96%",
    fees: 100,
    image: "/doctor_amit_verma.jpg",
    email: "amit.verma@medicare.com",
    bio: "Dr. Verma is dedicated to family medicine, focusing on preventative care, lifestyle health counseling, and chronic illness management.",
    availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    availableSlots: ["08:00 AM", "09:30 AM", "11:00 AM", "01:00 PM", "03:00 PM"],
    reviews: [
      { name: "Sarah Connor", rating: 5, comment: "Very polite and explains things clearly." }
    ]
  },
  {
    id: "doc_5",
    name: "Dr. Divya Patel",
    specialty: "Gynecologist",
    rating: 4.9,
    reviewsCount: 167,
    successRate: "97%",
    fees: 130,
    image: "/doctor_divya_patel.jpg",
    email: "divya.patel@medicare.com",
    bio: "Dr. Patel specializes in women's reproductive health, high-risk prenatal care, and comprehensive gynecological treatments.",
    availableDays: ["Monday", "Tuesday", "Thursday"],
    availableSlots: ["09:00 AM", "10:30 AM", "02:00 PM", "04:30 PM"],
    reviews: [
      { name: "Jessica Alba", rating: 5, comment: "Attentive, empathetic, and highly professional!" }
    ]
  },
  {
    id: "doc_6",
    name: "Dr. Sanjay Gupta",
    specialty: "Dermatologist",
    rating: 4.7,
    reviewsCount: 84,
    successRate: "94%",
    fees: 140,
    image: "/doctor_sanjay_gupta.jpg",
    email: "sanjay.gupta@medicare.com",
    bio: "Dr. Gupta is an expert in clinical dermatology, skin cancer screenings, and advanced cosmetic therapies.",
    availableDays: ["Wednesday", "Friday"],
    availableSlots: ["10:00 AM", "11:30 AM", "01:30 PM", "03:00 PM"],
    reviews: [
      { name: "Bruce Wayne", rating: 4.5, comment: "Excellent treatment for skin rashes." }
    ]
  }
];

export const INITIAL_SERVICES = [
  {
    id: "serv_1",
    name: "Comprehensive Blood Panel",
    category: "Hematology & Pathology",
    fees: 85,
    description: "Evaluates your overall health and detects a wide range of disorders, including anemia, infection, and leukemia. Checks blood counts, lipids, and liver/kidney profiles.",
    image: "https://images.unsplash.com/photo-1579154204601-01588f351167?auto=format&fit=crop&q=80&w=400",
    checklist: [
      "Fast for 10-12 hours prior to the test (water only).",
      "Avoid alcohol for 24 hours before the blood draw.",
      "Inform the technician if you are currently taking blood thinners."
    ]
  },
  {
    id: "serv_2",
    name: "Digital Chest X-Ray",
    category: "Radiology & Imaging",
    fees: 120,
    description: "High-resolution imaging to evaluate the lungs, heart, and chest wall. Used to diagnose shortness of breath, persistent cough, fever, chest pain, or injury.",
    image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&q=80&w=400",
    checklist: [
      "Wear comfortable, loose-fitting clothing.",
      "Remove all metal objects, including jewelry and piercings, before the scan.",
      "Notify the radiologist immediately if you are or suspect you might be pregnant."
    ]
  },
  {
    id: "serv_3",
    name: "Electrocardiogram (ECG)",
    category: "Cardiology Lab",
    fees: 95,
    description: "A quick, non-invasive test that records the electrical activity of your heart to detect arrhythmias, previous heart attacks, and heart stress.",
    image: "https://images.unsplash.com/photo-1516062423079-7ca13cca775f?auto=format&fit=crop&q=80&w=400",
    checklist: [
      "Avoid applying greasy body lotions or oils on the chest area.",
      "Avoid caffeine or heavy physical workouts 2 hours prior to the test.",
      "Wear a button-down shirt or top that can be easily removed or opened."
    ]
  },
  {
    id: "serv_4",
    name: "Brain MRI Scan",
    category: "Radiology & Neurology",
    fees: 480,
    description: "Advanced magnetic resonance imaging mapping of brain tissue to diagnose headaches, stroke, aneurysm, brain lesions, and neurological diseases.",
    image: "https://images.unsplash.com/photo-1530026405186-ed1ea0ac7a63?auto=format&fit=crop&q=80&w=400",
    checklist: [
      "Absolutely no metallic items allowed inside the scanner room.",
      "Report any implants, pacemakers, or metallic plates beforehand.",
      "Wear the provided clinical scrub gown during the scan."
    ]
  }
];

export const INITIAL_APPOINTMENTS = [
  {
    id: "app_1",
    patientName: "Alice Miller",
    patientEmail: "alice@example.com",
    patientPhone: "+15550198",
    doctorId: "doc_1",
    doctorName: "Dr. Sarah Jenkins",
    type: "Doctor",
    date: "2026-06-18",
    slot: "10:30 AM",
    fees: 150,
    paymentMethod: "Stripe",
    paymentStatus: "Paid",
    status: "Confirmed",
    notes: "Regular checkup for blood pressure monitoring."
  },
  {
    id: "app_2",
    patientName: "Bob Smith",
    patientEmail: "bob@example.com",
    patientPhone: "+15550143",
    doctorId: "doc_2",
    doctorName: "Dr. Matthew Cooper",
    type: "Doctor",
    date: "2026-06-19",
    slot: "11:30 AM",
    fees: 180,
    paymentMethod: "Cash",
    paymentStatus: "Pending",
    status: "Pending",
    notes: "Experiencing persistent tension headaches."
  },
  {
    id: "app_3",
    patientName: "Alice Miller",
    patientEmail: "alice@example.com",
    patientPhone: "+15550198",
    serviceId: "serv_1",
    serviceName: "Comprehensive Blood Panel",
    type: "Diagnostics",
    date: "2026-06-20",
    slot: "09:00 AM",
    fees: 85,
    paymentMethod: "Stripe",
    paymentStatus: "Paid",
    status: "Confirmed",
    notes: "Fasting blood panel."
  },
  {
    id: "app_4",
    patientName: "Charlie Brown",
    patientEmail: "charlie@example.com",
    patientPhone: "+15550187",
    doctorId: "doc_3",
    doctorName: "Dr. Elena Rostova",
    type: "Doctor",
    date: "2026-06-16",
    slot: "02:30 PM",
    fees: 120,
    paymentMethod: "Stripe",
    paymentStatus: "Paid",
    status: "Completed",
    notes: "Kid's annual health checkup."
  }
];
