import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ChevronRight,
  HelpCircle,
  MapPin,
  Star,
  Stethoscope,
  X
} from 'lucide-react';
import { acquireManualScrollLock } from '../utils/scrollLock';
import CrystalMedicalIcon from './CrystalMedicalIcons';
import GuideSceneIllustration from './GuideIllustrations';

const NEUTRAL_GLASS_SURFACE =
  'from-white via-slate-50/95 to-slate-100/90 dark:from-white/[0.06] dark:via-white/[0.035] dark:to-white/[0.02] border-slate-200/90 dark:border-white/12';

export const MobileSectionTopBar = ({ title, cityLabel, onBack, onLocationClick }) => (
  <div className="lg:hidden sticky top-14 z-30 -mx-4 px-4 py-2.5 bg-white/90 dark:bg-[#090e1c]/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3 transition-colors">
    <div className="flex items-center gap-2.5 min-w-0">
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back to Home"
        className="w-8 h-8 rounded-full bg-slate-100/90 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-white transition cursor-pointer shrink-0"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <h1 className="text-base font-extrabold font-heading tracking-tight text-slate-900 dark:text-white truncate">
        {title}
      </h1>
    </div>

    <button
      type="button"
      onClick={onLocationClick}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 max-w-[46%] cursor-pointer shrink-0"
    >
      <MapPin className="w-3 h-3 shrink-0" />
      <span className="truncate">{cityLabel || 'Metro City'}</span>
    </button>
  </div>
);

export const QuickGuideStrip = ({ text, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] backdrop-blur-xl border border-slate-200/80 dark:border-white/10 shadow-sm hover:border-emerald-500/40 transition text-left cursor-pointer"
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <span className="w-6 h-6 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <HelpCircle className="w-3.5 h-3.5" />
      </span>
      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
        {text}
      </span>
    </div>
    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
  </button>
);

