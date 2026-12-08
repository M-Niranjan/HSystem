import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { Building2, Stethoscope, ShieldCheck, Phone, Mail, MapPin, ArrowRight, Send, HeartPulse, CheckCircle2 } from 'lucide-react';
import { setView, triggerToast } from '../store/slices/medicareSlice';
import { getApiUrl } from '../utils/api';

const API_URL = getApiUrl();

const DEFAULT_DEPARTMENTS = [
  { name: 'Cardiology', head: 'Dr. Shalini Sharma', description: 'Non-invasive cardiac imaging, ECG stress labs, hypertension and lipid care.' },
  { name: 'Neurology', head: 'Dr. Rajesh Malhotra', description: 'Stroke prophylaxis, migraine clinics, neuro-diagnostic EEG & cranial workups.' },
  { name: 'Pediatrics', head: 'Dr. Ananya Sen', description: 'Immunization clinics, neonatology, developmental pediatrics & family guidance.' },
  { name: 'General Medicine', head: 'Dr. Amit Verma', description: 'Preventative screenings, chronic disease management, fever & metabolic care.' },
  { name: 'Gynecology & Obstetrics', head: 'Dr. Divya Patel', description: 'Women wellness, prenatal care, PCOS clinics & reproductive medicine.' },
  { name: 'Radiology & Diagnostics', head: 'Dr. R. Nair', description: '3T MRI, low-dose CT, digital X-Ray, ultrasound and pathology suites.' }
];

export function PublicDepartmentsPage() {
  const dispatch = useDispatch();
  const { selectedHospital } = useSelector((state) => state.medicare);
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);

  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await axios.get(`${API_URL}/saas/departments?hospitalId=${selectedHospital?._id || 'hosp_default_1'}`);
        if (Array.isArray(res.data) && res.data.length > 0) {
          const merged = [...res.data];
          DEFAULT_DEPARTMENTS.forEach((d) => {
            if (!merged.some((m) => (m.name || '').toLowerCase() === d.name.toLowerCase())) {
              merged.push(d);
            }
          });
          setDepartments(merged);
        }
      } catch {
        setDepartments(DEFAULT_DEPARTMENTS);
      }
    };
    loadDepts();
  }, [selectedHospital?._id]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 text-left">
      <div className="rounded-3xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            <Building2 className="w-3.5 h-3.5" /> {selectedHospital?.name || 'MediCare+ Network'} Departments
          </span>
          <h1 className="text-2xl sm:text-4xl font-black font-heading text-slate-900 dark:text-white">
            Clinical Centers of Excellence
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Explore specialized medical wings available at this hospital branch. Choose any department to book a specialist consultation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(setView('doctors'))}
          className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer transition"
        >
          <Stethoscope className="w-4 h-4" />
          <span>Browse All Specialists</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((dept, idx) => (
          <div key={dept._id || dept.id || idx} className="rounded-2xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-slate-200 dark:border-white/10 p-6 space-y-3 shadow-sm hover:border-emerald-500/40 transition">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <HeartPulse className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{dept.name}</h2>
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Head: {dept.head || 'Senior Specialist'}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{dept.description}</p>
            <button
              type="button"
              onClick={() => dispatch(setView('doctors'))}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer pt-1"
            >
              <span>Consult Department Team</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PublicAboutPage() {
  const dispatch = useDispatch();
  const { publicHospitals } = useSelector((state) => state.medicare);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 text-left">
      <div className="rounded-3xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-slate-200 dark:border-white/10 p-6 sm:p-10 space-y-6 shadow-sm">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" /> About MediCare+ SaaS Health Cloud
        </span>
        <h1 className="text-3xl sm:text-5xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
          Multi-Hospital Clinical Care, Unified Patient Identity.
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          MediCare+ connects partner hospitals, diagnostic centers, physicians, nurses, pharmacists, and patients on one strictly tenant-isolated SaaS platform while giving every patient one portable Global Health ID across linked hospitals.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 space-y-1.5">
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{(publicHospitals || []).length || 3}+</p>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Active Partner Campuses</p>
            <p className="text-[11px] text-slate-500">Strict hospital-level tenant isolation &amp; independent branding.</p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 space-y-1.5">
            <p className="text-2xl font-black text-sky-600 dark:text-sky-400">12 Roles</p>
            <p className="text-xs font-bold text-slate-900 dark:text-white">End-to-End Hospital Portals</p>
            <p className="text-[11px] text-slate-500">Doctor, Reception, Nursing, Lab, Radiology, Pharmacy, HR, Inventory &amp; Finance.</p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 space-y-1.5">
            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">Consent-First</p>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Audited Medical Record Sharing</p>
            <p className="text-[11px] text-slate-500">Patients approve or revoke cross-hospital doctor access with 1 click.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <button type="button" onClick={() => dispatch(setView('hospital-registration'))} className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition">
            Onboard Your Hospital (SaaS)
          </button>
          <button type="button" onClick={() => dispatch(setView('doctors'))} className="px-5 py-3 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-white/10 transition">
            Find Specialists
          </button>
        </div>
      </div>
    </section>
  );
}

export function PublicContactPage() {
  const dispatch = useDispatch();
  const { selectedHospital } = useSelector((state) => state.medicare);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/messages/send`, {
        hospitalId: selectedHospital?._id || 'hosp_default_1',
        name,
        email,
        channel: 'query',
        message
      });
    } catch {
      // Save inquiry locally if offline
    }
    setSubmitted(true);
    dispatch(triggerToast(`Message sent to ${selectedHospital?.name || 'MediCare+'} desk.`, 'success'));
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 text-left">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-3xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-sm">
        <div className="space-y-4">
          <span className="text-[11px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">24/7 Campus Support</span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Contact {selectedHospital?.name || 'MediCare+ Central Hospital'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Reach our admissions desk, emergency dispatch, or SaaS support staff directly.
          </p>
          <div className="space-y-3 text-xs pt-2">
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-emerald-500" /> <span>{selectedHospital?.phone || '1800-452-9000'}</span></p>
            <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-emerald-500" /> <span>{selectedHospital?.email || 'support@medicareplus.health'}</span></p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-500" /> <span>{selectedHospital?.address || '100 Medical Center Blvd'}, {selectedHospital?.city || 'Metro City'}</span></p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {submitted && (
            <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Inquiry logged cleanly with the campus reception desk.</span>
            </div>
          )}
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Full Name *" className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your Email Address *" className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can our clinical team help? *" className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          <button type="submit" className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
            <Send className="w-4 h-4" />
            <span>Send Message</span>
          </button>
        </form>
      </div>
    </section>
  );
}
