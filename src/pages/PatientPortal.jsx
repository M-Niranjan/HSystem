import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { 
  fetchDoctorsThunk, 
  fetchServicesThunk, 
  viewDoctorProfile, 
  setView, 
  viewServiceDetails,
  triggerToast
} from '../store/slices/medicareSlice';
import InfiniteMarquee from '../components/InfiniteMarquee';
import { Search, Stethoscope, PhoneCall, CalendarCheck, Calendar, Star, Send, ShieldCheck, Heart, User, CheckCircle2, Building2, MapPin, X, ChevronDown, Check, Filter, Mail, MessageCircle, Inbox, Copy, ExternalLink, AlertCircle, Share2, Loader2 } from 'lucide-react';
import { addNotification } from '../utils/notifications';
import { getApiUrl } from '../utils/api';

const API_URL = getApiUrl();

const HERO_DOCTORS = [
  {
    src: "/doctor_shalini_sharma.jpg",
    name: "Dr. Shalini Sharma",
    specialty: "Cardiology"
  },
  {
    src: "/doctor_rajesh_malhotra.jpg",
    name: "Dr. Rajesh Malhotra",
    specialty: "Neurology"
  },
  {
    src: "/doctor_ananya_sen.jpg",
    name: "Dr. Ananya Sen",
    specialty: "Pediatrics"
  },
  {
    src: "/doctor_amit_verma.jpg",
    name: "Dr. Amit Verma",
    specialty: "General Physician"
  },
  {
    src: "/doctor_divya_patel.jpg",
    name: "Dr. Divya Patel",
    specialty: "Gynecology"
  },
  {
    src: "/doctor_sanjay_gupta.jpg",
    name: "Dr. Sanjay Gupta",
    specialty: "Dermatology"
  }
];

const BASE_SPECIALTIES = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'General Physician',
  'Gynecology',
  'Dermatology',
  'Orthopedics'
];

// Helper function to resolve real-life doctor photo
const getDoctorPhoto = (doc) => {
  if (!doc) return '/doctor_male_default.jpg';
  const name = (doc.name || '').toLowerCase();

  // Support data URLs, blob URLs, or valid local assets
  if (doc.image && (doc.image.startsWith('data:image/') || doc.image.startsWith('blob:') || (!doc.image.includes('unsplash.com') && !doc.image.startsWith('http')))) {
    if (doc.image === '/doctor_default.jpg') {
      return doc.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
    }
    return doc.image;
  }

  if (name.includes('shalini') || name.includes('sharma')) return '/doctor_shalini_sharma.jpg';
  if (name.includes('rajesh') || name.includes('malhotra')) return '/doctor_rajesh_malhotra.jpg';
  if (name.includes('ananya') || name.includes('sen')) return '/doctor_ananya_sen.jpg';
  if (name.includes('amit') || name.includes('verma')) return '/doctor_amit_verma.jpg';
  if (name.includes('divya') || name.includes('patel')) return '/doctor_divya_patel.jpg';
  if (name.includes('sanjay') || name.includes('gupta')) return '/doctor_sanjay_gupta.jpg';

  if (doc.gender === 'Female') return '/doctor_female_default.jpg';
  if (doc.gender === 'Male') return '/doctor_male_default.jpg';

  const femaleHints = ['mrs', 'ms', 'miss', 'dr. shalini', 'dr. ananya', 'dr. divya', 'priya', 'pooja', 'sneha', 'neha', 'anita', 'sunita', 'kavita', 'deepa', 'swati', 'sarah', 'emily', 'jessica', 'maria', 'elizabeth', 'rachel', 'lisa', 'laura', 'anna'];
  return femaleHints.some(h => name.includes(h)) ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
};

