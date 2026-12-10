import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { 
  fetchDoctorsThunk, 
  setView, 
  triggerToast
} from '../store/slices/medicareSlice';
import InfiniteMarquee from '../components/InfiniteMarquee';
import { CinematicReveal, MagneticButton, SpotlightCard } from '../components/MotionPrimitives';
import { getDoctorPhoto } from '../utils/doctorPhoto';
import { Search, Stethoscope, PhoneCall, CalendarCheck, Star, Send, User, CheckCircle2, Building2, MapPin, X, ChevronDown, Check, Mail, MessageCircle, Inbox, AlertCircle, Loader2 } from 'lucide-react';
import { addNotification } from '../utils/notifications';
import { getApiUrl } from '../utils/api';

const API_URL = getApiUrl();

const HERO_DOCTORS = [];

export default function PatientPortal() {
  const dispatch = useDispatch();
  const { doctors, selectedHospital } = useSelector(state => state.medicare);

  // Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactRecipientEmail, setContactRecipientEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactDoctor, setContactDoctor] = useState('');
  const [contactChannel, setContactChannel] = useState('whatsapp'); // 'whatsapp' | 'email' | 'query'
  const [contactError, setContactError] = useState('');
  const [sendingContact, setSendingContact] = useState(false);
  const [isPractitionerOpen, setIsPractitionerOpen] = useState(false);
  const [practitionerSearch, setPractitionerSearch] = useState('');
  const practitionerRef = useRef(null);

  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroTransitioning, setIsHeroTransitioning] = useState(true);
  const [activeReviewIdx, setActiveReviewIdx] = useState(0);

  useEffect(() => {
    dispatch(fetchDoctorsThunk(selectedHospital?._id));
  }, [dispatch, selectedHospital]);

  const activeBranchId = selectedHospital?._id || 'hosp_default_1';

  const branchDoctors = useMemo(
    () =>
      (doctors || []).filter(
        (doc) => doc && String(doc.hospitalId || 'hosp_default_1') === String(activeBranchId)
      ),
    [doctors, activeBranchId]
  );

  // Only show registered/active doctors belonging to the selected hospital
  const heroDoctors = useMemo(() => {
    if (branchDoctors.length > 0) {
      return branchDoctors.map((doc) => ({
        id: doc._id || doc.id || doc.email || doc.name,
        src: getDoctorPhoto(doc),
        name: doc.name || 'Medical Specialist',
        specialty: doc.specialty || doc.specialization || 'Specialist',
        gender: doc.gender
      }));
    }
    return HERO_DOCTORS;
  }, [branchDoctors]);

  // Append a clone of the first slide at the end so sliding moves continuously forward without rewinding backward
  const heroSlides = useMemo(() => {
    if (heroDoctors.length <= 1) return heroDoctors;
    return [...heroDoctors, heroDoctors[0]];
  }, [heroDoctors]);

  useEffect(() => {
    if (heroDoctors.length <= 1) return undefined;
    let resetTimerId = null;
    const intervalId = setInterval(() => {
      setIsHeroTransitioning(true);
      setHeroIndex((prev) => {
        const next = prev >= heroDoctors.length ? 0 : prev + 1;
        if (next === heroDoctors.length) {
          if (resetTimerId) clearTimeout(resetTimerId);
          resetTimerId = setTimeout(() => {
            setIsHeroTransitioning(false);
            setHeroIndex(0);
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                setIsHeroTransitioning(true);
              });
            });
          }, 730);
        }
        return next;
      });
    }, 2200);
    return () => {
      clearInterval(intervalId);
      if (resetTimerId) clearTimeout(resetTimerId);
    };
  }, [heroDoctors.length]);

  const handleHeroTransitionEnd = () => {
    if (heroDoctors.length > 1 && heroIndex >= heroDoctors.length) {
      setIsHeroTransitioning(false);
      setHeroIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsHeroTransitioning(true);
        });
      });
    }
  };

  const maxSlideIndex = heroSlides.length > 1 ? heroSlides.length - 1 : 0;
  const safeSlideIndex = Math.min(heroIndex, maxSlideIndex);
  const activeHeroIndex = heroDoctors.length > 0 ? safeSlideIndex % heroDoctors.length : 0;
  const activeHeroDoctor = heroDoctors[activeHeroIndex] || null;

  // Close practitioner dropdown on outside click or Escape
  useEffect(() => {
    if (!isPractitionerOpen) return;
    const handleOutside = (e) => {
      if (practitionerRef.current && !practitionerRef.current.contains(e.target)) {
        setIsPractitionerOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsPractitionerOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isPractitionerOpen]);

  const selectedPractitionerObj = useMemo(
    () => branchDoctors.find((d) => d?.name === contactDoctor) || null,
    [branchDoctors, contactDoctor]
  );

  const filteredPractitioners = useMemo(() => {
    const q = practitionerSearch.trim().toLowerCase();
    if (!q) return branchDoctors;
    return branchDoctors.filter((d) => {
      const name = (d?.name || '').toLowerCase();
      const spec = (d?.specialty || d?.specialization || '').toLowerCase();
      return name.includes(q) || spec.includes(q);
    });
  }, [branchDoctors, practitionerSearch]);

  const navigateToSection = (viewId) => {
    dispatch(setView(viewId));
    try {
      window.history.pushState(null, '', `/${viewId}`);
    } catch {
      // Safe fallback
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = contactName.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedMsg = contactMsg.trim();

    if (!trimmedName || !trimmedMsg) {
      setContactError('Please fill out both your Name and Message.');
      dispatch(triggerToast('Please fill out your Name and Message.', 'warning'));
      return;
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setContactError('Please enter a valid reply email address or leave it blank.');
      return;
    }

    const hospitalName = selectedHospital?.name || 'MediCare+ Central Hospital';
    const targetDoctorName = selectedPractitionerObj?.name || contactDoctor || 'General Support Desk';
    const defaultRecipient =
      selectedPractitionerObj?.email ||
      selectedHospital?.email ||
      selectedHospital?.contactEmail ||
      'support@medicareplus.health';
    const targetEmail = contactRecipientEmail.trim() || defaultRecipient;

    if (contactChannel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setContactError('Please enter a valid recipient (To) email address.');
      return;
    }

    setContactError('');

    const rawPhone = String(selectedPractitionerObj?.phone || selectedHospital?.phone || '918004529000').replace(/\D/g, '');
    const supportPhone = rawPhone.length >= 10 ? rawPhone : '918004529000';
    const inquiryId = `INQ-${Date.now().toString().slice(-6)}`;

    const plainText = [
      `MediCare+ Patient Inquiry (${inquiryId})`,
      `Hospital: ${hospitalName}`,
      `From: ${trimmedName}`,
      `Reply Email: ${trimmedEmail || 'Not provided'}`,
      `To: ${targetDoctorName} (${targetEmail})`,
      `Message: ${trimmedMsg}`
    ].join('\n');

    const waText = `*MediCare+ Patient Inquiry (${inquiryId})*\n--------------------\n🏥 *Hospital:* ${hospitalName}\n👤 *From:* ${trimmedName}\n📧 *Email:* ${trimmedEmail || 'N/A'}\n👨‍⚕️ *To:* ${targetDoctorName}\n💬 *Inquiry:* ${trimmedMsg}`;
    const waUrl = `https://wa.me/${supportPhone}?text=${encodeURIComponent(waText)}`;
    const mailSubject = `MediCare+ Message [${inquiryId}] - ${targetDoctorName}`;

    // Open WhatsApp synchronously in user-gesture handler to avoid pop-up blocking
    let waOpened = false;
    if (contactChannel === 'whatsapp') {
      waOpened = Boolean(window.open(waUrl, '_blank', 'noopener,noreferrer'));
    }

    let emailDelivered = false;
    let emailConfigured = false;
    let backendOffline = false;
    let emailError;
    setSendingContact(true);

    try {
      const token = localStorage.getItem('sh_token');
      const res = await axios.post(
        `${API_URL}/messages/send`,
        {
          inquiryCode: inquiryId,
          senderName: trimmedName,
          senderEmail: trimmedEmail,
          recipientName: targetDoctorName,
          recipientEmail: targetEmail,
          subject: mailSubject,
          message: trimmedMsg,
          channel: contactChannel,
          hospitalId: selectedHospital?._id || null,
          hospitalName
        },
        {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(selectedHospital?._id ? { 'x-hospital-id': selectedHospital._id } : {})
          }
        }
      );
      emailDelivered = Boolean(res.data?.emailDelivered);
      emailConfigured = Boolean(res.data?.emailConfigured);
      emailError = res.data?.emailError || '';
    } catch (err) {
      backendOffline = !err?.response;
      emailError = err?.response?.data?.message || '';
    } finally {
      setSendingContact(false);
    }

    const record = {
      id: inquiryId,
      hospitalId: selectedHospital?._id || 'hosp_default_1',
      channel: contactChannel,
      name: trimmedName,
      email: trimmedEmail,
      doctor: targetDoctorName,
      hospital: hospitalName,
      targetEmail,
      supportPhone,
      message: trimmedMsg,
      plainText,
      waUrl,
      emailDelivered,
      createdAt: new Date().toISOString()
    };

    try {
      const existing = JSON.parse(localStorage.getItem('medicare_inquiries') || '[]');
      const next = [record, ...(Array.isArray(existing) ? existing : [])].slice(0, 50);
      localStorage.setItem('medicare_inquiries', JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }

    const channelLabel =
      contactChannel === 'email' ? 'Email Desk' : contactChannel === 'query' ? 'Direct In-App Query' : 'WhatsApp';

    addNotification({
      title: emailDelivered ? `Email Sent (${inquiryId})` : `Message Logged (${inquiryId})`,
      message: emailDelivered
        ? `Email delivered directly to ${targetEmail}.`
        : `Saved for ${targetDoctorName} (${targetEmail}) via ${channelLabel}.`,
      type: 'success',
      channel: channelLabel
    });

    if (contactChannel === 'whatsapp') {
      dispatch(
        triggerToast(
          waOpened
            ? `WhatsApp inquiry (${inquiryId}) opened and saved.`
            : `Inquiry (${inquiryId}) saved! Please allow pop-ups to open WhatsApp.`,
          'success'
        )
      );
    } else if (contactChannel === 'email') {
      dispatch(
        triggerToast(
          emailDelivered
            ? `Email sent directly to ${targetEmail}!`
            : backendOffline
            ? `Saved locally (${inquiryId}). Start the backend server to send emails.`
            : emailConfigured && emailError
            ? `Saved in Hospital Inbox (${inquiryId}), but email delivery failed: ${emailError}`
            : `Saved in Hospital Inbox (${inquiryId}). Set GMAIL_USER & GMAIL_APP_PASSWORD (or RESEND_API_KEY) in backend/.env to send real emails.`,
          emailDelivered ? 'success' : backendOffline || (emailConfigured && emailError) ? 'warning' : 'info'
        )
      );
    } else {
      dispatch(triggerToast(`Direct query (${inquiryId}) delivered to ${hospitalName} inbox.`, 'success'));
    }

    setContactName('');
    setContactEmail('');
    setContactRecipientEmail('');
    setContactMsg('');
    setContactDoctor('');
  };

  return (
    <div className="space-y-16 pb-20">
      
      {/* 1. HERO BANNER */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 sm:mt-6">
        <section className="relative overflow-hidden bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-[#070b14] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-3xl px-6 py-10 md:py-16 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-10 shadow-xl dark:shadow-2xl transition-colors">
          <div className="md:w-1/2 space-y-6 text-left z-10">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5" />
                <span>{selectedHospital?.name || 'MediCare+ Central Hospital'}</span>
                <span className="text-slate-500 dark:text-slate-400 font-mono font-normal">({selectedHospital?.hospitalCode || 'MED-001'})</span>
              </div>
              {selectedHospital?.city && (
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium pl-2 border-l border-emerald-500/30">
                  <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>{selectedHospital.city}, {selectedHospital.state || 'IN'}</span>
                </div>
              )}
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black font-heading leading-tight tracking-tight text-slate-900 dark:text-white">
              Your Health Is Our <span className="text-emerald-600 dark:text-emerald-400">First Priority</span>.
            </h1>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Book trusted appointments with expert clinicians, manage diagnostic screenings, and receive world-class medical attention tailored to your exact profile.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <MagneticButton
                type="button"
                onClick={() => navigateToSection('doctors')}
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold py-3.5 px-6 text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Book Appointment Now</span>
              </MagneticButton>
              
              <a
                href={`tel:${String(selectedHospital?.phone || '18004529000').replace(/[^\d+]/g, '')}`}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/40 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold py-3.5 px-6 text-xs transition cursor-pointer shadow-xs"
              >
                <PhoneCall className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Helpline: {selectedHospital?.phone || '1800-452-9000'}</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-2xl font-black font-heading tabular-nums text-slate-900 dark:text-white">50+</p>
                <p className="apple-eyebrow text-slate-500 dark:text-slate-400 mt-0.5">Specialists</p>
              </div>
              <div>
                <p className="text-2xl font-black font-heading tabular-nums text-slate-900 dark:text-white">99.8%</p>
                <p className="apple-eyebrow text-slate-500 dark:text-slate-400 mt-0.5">Success Rate</p>
              </div>
              <div>
                <p className="text-2xl font-black font-heading tabular-nums text-slate-900 dark:text-white">24/7</p>
                <p className="apple-eyebrow text-slate-500 dark:text-slate-400 mt-0.5">ER Access</p>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          <div className="md:w-1/2 relative flex justify-center">
            <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-3xl filter -z-10 w-72 h-72 m-auto"></div>
            
            <div className="w-full max-w-sm h-[320px] md:h-[400px] overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700/60 shadow-xl dark:shadow-2xl relative bg-white/80 dark:bg-slate-900/90">
              {heroDoctors.length > 0 && activeHeroDoctor ? (
                <>
                  {/* Continuous Forward Sliding Container (infinite loop without rewinding back) */}
                  <div 
                    onTransitionEnd={handleHeroTransitionEnd}
                    className={`flex h-full w-full ${
                      isHeroTransitioning ? 'transition-transform duration-700 ease-out' : ''
                    }`}
                    style={{ transform: `translateX(-${safeSlideIndex * 100}%)` }}
                  >
                    {heroSlides.map((doc, idx) => (
                      <img
                        key={`${doc.id || doc.name}-${idx}`}
                        src={doc.src}
                        alt={doc.name}
                        onError={(e) => {
                          e.currentTarget.src = doc.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
                        }}
                        className="w-full h-full object-cover object-top shrink-0 hover:scale-105 transition duration-500"
                      />
                    ))}
                  </div>

                  {/* Active Doctor Name Pill */}
                  <div className="hidden sm:block max-w-[46%] truncate absolute top-4 left-4 z-10 bg-white/90 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 px-3 py-1 rounded-full backdrop-blur-md text-[10px] font-bold text-slate-800 dark:text-slate-100 shadow-sm">
                    {activeHeroDoctor.name}
                  </div>

                  {/* Doctor Specialty Pill */}
                  <div className="max-w-[46%] truncate absolute top-4 right-4 z-10 bg-white/90 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 px-3 py-1 rounded-full backdrop-blur-md text-[9px] font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest shadow-sm">
                    {activeHeroDoctor.specialty}
                  </div>

                  {/* 10K+ Recovered Badge - Repositioned inside bottom-left of the container */}
                  <div className="absolute bottom-4 left-4 z-10 bg-white/90 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800/80 p-2.5 rounded-2xl shadow-lg flex items-center gap-3 backdrop-blur-md">
                    <div className="w-7 h-7 rounded bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                      ✓
                    </div>
                    <div className="text-left">
                      <p className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-black leading-none mb-0.5">Patients</p>
                      <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-none">10K+ Recovered</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-gradient-to-br from-slate-50 to-emerald-50/40 dark:from-slate-900 dark:to-slate-950">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Stethoscope className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      No Doctors Registered Yet
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[240px] mx-auto">
                      {selectedHospital?.name || 'This hospital'} has not onboarded any specialists yet. Registered branch doctors will appear here.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* 2. ACCREDITATIONS MARQUEE */}
      <InfiniteMarquee />

      {/* 3. PATIENT TESTIMONIALS */}
      <CinematicReveal onceKey="home:testimonials">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          <div className="text-center space-y-2">
            <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">Patient Testimonials</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">What Patients Say</h2>
          </div>

          <div
            onScroll={(e) => {
              const container = e.currentTarget;
              const width = container.clientWidth || 1;
              const nextIdx = Math.round(container.scrollLeft / (width * 0.85));
              setActiveReviewIdx(Math.max(0, Math.min(2, nextIdx)));
            }}
            className="flex md:grid md:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory hide-scrollbar pb-2 -mx-4 px-4 md:mx-0 md:px-0"
          >
            {[
              { quote: "The online booking flow was extremely smooth. I paid with Stripe, walked in at my selected slot, and didn't have to wait a single minute. Dr. Sarah was incredible.", author: "Alice Miller", role: "Cardiac Patient • 1 week ago", rating: 5 },
              { quote: "Onboarding my child for her annual checkup was simple. The diagnostic report came straight to my inbox, and the checklists prepared us perfectly. 5 stars!", author: "Robert Chen", role: "Parent • 2 weeks ago", rating: 5 },
              { quote: "The Doctor and Admin dashboards sync up instantly. MediCare+ is by far the most modern medical portal I have ever used. Highly professional clinical teams.", author: "Emily Watson", role: "General Patient • 1 month ago", rating: 5 }
            ].map((test, index) => (
              <SpotlightCard key={index} className="w-[86%] sm:w-[70%] md:w-auto shrink-0 snap-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-white/10 text-left space-y-3.5 shadow-sm depth-layer-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                      {test.author[0]}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">{test.author}</h4>
                      <p className="text-[10px] text-slate-400">{test.role}</p>
                    </div>
                  </div>
                  <div className="flex gap-0.5 shrink-0">
                    {[...Array(test.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 text-amber-500 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  "{test.quote}"
                </p>
              </SpotlightCard>
            ))}
          </div>

          {/* Mobile Carousel Dots */}
          <div className="flex md:hidden items-center justify-center gap-1.5">
            {[0, 1, 2].map((dotIdx) => (
              <span
                key={dotIdx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeReviewIdx === dotIdx
                    ? 'w-5 bg-emerald-500'
                    : 'w-1.5 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </section>
      </CinematicReveal>

      {/* 6. CONTACT US */}
      <CinematicReveal onceKey="home:contact">
        <section id="contact-us" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-20">
          <div className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white rounded-3xl p-6 md:p-10 border border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-2xl flex flex-col md:flex-row gap-8 items-center transition-colors depth-layer-2">
          
          <div className="md:w-1/2 text-left space-y-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              ?
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Have Inquiries?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Send your query directly to a specialist or the hospital help desk via WhatsApp, your Mail app, or an in-app query receipt tracked in Notifications.
            </p>
            <div className="space-y-2 pt-2 text-xs text-slate-600 dark:text-slate-400">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Instant WhatsApp, Email, or In-App Query routing.
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Saved securely in Hospital Inbox with notification alerts.
              </p>
            </div>
          </div>

          <div className="md:w-1/2 w-full">
            <form onSubmit={handleContactSubmit} className="space-y-3.5 text-left">
              {/* Delivery Channel Selector */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {[
                  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
                  { id: 'email', label: 'Email Desk', icon: Mail },
                  { id: 'query', label: 'In-App Query', icon: Inbox }
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = contactChannel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setContactChannel(opt.id)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {contactError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-2 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{contactError}</span>
                </div>
              )}

              <div>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => {
                    setContactName(e.target.value);
                    if (contactError) setContactError('');
                  }}
                  placeholder="Your Name *"
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Email Address (Optional)"
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              {/* Unique Apple Glassmorphism Practitioner Picker */}
              <div className="relative" ref={practitionerRef}>
                <button
                  type="button"
                  onClick={() => setIsPractitionerOpen((prev) => !prev)}
                  className={`w-full px-3.5 py-2.5 rounded-2xl border backdrop-blur-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer ${
                    isPractitionerOpen
                      ? 'bg-white dark:bg-[#0e1526] border-emerald-500/60 ring-2 ring-emerald-500/20 shadow-lg shadow-emerald-500/10'
                      : 'bg-[#F8FAFC] dark:bg-slate-900/90 border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
                  }`}
                  aria-expanded={isPractitionerOpen}
                  aria-haspopup="listbox"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {selectedPractitionerObj ? (
                      <>
                        <img
                          src={getDoctorPhoto(selectedPractitionerObj)}
                          alt={selectedPractitionerObj.name}
                          onError={(e) => {
                            e.currentTarget.src = '/doctor_male_default.jpg';
                          }}
                          className="w-7 h-7 rounded-full object-cover ring-1 ring-emerald-500/40 shrink-0"
                        />
                        <div className="min-w-0 flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {selectedPractitionerObj.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-bold truncate shrink-0">
                            {selectedPractitionerObj.specialty || selectedPractitionerObj.specialization}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-7 h-7 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Stethoscope className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                          Choose Practitioner (Optional)
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {contactDoctor && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (contactRecipientEmail === selectedPractitionerObj?.email) {
                            setContactRecipientEmail('');
                          }
                          setContactDoctor('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            if (contactRecipientEmail === selectedPractitionerObj?.email) {
                              setContactRecipientEmail('');
                            }
                            setContactDoctor('');
                          }
                        }}
                        className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
                        aria-label="Clear practitioner selection"
                      >
                        <X className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                        isPractitionerOpen ? 'rotate-180 text-emerald-500' : ''
                      }`}
                    />
                  </div>
                </button>

                {isPractitionerOpen && (
                  <div
                    role="listbox"
                    className="absolute left-0 right-0 mt-2 z-50 rounded-2xl bg-white/88 dark:bg-[#0b1222]/85 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 dark:border-white/15 ring-1 ring-black/5 dark:ring-white/5 shadow-[0_22px_50px_-12px_rgba(15,23,42,0.45)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                  >
                    {/* Quick Search */}
                    <div className="p-2.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={practitionerSearch}
                          onChange={(e) => setPractitionerSearch(e.target.value)}
                          placeholder="Search doctor or specialty..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Practitioner Options */}
                    <div
                      className="max-h-60 overflow-y-auto hide-scrollbar p-1.5 space-y-1"
                      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (contactRecipientEmail === selectedPractitionerObj?.email) {
                            setContactRecipientEmail('');
                          }
                          setContactDoctor('');
                          setPractitionerSearch('');
                          setIsPractitionerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                          !contactDoctor
                            ? 'bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                            : 'hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-white/10 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-slate-500 dark:text-slate-300" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">General Inquiry Desk</p>
                            <p className="text-[10px] text-slate-400 truncate">Any available practitioner</p>
                          </div>
                        </div>
                        {!contactDoctor && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                      </button>

                      {filteredPractitioners.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-400">
                          No practitioners match your search.
                        </p>
                      ) : (
                        filteredPractitioners.map((d) => {
                          const isChosen = contactDoctor === d.name;
                          return (
                            <button
                              key={d._id || d.id || d.name}
                              type="button"
                              onClick={() => {
                                setContactDoctor(d.name);
                                if (d.email) setContactRecipientEmail(d.email);
                                setPractitionerSearch('');
                                setIsPractitionerOpen(false);
                              }}
                              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                                isChosen
                                  ? 'bg-emerald-500/12 border border-emerald-500/30'
                                  : 'hover:bg-slate-100 dark:hover:bg-white/[0.06] border border-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <img
                                  src={getDoctorPhoto(d)}
                                  alt={d.name}
                                  onError={(e) => {
                                    e.currentTarget.src = '/doctor_male_default.jpg';
                                  }}
                                  className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-white/15 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    {d.name}
                                  </p>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                                      {d.specialty || d.specialization || 'Specialist'}
                                    </span>
                                    {d.rating && (
                                      <span className="text-[10px] font-bold text-amber-500 inline-flex items-center gap-0.5 shrink-0">
                                        ★ {d.rating}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {isChosen && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {contactChannel === 'email' && (
                <div>
                  <input
                    type="email"
                    value={contactRecipientEmail}
                    onChange={(e) => {
                      setContactRecipientEmail(e.target.value);
                      if (contactError) setContactError('');
                    }}
                    placeholder={`Recipient Email (To) — defaults to ${
                      selectedPractitionerObj?.email || selectedHospital?.email || 'support@medicareplus.health'
                    }`}
                    className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              )}

              <div>
                <textarea
                  required
                  rows="3"
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  placeholder="Your Message / Inquiry Details *"
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition resize-none"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={sendingContact}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-emerald-600/15 text-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                {sendingContact ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Message...</span>
                  </>
                ) : contactChannel === 'email' ? (
                  <>
                    <Mail className="w-4 h-4" />
                    <span>Send Message via Email</span>
                  </>
                ) : contactChannel === 'query' ? (
                  <>
                    <Inbox className="w-4 h-4" />
                    <span>Submit Direct Query</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Message via WhatsApp</span>
                  </>
                )}
              </button>
            </form>
          </div>

        </div>
      </section>
      </CinematicReveal>

    </div>
  );
}
