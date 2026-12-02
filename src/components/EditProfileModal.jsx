import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  User,
  Mail,
  Phone,
  HeartPulse,
  Calendar,
  ShieldAlert,
  Pencil,
  Camera,
  Upload,
  RefreshCw,
  Trash2,
  X,
  Check
} from 'lucide-react';
import { updateAuthUser } from '../store/slices/authSlice';
import { updateGlobalPatientProfileThunk, patchPatientOverview } from '../store/slices/dataSlice';
import { triggerToast } from '../store/slices/medicareSlice';
import { addNotification } from '../utils/notifications';

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const GENDERS = ['Male', 'Female', 'Other'];

const calculateAgeFromDob = (dobStr) => {
  if (!dobStr || typeof dobStr !== 'string') return '';
  const parsed = new Date(dobStr);
  if (Number.isNaN(parsed.getTime())) return '';
  const now = new Date();
  let years = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    years -= 1;
  }
  return years >= 0 && years <= 130 ? years : '';
};

const deriveDobFromAge = (ageVal, existingDob) => {
  const parsedAge = Number(ageVal);
  if (!Number.isFinite(parsedAge) || parsedAge < 0 || parsedAge > 130) {
    return existingDob || '';
  }
  const intAge = Math.round(parsedAge);
  const now = new Date();
  let monthDay = '01-01';
  let birthYear = now.getFullYear() - intAge;
  if (existingDob && /^\d{4}-\d{2}-\d{2}$/.test(existingDob)) {
    const [, mm, dd] = existingDob.split('-');
    monthDay = `${mm}-${dd}`;
    const m = parseInt(mm, 10) - 1;
    const d = parseInt(dd, 10);
    if (now.getMonth() < m || (now.getMonth() === m && now.getDate() < d)) {
      birthYear -= 1;
    }
  }
  return `${Math.max(1900, birthYear)}-${monthDay}`;
};