export default function PatientPortal() {
  const dispatch = useDispatch();
  const { doctors, services, loading, selectedHospital } = useSelector(state => state.medicare);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [specialtySearch, setSpecialtySearch] = useState('');
  const dropdownRef = useRef(null);
  const arrowBtnRef = useRef(null);

  // Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactRecipientEmail, setContactRecipientEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactDoctor, setContactDoctor] = useState('');
  const [contactChannel, setContactChannel] = useState('whatsapp'); // 'whatsapp' | 'email' | 'query'
  const [contactError, setContactError] = useState('');
  const [sendingContact, setSendingContact] = useState(false);
  const [lastSentInquiry, setLastSentInquiry] = useState(null);
  const [isPractitionerOpen, setIsPractitionerOpen] = useState(false);
  const [practitionerSearch, setPractitionerSearch] = useState('');
  const practitionerRef = useRef(null);

  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroTransitioning, setIsHeroTransitioning] = useState(true);

  useEffect(() => {
    dispatch(fetchDoctorsThunk(selectedHospital?._id));
    dispatch(fetchServicesThunk(selectedHospital?._id));
  }, [dispatch, selectedHospital]);

  // Build Hero Carousel dynamically from all active doctors (including admin-added photos), falling back to HERO_DOCTORS
  const heroDoctors = useMemo(() => {
    if (Array.isArray(doctors) && doctors.length > 0) {
      return doctors.map((doc) => ({
        id: doc._id || doc.id || doc.email || doc.name,
        src: getDoctorPhoto(doc),
        name: doc.name || 'Medical Specialist',
        specialty: doc.specialty || doc.specialization || 'Specialist',
        gender: doc.gender
      }));
    }
    return HERO_DOCTORS;
  }, [doctors]);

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
  const activeHeroDoctor = heroDoctors[activeHeroIndex] || HERO_DOCTORS[0];

  // Dynamically merge all specialties from live doctor records and registered facilities
  const availableSpecialties = useMemo(() => {
    const set = new Set(BASE_SPECIALTIES);
    (doctors || []).forEach(doc => {
      const spec = doc?.specialty || doc?.specialization;
      if (spec) {
        if (spec.toLowerCase() === 'gynecologist') set.add('Gynecology');
        else if (spec.toLowerCase() === 'dermatologist') set.add('Dermatology');
        else set.add(spec);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [doctors]);

  // Count available doctors per specialization
  const getDoctorCountForSpecialty = (spec) => {
    if (!doctors || doctors.length === 0) return 0;
    if (spec === 'All') return doctors.length;
    const target = spec.toLowerCase();
    return doctors.filter(doc => {
      const docSpec = (doc?.specialty || doc?.specialization || '').toLowerCase();
      if (docSpec === target) return true;
      if (target === 'gynecology' && (docSpec.includes('gynec') || docSpec.includes('ob-gyn'))) return true;
      if (target === 'dermatology' && (docSpec.includes('dermat') || docSpec.includes('skin'))) return true;
      if (target === 'cardiology' && docSpec.includes('cardio')) return true;
      if (target === 'neurology' && docSpec.includes('neuro')) return true;
      if (target === 'pediatrics' && docSpec.includes('pediatr')) return true;
      if (target === 'orthopedics' && docSpec.includes('ortho')) return true;
      if (target === 'general physician' && (docSpec.includes('general') || docSpec.includes('physician'))) return true;
      return false;
    }).length;
  };

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target) &&
        arrowBtnRef.current &&
        !arrowBtnRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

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
    () => (doctors || []).find((d) => d?.name === contactDoctor) || null,
    [doctors, contactDoctor]
  );

  const filteredPractitioners = useMemo(() => {
    const q = practitionerSearch.trim().toLowerCase();
    if (!q) return doctors || [];
    return (doctors || []).filter((d) => {
      const name = (d?.name || '').toLowerCase();
      const spec = (d?.specialty || d?.specialization || '').toLowerCase();
      return name.includes(q) || spec.includes(q);
    });
  }, [doctors, practitionerSearch]);

  const handleSelectSpecialty = (spec) => {
    setSelectedSpecialty(spec);
    setIsDropdownOpen(false);
    setSpecialtySearch('');
    setTimeout(() => {
      const resultsEl = document.getElementById('doctors-results-grid');
      if (resultsEl) {
        resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  const filteredSpecialtiesList = useMemo(() => {
    const q = specialtySearch.trim().toLowerCase();
    if (!q) return availableSpecialties;
    return availableSpecialties.filter(s => s.toLowerCase().includes(q));
  }, [availableSpecialties, specialtySearch]);

  // Dynamic trimmed, case-insensitive search across doctor name, specialization, department & qualifications
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredDoctors = useMemo(() => {
    return (doctors || []).filter(doc => {
      if (!doc) return false;

      // 1. Specialty Filter check
      if (selectedSpecialty !== 'All') {
        const target = selectedSpecialty.toLowerCase();
        const docSpec = (doc?.specialty || doc?.specialization || '').toLowerCase();
        const matchesSpec = 
          docSpec === target ||
          (target === 'gynecology' && (docSpec.includes('gynec') || docSpec.includes('ob-gyn'))) ||
          (target === 'dermatology' && (docSpec.includes('dermat') || docSpec.includes('skin'))) ||
          (target === 'cardiology' && docSpec.includes('cardio')) ||
          (target === 'neurology' && docSpec.includes('neuro')) ||
          (target === 'pediatrics' && docSpec.includes('pediatr')) ||
          (target === 'orthopedics' && docSpec.includes('ortho')) ||
          (target === 'general physician' && (docSpec.includes('general') || docSpec.includes('physician')));
        
        if (!matchesSpec) return false;
      }

      // 2. Search query check
      if (!trimmedQuery) return true;

      const name = (doc.name || '').toLowerCase();
      const specialty = (doc.specialty || doc.specialization || '').toLowerCase();
      const department = (doc.department || '').toLowerCase();
      const qualifications = (doc.qualifications || doc.qualification || '').toLowerCase();
      const bio = (doc.bio || '').toLowerCase();

      return (
        name.includes(trimmedQuery) ||
        specialty.includes(trimmedQuery) ||
        department.includes(trimmedQuery) ||
        qualifications.includes(trimmedQuery) ||
        bio.includes(trimmedQuery)
      );
    });
  }, [doctors, selectedSpecialty, trimmedQuery]);

  const handleViewDoctors = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setTimeout(() => {
      const resultsEl = document.getElementById('doctors-results-grid');
      if (resultsEl) {
        resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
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
    const mailtoUrl = `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(plainText)}`;
    const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(targetEmail)}&su=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(plainText)}`;

    // Open WhatsApp synchronously in user-gesture handler to avoid pop-up blocking
    let waOpened = false;
    if (contactChannel === 'whatsapp') {
      waOpened = Boolean(window.open(waUrl, '_blank', 'noopener,noreferrer'));
    }

    let emailDelivered = false;
    let deliveryNote;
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
      deliveryNote = res.data?.deliveryNote || '';
    } catch {
      deliveryNote =
        contactChannel === 'email'
          ? 'Saved locally & prepared draft. Tap Send via Gmail Web or Mail App below to send externally.'
          : 'Saved locally & logged in Notifications.';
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
      mailtoUrl,
      gmailComposeUrl,
      emailDelivered,
      deliveryNote,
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
      title: emailDelivered ? `Email Delivered (${inquiryId})` : `Message Logged (${inquiryId})`,
      message: emailDelivered
        ? `Real email sent to ${targetEmail}.`
        : `Saved for ${targetDoctorName} (${targetEmail}) via ${channelLabel}.`,
      type: 'success',
      channel: channelLabel
    });

    if (contactChannel === 'whatsapp') {
      dispatch(
        triggerToast(
          waOpened
            ? `WhatsApp inquiry (${inquiryId}) opened and saved.`
            : `Inquiry (${inquiryId}) saved! Tap Open WhatsApp below.`,
          'success'
        )
      );
    } else if (contactChannel === 'email') {
      dispatch(
        triggerToast(
          emailDelivered
            ? `Email delivered directly to ${targetEmail}!`
            : `Message saved! Tap Send via Gmail Web or Mail App below to email ${targetEmail}.`,
          'success'
        )
      );
    } else {
      dispatch(triggerToast(`Direct query (${inquiryId}) delivered to ${hospitalName} inbox.`, 'success'));
    }

    setLastSentInquiry(record);
    setContactName('');
    setContactEmail('');
    setContactRecipientEmail('');
    setContactMsg('');
    setContactDoctor('');
  };

  const handleCopyLastInquiry = async () => {
    if (!lastSentInquiry?.plainText) return;
    try {
      await navigator.clipboard.writeText(lastSentInquiry.plainText);
      dispatch(triggerToast('Inquiry details copied to clipboard.', 'success'));
    } catch {
      dispatch(triggerToast('Unable to copy automatically — please copy from Gmail or WhatsApp.', 'info'));
    }
  };

  const handleShareLastInquiry = async () => {
    if (!lastSentInquiry?.plainText) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `MediCare+ Message (${lastSentInquiry.id})`,
          text: lastSentInquiry.plainText
        });
        return;
      } catch {
        // User cancelled share sheet
      }
    }
    handleCopyLastInquiry();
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
              <button
                onClick={() => {
                  const el = document.getElementById('experts-grid');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-bold py-3.5 px-6 text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Book Appointment Now</span>
              </button>
              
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
            
            <div className="w-full max-w-sm h-[320px] md:h-[400px] overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700/60 shadow-xl dark:shadow-2xl relative">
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
            </div>
          </div>
        </section>
      </div>

      {/* 2. ACCREDITATIONS MARQUEE */}
      <InfiniteMarquee />

      {/* 3. MEDICAL EXPERTS GRID */}
      <section id="experts-grid" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 scroll-mt-20">
        <div className="text-center space-y-2">
          <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">On-Duty Medical Practitioners</span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Consult Our Top Specialists</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Browse verified profiles, view real-time availability calendar, and schedule consultation visits instantly.
          </p>
        </div>

        {/* Compact Single Horizontal Doctor Search Bar with Specialization Arrow Popup */}
        <div className="max-w-2xl mx-auto w-full relative">
          <form
            onSubmit={handleViewDoctors}
            className="flex items-center w-full bg-white dark:bg-[#0c101d] border border-slate-200 dark:border-white/10 rounded-2xl shadow-md p-1.5 sm:p-2 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20"
          >
            {/* Left Search Icon */}
            <div className="pl-2.5 sm:pl-3.5 pr-1.5 sm:pr-2 text-slate-400 dark:text-slate-500 flex items-center pointer-events-none shrink-0">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
            </div>

            {/* Search Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctor or specialization..."
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none py-1.5 sm:py-2 px-1 font-medium"
              aria-label="Search doctor or specialization"
            />

            {/* Clear Search Text Button */}
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 sm:p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg transition mr-1 cursor-pointer shrink-0"
                title="Clear search text"
                aria-label="Clear search text"
              >
                <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}

            {/* Right-Side Premium Arrow Dropdown Button */}
            <button
              ref={arrowBtnRef}
              type="button"
              onClick={() => setIsDropdownOpen(prev => !prev)}
              aria-label="Filter by doctor specialization"
              aria-expanded={isDropdownOpen}
              className={`relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer shrink-0 border ${
                isDropdownOpen || selectedSpecialty !== 'All'
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-600/30'
                  : 'bg-emerald-500/10 dark:bg-emerald-500/15 hover:bg-emerald-500/20 dark:hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-500/30'
              }`}
              title="Select Specialization"
            >
              <ChevronDown 
                className={`w-4 h-4 transition-transform duration-300 ${
                  isDropdownOpen ? 'rotate-180 text-white' : 'rotate-0'
                }`} 
              />
              {selectedSpecialty !== 'All' && !isDropdownOpen && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0c101d]" />
              )}
            </button>
          </form>

          {/* Premium Specialization Dropdown / Popup */}
          {isDropdownOpen && (
            <div
              ref={dropdownRef}
              className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-2 sm:w-80 max-w-[calc(100vw-2rem)] z-50 rounded-2xl bg-white/95 dark:bg-[#0c101d]/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-2xl p-2 animate-in fade-in zoom-in-95 duration-200 text-left"
            >
              {/* Dropdown Header */}
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
                  <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Specializations</span>
                </div>
                {selectedSpecialty !== 'All' && (
                  <button
                    type="button"
                    onClick={() => handleSelectSpecialty('All')}
                    className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>

              {/* Internal Specialization Search */}
              <div className="p-1.5 pt-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={specialtySearch}
                    onChange={(e) => setSpecialtySearch(e.target.value)}
                    placeholder="Filter specializations..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/80 rounded-lg text-slate-800 dark:text-white placeholder-slate-400 border border-slate-200/60 dark:border-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30"
                  />
                  {specialtySearch && (
                    <button
                      type="button"
                      onClick={() => setSpecialtySearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Specialization Options List with Hidden Scrollbar */}
              <div className="mt-1 max-h-60 overflow-y-auto space-y-0.5 pr-0.5 scrollbar-thin">
                {/* "All Doctors" Option */}
                {(!specialtySearch || 'all doctors'.includes(specialtySearch.toLowerCase()) || 'all'.includes(specialtySearch.toLowerCase())) && (
                  <button
                    type="button"
                    onClick={() => handleSelectSpecialty('All')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                      selectedSpecialty === 'All'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>All Doctors</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({getDoctorCountForSpecialty('All')})
                      </span>
                    </div>
                    {selectedSpecialty === 'All' && (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </button>
                )}

                {/* Filtered Doctor Specialties */}
                {filteredSpecialtiesList.map((spec) => {
                  const count = getDoctorCountForSpecialty(spec);
                  const isSelected = selectedSpecialty.toLowerCase() === spec.toLowerCase();
                  return (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => handleSelectSpecialty(spec)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span>{spec}</span>
                        {count > 0 && (
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({count})
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}

                {filteredSpecialtiesList.length === 0 && (
                  <div className="py-4 text-center text-xs text-slate-400">
                    No matching specializations
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Search & Filter Helper Bar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-2 pt-2 text-[11px] text-slate-400">
            <div className="flex items-center flex-wrap gap-1.5">
              {selectedSpecialty !== 'All' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold">
                  <span>Specialization: <strong>{selectedSpecialty}</strong></span>
                  <button
                    type="button"
                    onClick={() => setSelectedSpecialty('All')}
                    className="hover:text-emerald-900 dark:hover:text-white p-0.5 cursor-pointer"
                    title="Remove filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ) : null}

              <span>
                {trimmedQuery ? (
                  <>
                    Matching <strong className="text-emerald-600 dark:text-emerald-400">"{searchQuery}"</strong> ({filteredDoctors.length} {filteredDoctors.length === 1 ? 'specialist' : 'specialists'})
                  </>
                ) : (
                  <>
                    Showing {selectedSpecialty === 'All' ? 'all' : selectedSpecialty} specialists ({filteredDoctors.length} available)
                  </>
                )}
              </span>
            </div>

            {(trimmedQuery || selectedSpecialty !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSpecialty('All');
                }}
                className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer shrink-0"
              >
                Reset &amp; View All
              </button>
            )}
          </div>
        </div>

        {/* Doctors Grid */}
        {filteredDoctors.length > 0 ? (
          <div id="doctors-results-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 scroll-mt-24">
            {filteredDoctors.map(doc => (
              <div 
                key={doc._id || doc.id}
                className="group bg-white/70 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden hover:border-emerald-500/50 hover:shadow-xl transition duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={getDoctorPhoto(doc)}
                      alt={doc.name}
                      onError={(e) => {
                        e.currentTarget.src = doc?.gender === 'Female' ? '/doctor_female_default.jpg' : '/doctor_male_default.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-500 fill-current" />
                      {doc.rating}
                    </span>
                  </div>

                  <div className="p-5 text-left space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-100 dark:border-emerald-800">
                        {doc.specialty}
                      </span>
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                        Success: {doc.successRate}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-slate-800 dark:text-white text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                      {doc.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {doc.bio}
                    </p>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
                      <span>Rate: <strong className="text-slate-800 dark:text-white">₹{doc.fees}</strong>/visit</span>
                      <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                        <Calendar className="w-3.5 h-3.5" />
                        {doc.availableDays?.length || 0} Days Active
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <button
                    onClick={() => dispatch(viewDoctorProfile(doc._id || doc.id))}
                    className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow transition duration-200 cursor-pointer"
                  >
                    Book Consultation
                  </button>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm space-y-4 max-w-lg mx-auto">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No doctors found
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {trimmedQuery || selectedSpecialty !== 'All' ? (
                  <>No specialists found matching your search criteria. Try adjusting your query or selecting another doctor specialization.</>
                ) : (
                  <>No doctors are currently available. Please check back shortly.</>
                )}
              </p>
            </div>
            {(trimmedQuery || selectedSpecialty !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSpecialty('All');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition cursor-pointer"
              >
                View All Doctors
              </button>
            )}
          </div>
        )}
      </section>

      {/* 4. DIAGNOSTICS SERVICES PREVIEW */}
      <section id="home-services-preview" className="bg-white/30 dark:bg-slate-900/40 backdrop-blur-md border-y border-slate-200/50 dark:border-slate-800 py-16 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="text-left space-y-2">
              <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">Diagnostic Screening Packages</span>
              <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Modern Diagnostic Procedures</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                Equipped with top-tier screening facilities, offering hematology, radiology, and cardiology testing services.
              </p>
            </div>
            <button
              onClick={() => dispatch(setView('diagnostics'))}
              className="px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition shadow-sm shrink-0 cursor-pointer"
            >
              View All Diagnostic Services
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(() => {
              if (!Array.isArray(services)) return null;
              const heart = services.find(s => s?.image === '/heart_3d.png');
              const lungs = services.find(s => s?.image === '/lungs_3d.png');
              const brain = services.find(s => s?.image === '/brain_3d.png');
              const dna = services.find(s => s?.image === '/dna_3d.png');
              
              const curated = [];
              if (heart) curated.push(heart);
              if (lungs) curated.push(lungs);
              if (brain) curated.push(brain);
              if (dna) curated.push(dna);
              
              const finalServices = curated.length > 0 ? curated : services.slice(0, 4);
              
              return finalServices.map(serv => {
                if (!serv) return null;
                return (
                  <div 
                    key={serv._id || serv.id}
                    onClick={() => dispatch(viewServiceDetails(serv._id || serv.id))}
                    className="group bg-white/70 dark:bg-slate-900/90 backdrop-blur-md rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden hover:border-emerald-500/40 hover:shadow-xl transition cursor-pointer text-left flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 relative bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                        <img 
                          src={serv.image} 
                          alt={serv.name} 
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
                        />
                      </div>
                      
                      <div className="p-5 space-y-2">
                        <h4 className="font-extrabold text-slate-800 dark:text-white text-xs leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                          {serv.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                          {serv.description}
                        </p>
                      </div>
                    </div>
                    
                    <div className="p-5 pt-0 border-t border-slate-100 dark:border-slate-800 mt-auto flex items-center justify-between text-xs">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Base Price</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">₹{serv.fees}.00</span>
                    </div>
                  </div>
                );
              });
            })()}
          </div>

        </div>
      </section>

      {/* 5. PATIENT TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400">Patient Testimonials</span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">What Our Patients Say</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { quote: "The online booking flow was extremely smooth. I paid with Stripe, walked in at my selected slot, and didn't have to wait a single minute. Dr. Sarah was incredible.", author: "Alice Miller", role: "Cardiac Patient", rating: 5 },
            { quote: "Onboarding my child for her annual checkup was simple. The diagnostic report came straight to my inbox, and the checklists prepared us perfectly. 5 stars!", author: "Robert Chen", role: "Parent", rating: 5 },
            { quote: "The Doctor and Admin dashboards sync up instantly. MediCare+ is by far the most modern medical portal I have ever used. Highly professional clinical teams.", author: "Emily Watson", role: "General Patient", rating: 5 }
          ].map((test, index) => (
            <div key={index} className="bg-white/70 dark:bg-slate-900/80 backdrop-blur-md p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-left space-y-4 shadow-sm">
              <div className="flex gap-1">
                {[...Array(test.rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-amber-500 fill-current" />
                ))}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed italic">
                "{test.quote}"
              </p>
              <div className="flex items-center gap-3 pt-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">
                  {test.author[0]}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white">{test.author}</h4>
                  <p className="text-[10px] text-slate-400">{test.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. CONTACT US */}
      <section id="contact-us" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white rounded-3xl p-6 md:p-10 border border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-2xl flex flex-col md:flex-row gap-8 items-center transition-colors">
          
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
                Saved locally with one-tap fallback links &amp; notification alerts.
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
                          setContactDoctor('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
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
                    className="absolute left-0 right-0 mt-2 z-50 rounded-2xl bg-white/95 dark:bg-[#0c1222]/95 backdrop-blur-2xl border border-slate-200/90 dark:border-white/15 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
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

              {lastSentInquiry && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {lastSentInquiry.emailDelivered
                        ? `Email Delivered (${lastSentInquiry.id}) to ${lastSentInquiry.targetEmail}`
                        : `Saved ${lastSentInquiry.id} for ${lastSentInquiry.doctor}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLastSentInquiry(null)}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-0.5 cursor-pointer"
                      aria-label="Dismiss inquiry receipt"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {lastSentInquiry.deliveryNote && (
                    <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lastSentInquiry.deliveryNote}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={lastSentInquiry.gmailComposeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-700 transition"
                    >
                      <Mail className="w-3 h-3" />
                      <span>Send via Gmail Web</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <a
                      href={lastSentInquiry.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[10px] hover:bg-emerald-700 transition"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>WhatsApp</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <a
                      href={lastSentInquiry.mailtoUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-bold text-[10px] hover:border-emerald-500 transition"
                    >
                      <Mail className="w-3 h-3" />
                      <span>Mail App</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleShareLastInquiry}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[10px] hover:border-emerald-500 transition cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Share</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLastInquiry}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[10px] hover:border-emerald-500 transition cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>

        </div>
      </section>

    </div>
  );
}