export const CircularDiscoveryGrid = ({
  title,
  subtitle,
  items,
  selectedId,
  onSelect,
  footerButtonLabel,
  onFooterClick
}) => (
  <div className="space-y-3.5 text-left">
    <div>
      <h2 className="text-base sm:text-lg font-extrabold font-heading tracking-tight text-slate-900 dark:text-white">
        {title}
      </h2>
      {subtitle && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
      )}
    </div>

    <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-x-2.5 gap-y-4">
      {items.map((item) => {
        const isActive = selectedId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="flex flex-col items-center text-center gap-1.5 group cursor-pointer focus:outline-none"
          >
            <div
              style={{
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 6px 14px -6px rgba(0, 0, 0, 0.28)'
              }}
              className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br backdrop-blur-xl border flex items-center justify-center transition-all duration-200 group-hover:scale-105 group-active:scale-95 ${NEUTRAL_GLASS_SURFACE} ${
                isActive
                  ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-[#070b14] shadow-md shadow-emerald-500/20'
                  : 'group-hover:border-slate-300 dark:group-hover:border-white/25'
              }`}
            >
              {item.symbol ? (
                <span
                  aria-hidden="true"
                  className="text-2xl sm:text-3xl leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)] select-none"
                >
                  {item.symbol}
                </span>
              ) : (
                <CrystalMedicalIcon name={item.icon} className="w-8 h-8 sm:w-9 sm:h-9" />
              )}
            </div>
            <span
              className={`text-[11px] leading-tight line-clamp-2 transition ${
                isActive
                  ? 'font-extrabold text-emerald-600 dark:text-emerald-400'
                  : 'font-semibold text-slate-700 dark:text-slate-200'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>

    {footerButtonLabel && onFooterClick && (
      <button
        type="button"
        onClick={onFooterClick}
        className="w-full py-2.5 px-4 rounded-xl border border-slate-300/90 dark:border-white/15 bg-white/75 dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-xs font-bold text-slate-800 dark:text-slate-100 transition cursor-pointer shadow-xs"
      >
        {footerButtonLabel}
      </button>
    )}
  </div>
);

export const VisualCategoryCardsGrid = ({ title, categories, selectedId, onSelect }) => (
  <div className="space-y-3.5 text-left">
    <h2 className="text-base sm:text-lg font-extrabold font-heading tracking-tight text-slate-900 dark:text-white">
      {title}
    </h2>

    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
      {categories.map((cat) => {
        const isActive = selectedId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat)}
            className={`group text-left flex flex-col rounded-2xl overflow-hidden bg-white/85 dark:bg-white/[0.035] backdrop-blur-xl border transition-all duration-200 hover:shadow-lg cursor-pointer p-2.5 ${
              isActive
                ? 'border-emerald-500 ring-2 ring-emerald-500/25 shadow-md'
                : 'border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
            }`}
          >
            <div
              style={{
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14)'
              }}
              className={`h-24 sm:h-28 w-full rounded-xl bg-gradient-to-br border flex items-center justify-center relative overflow-hidden ${NEUTRAL_GLASS_SURFACE}`}
            >
              {cat.image ? (
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
              ) : (
                <>
                  <div className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full bg-white/30 dark:bg-white/5 blur-sm" />
                  {cat.symbol ? (
                    <span
                      aria-hidden="true"
                      className="text-4xl sm:text-5xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.25)] group-hover:scale-110 transition duration-300 select-none"
                    >
                      {cat.symbol}
                    </span>
                  ) : (
                    <CrystalMedicalIcon name={cat.icon} className="w-12 h-12 sm:w-14 sm:h-14 group-hover:scale-110 transition duration-300" />
                  )}
                </>
              )}
            </div>
            <div className="pt-2.5 px-0.5 space-y-1">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                {cat.title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                {cat.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

export const AllCatalogSheetModal = ({ isOpen, onClose, title, items, selectedId, onSelect }) => {
  if (!isOpen || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[10500] flex items-end sm:items-center justify-center bg-black/55 dark:bg-slate-950/80 backdrop-blur-xl sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white/95 dark:bg-[#0c1120]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/10 shrink-0">
          <h3 className="text-base font-extrabold font-heading text-slate-900 dark:text-white">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto hide-scrollbar">
          <div className="grid grid-cols-4 gap-x-2.5 gap-y-5">
            {items.map((item) => {
              const isActive = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="flex flex-col items-center text-center gap-1.5 group cursor-pointer"
                >
                  <div
                    style={{
                      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14)'
                    }}
                    className={`relative w-14 h-14 rounded-full bg-gradient-to-br border flex items-center justify-center shadow-sm transition group-hover:scale-105 ${NEUTRAL_GLASS_SURFACE} ${
                      isActive ? 'ring-2 ring-emerald-500' : ''
                    }`}
                  >
                    {item.symbol ? (
                      <span aria-hidden="true" className="text-2xl leading-none select-none">
                        {item.symbol}
                      </span>
                    ) : (
                      <CrystalMedicalIcon name={item.icon} className="w-8 h-8" />
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 leading-tight line-clamp-2">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const QuickGuideModal = ({ isOpen, onClose, title, steps = [], mode = 'doctors' }) => {
  const [activeStep, setActiveStep] = useState(0);
  const trackRef = useRef(null);

  const goToStep = (nextIdx) => {
    const bounded = Math.max(0, Math.min(steps.length - 1, nextIdx));
    setActiveStep(bounded);
    const el = trackRef.current;
    if (el) {
      el.scrollTo({
        left: bounded * el.clientWidth,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      setActiveStep(0);
      requestAnimationFrame(() => {
        if (trackRef.current) {
          trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
        }
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && activeStep < steps.length - 1) {
        goToStep(activeStep + 1);
      } else if (e.key === 'ArrowLeft' && activeStep > 0) {
        goToStep(activeStep - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, onClose, activeStep, steps.length]);

  if (!isOpen || typeof document === 'undefined' || steps.length === 0) return null;

  const safeStepIdx = Math.min(activeStep, steps.length - 1);
  const isLastStep = safeStepIdx >= steps.length - 1;

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const bounded = Math.max(0, Math.min(steps.length - 1, idx));
    if (bounded !== activeStep) {
      setActiveStep(bounded);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10500] flex items-center justify-center bg-black/55 dark:bg-slate-950/85 backdrop-blur-xl sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-auto sm:min-h-[600px] sm:max-w-md sm:rounded-3xl bg-white/98 dark:bg-[#090f1e]/98 backdrop-blur-2xl border-0 sm:border border-slate-200/90 dark:border-white/15 shadow-2xl pt-5 pb-7 sm:py-7 flex flex-col justify-between text-center select-none relative overflow-hidden"
      >
        {/* Subtle Top Ambient Accent Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full blur-3xl opacity-15 dark:opacity-20"
          style={{ background: 'var(--accent-500, #0ea5e9)' }}
        />

        {/* Top Skip Pill */}
        <div className="flex items-center justify-end px-6 relative z-10 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-sky-500/10 dark:bg-white/[0.08] hover:bg-sky-500/20 dark:hover:bg-white/[0.15] border border-sky-500/20 dark:border-white/10 text-xs font-bold transition cursor-pointer"
            style={{ color: 'var(--accent-500, #0284c7)' }}
          >
            Skip
          </button>
        </div>

        {/* True Left-to-Right Scrollable 4-Page Onboarding Track */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', touchAction: 'pan-x' }}
          className="flex-1 min-h-0 flex flex-row overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth hide-scrollbar relative z-10"
        >
          {steps.map((stepItem, idx) => (
            <div
              key={idx}
              className="w-full min-w-full shrink-0 snap-center snap-always flex flex-col items-center justify-between px-6 py-2"
            >
              {/* Slide Vector Illustration */}
              <div className="flex-1 flex items-center justify-center w-full py-2">
                <GuideSceneIllustration step={idx + 1} mode={mode} />
              </div>

              {/* Slide Step Copy */}
              <div className="space-y-2.5 pb-2 max-w-sm mx-auto">
                <p
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: 'var(--accent-500, #0284c7)' }}
                >
                  STEP {idx + 1}
                </p>
                <h3 className="text-lg sm:text-xl font-extrabold font-heading leading-snug text-slate-900 dark:text-white px-1">
                  {stepItem.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5 px-2">
                  {stepItem.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Fixed Pagination Dots + Primary Button */}
        <div className="px-6 pt-3 space-y-4 relative z-10 shrink-0">
          <div className="flex items-center justify-center gap-2">
            {steps.map((_, idx) => {
              const active = idx === safeStepIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToStep(idx)}
                  aria-label={`Go to step ${idx + 1}`}
                  style={active ? { backgroundColor: 'var(--accent-500, #0284c7)' } : undefined}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    active ? 'w-5' : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              if (isLastStep) onClose();
              else goToStep(safeStepIdx + 1);
            }}
            style={{
              background:
                'linear-gradient(135deg, var(--accent-500, #0ea5e9) 0%, var(--accent-600, #0284c7) 100%)',
              boxShadow: '0 10px 24px -6px var(--accent-glow, rgba(14, 165, 233, 0.45))'
            }}
            className="w-full py-3.5 rounded-2xl text-white text-sm font-extrabold tracking-wide transition active:scale-[0.99] cursor-pointer"
          >
            {isLastStep ? 'Get Started' : 'Next'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const CategorySubOptionsModal = ({
  category,
  onClose,
  doctors = [],
  matchesSpecialty,
  getDoctorPhoto,
  onApplySelection,
  onBookDoctor
}) => {
  const [selectedSubId, setSelectedSubId] = useState('');

  useEffect(() => {
    setSelectedSubId('');
  }, [category?.id]);

  useEffect(() => {
    if (!category) return undefined;
    const releaseLock = acquireManualScrollLock();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseLock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [category, onClose]);

  if (!category || typeof document === 'undefined') return null;

  const subCategories = category.subCategories || [];
  const activeSub = subCategories.find((s) => s.id === selectedSubId) || null;
  const activeSpec = activeSub?.specialty || category.specialty || 'All';

  const categorySpecialties = Array.from(
    new Set([category.specialty, ...subCategories.map((s) => s.specialty)].filter(Boolean))
  );

  const matchingDoctors = (doctors || []).filter((doc) => {
    if (!doc) return false;
    const docSpec = doc.specialty || doc.specialization || '';
    if (activeSub) {
      return matchesSpecialty ? matchesSpecialty(docSpec, activeSpec) : docSpec === activeSpec;
    }
    return categorySpecialties.some((spec) =>
      matchesSpecialty ? matchesSpecialty(docSpec, spec) : docSpec === spec
    );
  });

  return createPortal(
    <div
      className="fixed inset-0 z-[10500] flex items-end sm:items-center justify-center bg-black/55 dark:bg-slate-950/80 backdrop-blur-xl sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={category.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white/96 dark:bg-[#0b101d]/96 backdrop-blur-2xl border border-slate-200/90 dark:border-white/15 shadow-2xl overflow-hidden max-h-[86dvh] flex flex-col text-left"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${NEUTRAL_GLASS_SURFACE}`}
            >
              {category.symbol ? (
                <span aria-hidden="true" className="text-2xl leading-none select-none">
                  {category.symbol}
                </span>
              ) : (
                <CrystalMedicalIcon name={category.icon} className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold font-heading text-slate-900 dark:text-white truncate">
                {category.title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mt-0.5">
                {category.description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close category options"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto hide-scrollbar space-y-5 flex-1 min-h-0">
          {/* Sub-Categories Picker */}
          {subCategories.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Choose Concern / Sub-Category
                </span>
                {activeSub && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubId('')}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Show All
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {subCategories.map((sub) => {
                  const chosen = selectedSubId === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubId(chosen ? '' : sub.id)}
                      className={`p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition cursor-pointer ${
                        chosen
                          ? 'bg-emerald-500/12 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 shadow-xs'
                          : 'bg-slate-50/90 dark:bg-white/[0.04] border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-white/25'
                      }`}
                    >
                      <span className="text-lg leading-none shrink-0" aria-hidden="true">
                        {sub.symbol}
                      </span>
                      <span className="text-xs font-bold leading-snug line-clamp-2">
                        {sub.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Matching Doctors Preview */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {activeSub ? `${activeSub.label} Specialists` : 'Available Specialists'} ({matchingDoctors.length})
              </span>
            </div>

            {matchingDoctors.length > 0 ? (
              <div className="space-y-2">
                {matchingDoctors.map((doc) => (
                  <div
                    key={doc._id || doc.id}
                    className="p-2.5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <img
                        src={getDoctorPhoto ? getDoctorPhoto(doc) : '/doctor_male_default.jpg'}
                        alt={doc.name}
                        onError={(e) => {
                          e.currentTarget.src =
                            doc?.gender === 'Female'
                              ? '/doctor_female_default.jpg'
                              : '/doctor_male_default.jpg';
                        }}
                        className="w-11 h-11 rounded-xl object-cover object-top border border-slate-200 dark:border-white/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {doc.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="truncate font-semibold text-emerald-600 dark:text-emerald-400">
                            {doc.specialty || doc.specialization}
                          </span>
                          {doc.rating && (
                            <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold shrink-0">
                              <Star className="w-3 h-3 fill-current" />
                              {doc.rating}
                            </span>
                          )}
                          <span className="font-bold text-slate-700 dark:text-slate-200 shrink-0">
                            ₹{doc.fees}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onBookDoctor) onBookDoctor(doc._id || doc.id);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition cursor-pointer shrink-0"
                    >
                      Book
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-dashed border-slate-200 dark:border-white/10 text-center space-y-1">
                <Stethoscope className="w-5 h-5 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  No doctors in this specialty for the selected branch
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-white/10 bg-slate-50/75 dark:bg-white/[0.02] shrink-0">
          <button
            type="button"
            onClick={() => {
              if (onApplySelection) {
                onApplySelection(
                  activeSub || {
                    id: category.id,
                    label: category.title,
                    specialty: category.specialty
                  }
                );
              }
              onClose();
            }}
            style={{
              background:
                'linear-gradient(135deg, var(--accent-500, #0ea5e9) 0%, var(--accent-600, #0284c7) 100%)',
              boxShadow: '0 8px 20px -6px var(--accent-glow, rgba(14, 165, 233, 0.45))'
            }}
            className="w-full py-2.5 rounded-xl text-white text-xs font-extrabold tracking-wide transition active:scale-[0.99] cursor-pointer"
          >
            View {activeSub ? activeSub.label : category.title} Doctors ({matchingDoctors.length})
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