const compressImageToDataUrl = (file, maxSize = 256) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export default function EditProfileModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const { user, role } = useSelector((state) => state.auth);
  const { unifiedDashboard, globalProfile } = useSelector((state) => state.data);

  const normRole = (role || user?.role || '').toLowerCase();
  const isPatient = normRole === 'patient' || !normRole;
  const overview = useMemo(
    () => unifiedDashboard?.overview || globalProfile || null,
    [unifiedDashboard?.overview, globalProfile]
  );

  const [profilePhoto, setProfilePhoto] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('B+');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [age, setAge] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [facingMode, setFacingMode] = useState('user');
  const wasOpenRef = useRef(false);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraLoading(false);
    setCameraError('');
    setIsCameraOpen(false);
  }, []);

  // Populate fields strictly on open transition so user typing is never overwritten
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const initialDob = user?.dateOfBirth || overview?.dateOfBirth || '';
      const computedAge = calculateAgeFromDob(initialDob);
      const initialAge =
        user?.age !== undefined && user?.age !== null && user?.age !== ''
          ? user.age
          : overview?.age !== undefined && overview?.age !== null && overview?.age !== ''
            ? overview.age
            : computedAge;

      setProfilePhoto(user?.profilePhoto || user?.photoURL || overview?.profilePhoto || '');
      setFullName(user?.fullName || overview?.fullName || '');
      setPhone(user?.phoneNumber || overview?.phone || '');
      setGender(user?.gender || overview?.gender || 'Male');
      setBloodGroup(user?.bloodGroup || overview?.bloodGroup || 'B+');
      setDateOfBirth(initialDob);
      setAge(initialAge !== '' && initialAge !== null && initialAge !== undefined ? String(initialAge) : '');
      setEmergencyName(user?.emergencyContact?.name || overview?.emergencyContact?.name || '');
      setEmergencyPhone(user?.emergencyContact?.phone || overview?.emergencyContact?.phone || '');
    }
    if (!isOpen && wasOpenRef.current) {
      stopCamera();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, user, overview, stopCamera]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {
        // Auto-play handled gracefully
      });
    }
  }, [isCameraOpen, facingMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, stopCamera]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleOpenCamera = async (requestedMode = facingMode) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    setCameraError('');
    setIsCameraOpen(true);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setIsCameraLoading(false);
      setCameraError('Live browser camera requires HTTPS or localhost. Use Native Camera below.');
      return;
    }

    setIsCameraLoading(true);
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: requestedMode, width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false
        });
      } catch (constraintErr) {
        if (constraintErr?.name === 'NotAllowedError' || constraintErr?.name === 'PermissionDeniedError') {
          throw constraintErr;
        }
        // Retry with universal default video constraint for laptop/USB cameras
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      setFacingMode(requestedMode);
      setIsCameraLoading(false);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {
          // Auto-play fallback
        });
      }
    } catch (err) {
      setIsCameraLoading(false);
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      setCameraError(
        denied
          ? 'Camera permission was blocked. Allow camera access in browser settings and retry.'
          : 'Could not start live camera on this device. Retry or use Native Camera.'
      );
    }
  };

  const handleSwitchCamera = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    handleOpenCamera(nextMode);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const size = 256;
    const minSide = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - minSide) / 2;
    const sy = (video.videoHeight - minSide) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (facingMode === 'user') {
        ctx.translate(size, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
      setProfilePhoto(canvas.toDataURL('image/jpeg', 0.85));
    }
    stopCamera();
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      dispatch(triggerToast('Please select a valid image file (JPG, PNG, WEBP).', 'warning'));
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, 256);
      setProfilePhoto(compressed);
      stopCamera();
    } catch {
      dispatch(triggerToast('Could not process selected photo.', 'error'));
    }
  };

  const handleAgeChange = (rawVal) => {
    setAge(rawVal);
    if (rawVal === '') return;
    const parsed = Number(rawVal);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 130) {
      const derivedDob = deriveDobFromAge(parsed, dateOfBirth);
      if (derivedDob) setDateOfBirth(derivedDob);
    }
  };

  const handleDobChange = (nextDob) => {
    setDateOfBirth(nextDob);
    const computed = calculateAgeFromDob(nextDob);
    if (computed !== '') {
      setAge(String(computed));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      dispatch(triggerToast('Please enter your full name.', 'warning'));
      return;
    }

    const numericAge = age !== '' && Number.isFinite(Number(age))
      ? Math.max(0, Math.min(130, Math.round(Number(age))))
      : calculateAgeFromDob(dateOfBirth);
    const resolvedAge = numericAge !== '' && numericAge !== null && numericAge !== undefined ? numericAge : undefined;
    const resolvedDob = dateOfBirth || (resolvedAge !== undefined ? deriveDobFromAge(resolvedAge, '') : '');
    const emergencyContactPayload = (emergencyName.trim() || emergencyPhone.trim())
      ? {
          name: emergencyName.trim() || user?.emergencyContact?.name || overview?.emergencyContact?.name || 'Emergency Contact',
          relationship: user?.emergencyContact?.relationship || overview?.emergencyContact?.relationship || 'Family',
          phone: emergencyPhone.trim() || user?.emergencyContact?.phone || overview?.emergencyContact?.phone || ''
        }
      : undefined;

    setSaving(true);
    const updatedAuthFields = {
      fullName: trimmedName,
      profilePhoto,
      phoneNumber: phone.trim(),
      gender,
      profileUpdatedAt: Date.now(),
      ...(isPatient
        ? {
            bloodGroup,
            dateOfBirth: resolvedDob,
            ...(resolvedAge !== undefined ? { age: resolvedAge } : {}),
            ...(emergencyContactPayload ? { emergencyContact: emergencyContactPayload } : {})
          }
        : {})
    };

    // Always update Redux auth user + localStorage + patient overview immediately
    dispatch(updateAuthUser(updatedAuthFields));
    if (isPatient) {
      dispatch(
        patchPatientOverview({
          fullName: trimmedName,
          profilePhoto,
          phone: phone.trim(),
          gender,
          bloodGroup,
          dateOfBirth: resolvedDob,
          ...(resolvedAge !== undefined ? { age: resolvedAge } : {}),
          ...(emergencyContactPayload ? { emergencyContact: emergencyContactPayload } : {})
        })
      );
    }

    // Persist clinical profile fields if signed in as a patient and backend is reachable
    if (isPatient) {
      try {
        await dispatch(
          updateGlobalPatientProfileThunk({
            fullName: trimmedName,
            profilePhoto,
            phone: phone.trim(),
            gender,
            bloodGroup,
            dateOfBirth: resolvedDob,
            ...(resolvedAge !== undefined ? { age: resolvedAge } : {}),
            ...(emergencyContactPayload ? { emergencyContact: emergencyContactPayload } : {})
          })
        ).unwrap();
      } catch {
        // Offline / demo session: local auth & overview state already persisted cleanly
      }
    }

    setSaving(false);
    dispatch(triggerToast('Profile details updated successfully.', 'success'));
    addNotification({
      title: 'Profile Updated',
      message: `Account details and profile photo saved for ${trimmedName}.`,
      type: 'success',
      channel: 'Account'
    });
    onClose();
  };

  const avatarInitial = (fullName || user?.email || 'U').trim()[0]?.toUpperCase() || 'U';

  return createPortal(
    <div
      className="fixed inset-0 z-[11000] flex items-center justify-center bg-black/45 dark:bg-slate-950/75 backdrop-blur-xl p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit User Profile"
    >
      <div
        className="w-full max-w-md rounded-[28px] bg-white/95 dark:bg-[#0c101d]/95 backdrop-blur-2xl text-[#172033] dark:text-white shadow-2xl border border-[#E2E8F0] dark:border-white/15 overflow-hidden max-h-[90vh] flex flex-col my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-4 sm:px-6 py-4 shrink-0 bg-slate-50/70 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 shrink-0">
              <Pencil className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0 text-left">
              <h3 className="font-bold font-heading tracking-tight text-[#172033] dark:text-white text-base leading-tight truncate">
                Edit Profile
              </h3>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                {user?.email || 'Account Profile Details'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0 ml-2"
            aria-label="Close edit profile"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 overflow-y-auto hide-scrollbar space-y-3.5 text-left"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Profile Photo Picker + Live Camera Capture */}
          {isCameraOpen ? (
            <div className="p-3 rounded-2xl border border-emerald-300/70 dark:border-emerald-500/30 bg-slate-900/95 space-y-3">
              <div className="relative overflow-hidden rounded-2xl aspect-square max-h-56 w-full bg-black mx-auto flex items-center justify-center">
                {cameraError ? (
                  <div className="p-4 text-center space-y-3">
                    <Camera className="w-8 h-8 text-rose-400 mx-auto opacity-85" />
                    <p className="text-xs text-slate-200 leading-relaxed">{cameraError}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenCamera(facingMode)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Retry Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Native Camera
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                    />
                    {isCameraLoading ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs font-bold text-white">
                        Starting live camera...
                      </div>
                    ) : (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-rose-600/90 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        LIVE
                      </span>
                    )}
                  </>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  disabled={Boolean(cameraError)}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-bold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    disabled={isCameraLoading || Boolean(cameraError)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1.5 shadow-md"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Capture</span>
                  </button>
                </div>
              </div>
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </div>
          ) : (
            <div className="flex items-center gap-4 p-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-black text-xl flex items-center justify-center border-2 border-emerald-400/50 shadow-md cursor-pointer group"
                  title="Upload profile photo"
                >
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Profile preview" className="w-full h-full object-cover" />
                  ) : (
                    <span>{avatarInitial}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCamera()}
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center ring-2 ring-white dark:ring-[#0c101d] shadow-xs cursor-pointer transition"
                  aria-label="Open camera"
                  title="Take photo with camera"
                >
                  <Camera className="w-3 h-3" />
                </button>
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-bold text-slate-800 dark:text-white">Profile Photo</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition cursor-pointer shadow-xs inline-flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{profilePhoto ? 'Change' : 'Upload'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenCamera()}
                    className="px-2.5 py-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/12 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1"
                  >
                    <Camera className="w-3 h-3" />
                    <span>Camera</span>
                  </button>
                  {profilePhoto && (
                    <button
                      type="button"
                      onClick={() => setProfilePhoto('')}
                      className="px-2.5 py-1.5 rounded-xl border border-rose-300/80 dark:border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {/* Full Name */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              <User className="w-3.5 h-3.5 text-emerald-500" />
              <span>Full Name</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter full name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
            />
          </div>

          {/* Account Email (Read-only) */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>Verified Email</span>
            </label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs font-medium text-slate-500 dark:text-slate-400 cursor-not-allowed"
            />
          </div>

          {/* Phone & Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-500" />
                <span>Phone Number</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5 block">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition cursor-pointer"
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Patient Clinical Profile Fields */}
          {isPatient && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                    <span>Blood Group</span>
                  </label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition cursor-pointer"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Age (Years)</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="130"
                      value={age}
                      onChange={(e) => handleAgeChange(e.target.value)}
                      placeholder="e.g. 36"
                      className="w-full pl-3.5 pr-12 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                      Yrs
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Date of Birth</span>
                  </label>
                  <span className="text-[10px] font-medium text-slate-400">Synced with Age</span>
                </div>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => handleDobChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
                />
              </div>

              <div className="p-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Emergency Contact</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="Contact Name"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  <input
                    type="tel"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="Emergency Phone"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>
            </>
          )}

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
