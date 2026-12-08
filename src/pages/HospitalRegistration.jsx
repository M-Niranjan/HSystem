import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Building2, 
  MapPin, 
  User, 
  CreditCard, 
  CheckCircle, 
  ArrowRight, 
  ArrowLeft, 
  ShieldCheck, 
  Phone, 
  Mail, 
  FileText, 
  Lock, 
  Clock, 
  Check, 
  Sparkles,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { registerHospitalThunk } from '../store/slices/authSlice';
import { setView, fetchPublicHospitalsThunk, showDuplicatePopup } from '../store/slices/medicareSlice';
import { addNotification } from '../utils/notifications';
import { getLocalHospitals } from '../utils/localHospitals';
import { buildDuplicateConflictPayload } from '../utils/duplicatePopup';
import BoundedSelect from '../components/BoundedSelect';

export default function HospitalRegistration() {
  const dispatch = useDispatch();
  const { loading, error } = useSelector(state => state.auth);
  const { publicHospitals } = useSelector(state => state.medicare);

  const [step, setStep] = useState(1);
  const [submittedHospital, setSubmittedHospital] = useState(null);
  const [localError, setLocalError] = useState(null);

  const [formData, setFormData] = useState({
    // Step 1: Hospital Facility Info
    hospitalName: '',
    slug: '',
    type: 'Multi-Specialty',
    licenseNumber: '',
    emergency24x7: true,
    website: '',

    // Step 2: Location & Contact
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    phone: '',
    contactEmail: '',
    emergencyHotline: '',

    // Step 3: Hospital Admin Account
    adminFullName: '',
    adminEmail: '',
    adminPassword: '',
    adminPhone: '',

    // Step 4: SaaS Subscription Tier
    subscriptionPlan: 'PROFESSIONAL'
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => {
      const updated = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      };
      // Auto-generate slug when hospitalName changes if slug hasn't been manually edited
      if (name === 'hospitalName') {
        updated.slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      }
      return updated;
    });
  };

  const handleNext = () => {
    setLocalError(null);
    const knownHospitals = [...(publicHospitals || []), ...(getLocalHospitals() || [])];

    if (step === 1) {
      if (!formData.hospitalName.trim() || !formData.licenseNumber.trim()) {
        setLocalError('Hospital Name and Healthcare License Number are required.');
        return;
      }
      const cleanLicense = formData.licenseNumber.trim().toLowerCase();
      const dupLicense = knownHospitals.find(
        (h) => (h?.registrationNumber || '').trim().toLowerCase() === cleanLicense
      );
      if (dupLicense) {
        const msg = `Medical License Number "${formData.licenseNumber.trim()}" is already registered with "${dupLicense.hospitalName || dupLicense.name}".`;
        setLocalError(msg);
        dispatch(
          showDuplicatePopup(
            buildDuplicateConflictPayload({
              section: 'Hospital Registration',
              field: 'Medical License / Registration Number',
              value: formData.licenseNumber.trim(),
              message: msg
            })
          )
        );
        return;
      }
    } else if (step === 2) {
      if (!formData.address.trim() || !formData.city.trim() || !formData.contactEmail.trim() || !formData.phone.trim()) {
        setLocalError('Please complete all address and contact communication details.');
        return;
      }
      const cleanEmail = formData.contactEmail.trim().toLowerCase();
      const dupEmail = knownHospitals.find(
        (h) => (h?.email || h?.contactEmail || '').trim().toLowerCase() === cleanEmail
      );
      if (dupEmail) {
        const msg = `Hospital contact email "${cleanEmail}" is already registered to "${dupEmail.hospitalName || dupEmail.name}".`;
        setLocalError(msg);
        dispatch(
          showDuplicatePopup(
            buildDuplicateConflictPayload({
              section: 'Hospital Registration',
              field: 'Hospital Contact Email',
              value: cleanEmail,
              message: msg
            })
          )
        );
        return;
      }
      const normPhone = formData.phone.replace(/\D/g, '');
      const dupPhone = normPhone.length >= 6 && knownHospitals.find(
        (h) => (h?.phone || '').replace(/\D/g, '') === normPhone
      );
      if (dupPhone) {
        const msg = `Main phone number "${formData.phone.trim()}" is already registered to "${dupPhone.hospitalName || dupPhone.name}".`;
        setLocalError(msg);
        dispatch(
          showDuplicatePopup(
            buildDuplicateConflictPayload({
              section: 'Hospital Registration',
              field: 'Hospital Main Phone',
              value: formData.phone.trim(),
              message: msg
            })
          )
        );
        return;
      }
    } else if (step === 3) {
      if (!formData.adminFullName.trim() || !formData.adminEmail.trim() || !formData.adminPassword.trim()) {
        setLocalError('Primary administrator name, email, and password are required.');
        return;
      }
      if (formData.adminPassword.length < 6) {
        setLocalError('Administrator password must be at least 6 characters long.');
        return;
      }
      const cleanAdminEmail = formData.adminEmail.trim().toLowerCase();
      let dupAdmin = knownHospitals.find(
        (h) => (h?.adminInfo?.email || '').trim().toLowerCase() === cleanAdminEmail
      );
      let storedMockAdmin = null;
      try {
        const mockUsers = JSON.parse(localStorage.getItem('sh_mock_users') || '[]');
        storedMockAdmin = mockUsers.find((u) => (u.email || '').toLowerCase() === cleanAdminEmail);
      } catch {
        // Ignore storage read issues
      }
      if (dupAdmin || storedMockAdmin || cleanAdminEmail === 'admin@medicare.com' || cleanAdminEmail === 'superadmin@medicare.com') {
        const storedPass = storedMockAdmin?.demoPassword || 'admin123';
        const samePass = formData.adminPassword === storedPass;
        const msg = samePass
          ? `Administrator account "${cleanAdminEmail}" with this exact password already exists.`
          : `Administrator email "${cleanAdminEmail}" already exists in the system.`;
        setLocalError(msg);
        dispatch(
          showDuplicatePopup(
            buildDuplicateConflictPayload({
              section: 'Hospital Registration (Admin Account)',
              field: samePass ? 'Admin Email & Password' : 'Administrator Email',
              value: cleanAdminEmail,
              message: msg,
              primaryActionLabel: 'Admin Portal Login',
              primaryActionType: 'switch_to_admin'
            })
          )
        );
        return;
      }
    }
    setStep(prev => prev + 1);
  };

  const handlePrev = () => {
    setLocalError(null);
    setStep(prev => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);

    const payload = {
      hospitalName: formData.hospitalName,
      name: formData.hospitalName,
      slug: formData.slug || formData.hospitalName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      hospitalType: formData.type,
      type: formData.type,
      registrationNumber: formData.licenseNumber,
      licenseNumber: formData.licenseNumber,
      emergency24x7: formData.emergency24x7,
      website: formData.website,
      hospitalAddress: formData.address,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      postalCode: formData.postalCode,
      country: formData.country,
      contactNumber: formData.phone,
      phone: formData.phone,
      hospitalEmail: formData.contactEmail,
      contactEmail: formData.contactEmail,
      emergencyHotline: formData.emergencyHotline || formData.phone,
      adminFullName: formData.adminFullName,
      adminName: formData.adminFullName,
      adminEmail: formData.adminEmail,
      password: formData.adminPassword,
      adminPassword: formData.adminPassword,
      adminPhone: formData.adminPhone,
      subscriptionPlan: formData.subscriptionPlan
    };

    try {
      const res = await dispatch(registerHospitalThunk(payload)).unwrap();
      const createdHosp = res.hospital || {
        name: formData.hospitalName,
        hospitalName: formData.hospitalName,
        hospitalCode: 'MED-NEW',
        status: 'PENDING',
        contactEmail: formData.contactEmail
      };
      setSubmittedHospital(createdHosp);
      dispatch(fetchPublicHospitalsThunk());
      addNotification({
        title: 'Hospital Registration Submitted',
        message: `${createdHosp.name || createdHosp.hospitalName || formData.hospitalName} (${createdHosp.hospitalCode || 'Pending Code'}) is pending Super Admin approval.`,
        type: 'info',
        channel: 'Hospital Onboarding'
      });
    } catch (err) {
      setLocalError(err || 'Hospital registration submission failed. Please check your data and retry.');
    }
  };

  // If already registered and showing PENDING confirmation
  if (submittedHospital) {
    return (
      <div className="min-h-screen py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-8 sm:p-10 text-center animate-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-amber-500/15 border-2 border-amber-500/30 text-amber-500 mx-auto flex items-center justify-center mb-6">
            <Clock className="w-10 h-10 animate-pulse" />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20 mb-4">
            Status: Pending Super Admin Approval
          </span>

          <h2 className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
            Registration Submitted!
          </h2>

          <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-left space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Hospital Name:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {submittedHospital.name || submittedHospital.hospitalName || formData.hospitalName}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Hospital Code:</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{submittedHospital.hospitalCode || 'Assigned upon review'}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Administrator Email:</span>
              <span className="font-bold text-slate-900 dark:text-white">{formData.adminEmail}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Selected SaaS Plan:</span>
              <span className="font-bold uppercase text-indigo-600 dark:text-indigo-400">{formData.subscriptionPlan}</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-5 leading-relaxed">
            New hospital registrations start in <strong>Pending Review</strong> status before appearing in the public hospital branch list.
            Approve it in the <strong>Super Admin Console</strong> to activate both your branch portal and administrator login immediately.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => dispatch(setView('patient-home'))}
              className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
            >
              Public Portal
            </button>
            <button
              onClick={() => {
                dispatch(setView('super-admin-dashboard'));
                try {
                  window.history.pushState(null, '', '/super-admin');
                } catch {
                  // safe
                }
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
            >
              Super Admin Approval
            </button>
            <button
              onClick={() => dispatch(setView('admin-panel'))}
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
            >
              Admin Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const steps = [
    { num: 1, label: 'Facility Profile', icon: Building2 },
    { num: 2, label: 'Location & Contact', icon: MapPin },
    { num: 3, label: 'Admin Account', icon: User },
    { num: 4, label: 'Subscription Tier', icon: CreditCard }
  ];

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        
        {/* Top Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 apple-eyebrow mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Join MediCare+ SaaS Network
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
            Register Your Hospital
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xl mx-auto">
            Deploy your dedicated digital hospital portal with patient booking, doctor workflows, pharmacy, laboratory, and automated billing.
          </p>
        </div>

        {/* Progress Stepper */}
        <div className="grid grid-cols-4 gap-2 sm:gap-4 mb-8">
          {steps.map(s => {
            const Icon = s.icon;
            const isCompleted = step > s.num;
            const isCurrent = step === s.num;
            return (
              <div 
                key={s.num} 
                className={`p-3 rounded-2xl border text-center transition ${
                  isCurrent 
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-sm' 
                    : isCompleted 
                    ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900' 
                    : 'border-slate-200/50 dark:border-slate-800/50 opacity-60'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl mx-auto flex items-center justify-center font-bold text-xs mb-1.5 ${
                  isCurrent 
                    ? 'bg-emerald-600 text-white' 
                    : isCompleted 
                    ? 'bg-emerald-500/20 text-emerald-600' 
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}>
                  {isCompleted ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 hidden sm:block truncate">
                  {s.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Form Container */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-10">
          
          {(localError || error) && (
            <div className="p-4 mb-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{localError || error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* STEP 1: Facility Profile */}
            {step === 1 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Hospital Facility Profile</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Basic details about your clinic or healthcare center</p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Hospital / Clinic Legal Name *
                  </label>
                  <input
                    type="text"
                    required
                    name="hospitalName"
                    value={formData.hospitalName}
                    onChange={handleChange}
                    placeholder="e.g. Apex Multi-Specialty Hospital"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      URL Slug Identifier
                    </label>
                    <input
                      type="text"
                      name="slug"
                      value={formData.slug}
                      onChange={handleChange}
                      placeholder="e.g. apex-hospital"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">medicare.com/portal/{formData.slug || 'apex-hospital'}</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Facility Classification
                    </label>
                    <BoundedSelect
                      ariaLabel="Facility Classification"
                      value={formData.type}
                      options={[
                        { value: 'Multi-Specialty', label: 'Multi-Specialty Hospital' },
                        { value: 'General', label: 'General Hospital' },
                        { value: 'Super-Specialty', label: 'Super-Specialty Care' },
                        { value: 'Clinic', label: 'Outpatient Clinic' },
                        { value: 'Diagnostic Center', label: 'Diagnostic & Pathology Lab' }
                      ]}
                      onChange={(nextType) => handleChange({ target: { name: 'type', value: nextType } })}
                      accent="emerald"
                      triggerClassName="px-4 py-2.5 text-sm font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Healthcare Regulatory License Number *
                    </label>
                    <input
                      type="text"
                      required
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleChange}
                      placeholder="e.g. HOSP-REG-2025-9874"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Official Website (Optional)
                    </label>
                    <input
                      type="url"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      placeholder="https://www.apexhospital.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <input
                    type="checkbox"
                    id="emergency24x7"
                    name="emergency24x7"
                    checked={formData.emergency24x7}
                    onChange={handleChange}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <label htmlFor="emergency24x7" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    This hospital operates an active 24/7 Emergency &amp; Ambulance Trauma response service
                  </label>
                </div>
              </div>
            )}

            {/* STEP 2: Location & Contact */}
            {step === 2 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Facility Location &amp; Contact</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Physical address and public dispatch contact info</p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="e.g. 102 Healthcare Avenue, Medical District"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Mumbai"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      State / Province
                    </label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="e.g. Maharashtra"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      name="postalCode"
                      value={formData.postalCode}
                      onChange={handleChange}
                      placeholder="e.g. 400001"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Hospital Contact Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 (22) 2345-6789"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Hospital Contact Email *
                    </label>
                    <input
                      type="email"
                      required
                      name="contactEmail"
                      value={formData.contactEmail}
                      onChange={handleChange}
                      placeholder="info@apexhospital.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    24/7 Emergency Hotline (Optional)
                  </label>
                  <input
                    type="tel"
                    name="emergencyHotline"
                    value={formData.emergencyHotline}
                    onChange={handleChange}
                    placeholder="108 or +91 98765 43210"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            )}

            {/* STEP 3: Admin Account */}
            {step === 3 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Primary Hospital Administrator</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Master account created with full HOSPITAL_ADMIN permissions</p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Administrator Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    name="adminFullName"
                    value={formData.adminFullName}
                    onChange={handleChange}
                    placeholder="e.g. Dr. Rajesh Kumar, MD"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Administrator Login Email *
                    </label>
                    <input
                      type="email"
                      required
                      name="adminEmail"
                      value={formData.adminEmail}
                      onChange={handleChange}
                      placeholder="admin@apexhospital.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Admin Mobile / WhatsApp
                    </label>
                    <input
                      type="tel"
                      name="adminPhone"
                      value={formData.adminPhone}
                      onChange={handleChange}
                      placeholder="+91 98765 00000"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Master Password *
                  </label>
                  <input
                    type="password"
                    required
                    name="adminPassword"
                    value={formData.adminPassword}
                    onChange={handleChange}
                    placeholder="••••••••••••"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Must be at least 6 characters with letters and numbers.</span>
                </div>
              </div>
            )}

            {/* STEP 4: Subscription Tier */}
            {step === 4 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Choose SaaS Subscription Tier</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">All plans begin with a 14-day full platform evaluation trial</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* BASIC */}
                  <div
                    onClick={() => setFormData(prev => ({ ...prev, subscriptionPlan: 'BASIC' }))}
                    className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      formData.subscriptionPlan === 'BASIC'
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-500">Starter</span>
                        {formData.subscriptionPlan === 'BASIC' && (
                          <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">BASIC</h4>
                      <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                        $99<span className="text-xs font-medium text-slate-400">/mo</span>
                      </p>
                      <ul className="mt-4 space-y-2 text-[11px] text-slate-600 dark:text-slate-400">
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Up to 5 Doctors</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Up to 15 Staff</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> 1,000 Appointments/mo</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Basic Patient Portal</li>
                      </ul>
                    </div>
                  </div>

                  {/* PROFESSIONAL */}
                  <div
                    onClick={() => setFormData(prev => ({ ...prev, subscriptionPlan: 'PROFESSIONAL' }))}
                    className={`p-4 rounded-2xl border-2 relative transition cursor-pointer flex flex-col justify-between ${
                      formData.subscriptionPlan === 'PROFESSIONAL'
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 shadow-lg'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div className="absolute -top-2.5 right-4 bg-emerald-600 text-white font-extrabold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full">
                      Most Popular
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-emerald-600">Growth</span>
                        {formData.subscriptionPlan === 'PROFESSIONAL' && (
                          <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">PROFESSIONAL</h4>
                      <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                        $249<span className="text-xs font-medium text-slate-400">/mo</span>
                      </p>
                      <ul className="mt-4 space-y-2 text-[11px] text-slate-600 dark:text-slate-400">
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Up to 25 Doctors</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Up to 50 Staff</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> 10,000 Appointments/mo</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Pharmacy &amp; Lab Modules</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Emergency Bed Dispatch</li>
                      </ul>
                    </div>
                  </div>

                  {/* ENTERPRISE */}
                  <div
                    onClick={() => setFormData(prev => ({ ...prev, subscriptionPlan: 'ENTERPRISE' }))}
                    className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      formData.subscriptionPlan === 'ENTERPRISE'
                        ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-indigo-500">Unrestricted</span>
                        {formData.subscriptionPlan === 'ENTERPRISE' && (
                          <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">ENTERPRISE</h4>
                      <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                        $599<span className="text-xs font-medium text-slate-400">/mo</span>
                      </p>
                      <ul className="mt-4 space-y-2 text-[11px] text-slate-600 dark:text-slate-400">
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-500" /> Unlimited Doctors &amp; Staff</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-500" /> Unlimited Bookings</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-500" /> Multi-building Ward Control</li>
                        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-500" /> Dedicated SLA &amp; Support</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No credit card charged immediately. Billing begins only after Super Admin approval and conclusion of your 14-day free trial.
                  </p>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
                >
                  Next Step
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting Application...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Submit Hospital Application
                    </>
                  )}
                </button>
              )}
            </div>
          </form>

        </div>
      </div>
    </div>
  );
}
