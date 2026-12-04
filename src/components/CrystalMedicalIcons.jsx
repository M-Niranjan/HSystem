import React from 'react';

/** Clean, crisp, multi-tone crystal medical SVG icons for mobile discovery circles & category cards. */
export default function CrystalMedicalIcon({ name, className = 'w-8 h-8' }) {
  switch (name) {
    case 'stethoscope':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M15 10V20C15 24.97 19.03 29 24 29C28.97 29 33 24.97 33 20V10"
            stroke="#38BDF8"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path d="M12 10H18M30 10H36" stroke="#93C5FD" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M24 29V33C24 36.87 27.13 40 31 40H33C35.76 40 38 37.76 38 35V28" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          <circle cx="38" cy="25" r="4.5" fill="#2563EB" stroke="#BAE6FD" strokeWidth="2" />
          <circle cx="38" cy="25" r="1.6" fill="#FFFFFF" />
        </svg>
      );

    case 'sparkles':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 7L27.8 18.2L39 22L27.8 25.8L24 37L20.2 25.8L9 22L20.2 18.2L24 7Z"
            fill="#FB7185"
            fillOpacity="0.28"
            stroke="#FB7185"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M24 11.5L26.5 19.5L34.5 22L26.5 24.5L24 32.5L21.5 24.5L13.5 22L21.5 19.5L24 11.5Z"
            fill="#FDA4AF"
          />
          <circle cx="37" cy="12" r="2.8" fill="#FDE047" />
          <circle cx="12" cy="34" r="2.2" fill="#F472B6" />
        </svg>
      );

    case 'heart':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 40C24 40 9 30.8 9 19.5C9 14.3 13.1 10 18.2 10C21.1 10 23.6 11.4 24 13.4C24.4 11.4 26.9 10 29.8 10C34.9 10 39 14.3 39 19.5C39 30.8 24 40 24 40Z"
            fill="#F43F5E"
            fillOpacity="0.25"
            stroke="#FB7185"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M15 19.5C15 16.5 17.5 14 20.5 14C22.4 14 23.6 15.2 24 16.3C24.4 15.2 25.6 14 27.5 14C30.5 14 33 16.5 33 19.5C33 26 24 32.5 24 32.5C24 32.5 15 26 15 19.5Z"
            fill="#F43F5E"
          />
          <path d="M18.5 18C19.5 16.8 21 16.5 22 17" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'activity':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 39C24 39 9.5 30.2 9.5 19.5C9.5 14.5 13.4 10.5 18.3 10.5C21.1 10.5 23.4 11.8 24 13.7C24.6 11.8 26.9 10.5 29.7 10.5C34.6 10.5 38.5 14.5 38.5 19.5C38.5 30.2 24 39 24 39Z"
            fill="#E11D48"
            fillOpacity="0.22"
            stroke="#FB7185"
            strokeWidth="2.4"
          />
          <path
            d="M12.5 24H17.5L20.5 17L24.5 30L28 21L30.5 24H35.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'baby':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="25" r="13" fill="#FBBF24" fillOpacity="0.24" stroke="#FBBF24" strokeWidth="2.5" />
          <path d="M24 12C21.5 12 20 13.8 20.8 15.5C21.6 17.2 24.5 17 25.5 15" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="19" cy="24" r="1.8" fill="#FDE68A" />
          <circle cx="29" cy="24" r="1.8" fill="#FDE68A" />
          <path d="M20 29.5C21.3 31.2 26.7 31.2 28 29.5" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="10.5" cy="25" r="2.3" fill="#FBBF24" fillOpacity="0.5" />
          <circle cx="37.5" cy="25" r="2.3" fill="#FBBF24" fillOpacity="0.5" />
        </svg>
      );

    case 'brain':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M23.5 12C18 12 14 15.8 14 20.5C12.2 21.6 11.5 24 12.2 26.3C11.4 28.5 12.3 31.4 14.6 32.8C15.8 35.2 18.6 36.5 21.5 36H23.5V12Z"
            fill="#A855F7"
            fillOpacity="0.3"
            stroke="#C084FC"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M24.5 12C30 12 34 15.8 34 20.5C35.8 21.6 36.5 24 35.8 26.3C36.6 28.5 35.7 31.4 33.4 32.8C32.2 35.2 29.4 36.5 26.5 36H24.5V12Z"
            fill="#38BDF8"
            fillOpacity="0.28"
            stroke="#7DD3FC"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M18 20C20 20 21 22 19.5 24M30 20C28 20 27 22 28.5 24" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'bone':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M17.5 12.5C15 10 11.2 11.2 10.7 14.3C10.3 16.5 12 18.4 14 18.8C13.6 20.8 15.2 22.8 17.3 22.7L25.3 30.7C25.2 32.8 27.2 34.4 29.2 34C29.6 36 31.5 37.7 33.7 37.3C36.8 36.8 38 33 35.5 30.5C34.2 29.2 32.3 28.8 30.8 29.3L22.7 21.2C23.2 19.7 22.8 17.8 21.5 16.5C20.2 15.2 18.6 13.6 17.5 12.5Z"
            fill="#E0E7FF"
            stroke="#818CF8"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="3" fill="#6366F1" fillOpacity="0.35" />
        </svg>
      );

    case 'shield':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 8L37 13.2V23.5C37 31.5 31.2 37.9 24 40C16.8 37.9 11 31.5 11 23.5V13.2L24 8Z"
            fill="#10B981"
            fillOpacity="0.25"
            stroke="#34D399"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="22" y="16" width="4" height="14" rx="1.6" fill="#6EE7B7" />
          <rect x="17" y="21" width="14" height="4" rx="1.6" fill="#6EE7B7" />
        </svg>
      );

    case 'thermometer':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="20" y="9" width="8" height="22" rx="4" fill="#FDE68A" fillOpacity="0.25" stroke="#FBBF24" strokeWidth="2.4" />
          <circle cx="24" cy="34" r="6.5" fill="#F97316" fillOpacity="0.35" stroke="#FB923C" strokeWidth="2.4" />
          <rect x="22.5" y="17" width="3" height="14" rx="1.5" fill="#F97316" />
          <circle cx="24" cy="34" r="3.4" fill="#EF4444" />
          <path d="M31 14H35M31 19H34" stroke="#FCD34D" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'wind':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M22 14V22M26 14V22M24 10V22"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M22 20C16 20 12 24.5 12 31C12 34.5 14.5 37 17.5 37C20 37 22 35.5 22 33V20Z"
            fill="#38BDF8"
            fillOpacity="0.26"
            stroke="#60A5FA"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M26 20C32 20 36 24.5 36 31C36 34.5 33.5 37 30.5 37C28 37 26 35.5 26 33V20Z"
            fill="#38BDF8"
            fillOpacity="0.26"
            stroke="#60A5FA"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'eye':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M8 24C12 16.5 17.8 13.5 24 13.5C30.2 13.5 36 16.5 40 24C36 31.5 30.2 34.5 24 34.5C17.8 34.5 12 31.5 8 24Z"
            fill="#22D3EE"
            fillOpacity="0.2"
            stroke="#38BDF8"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="6" fill="#0EA5E9" stroke="#BAE6FD" strokeWidth="2" />
          <circle cx="24" cy="24" r="2.5" fill="#0F172A" />
          <circle cx="26" cy="22" r="1.2" fill="#FFFFFF" />
        </svg>
      );

    case 'smile':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="14" fill="#A78BFA" fillOpacity="0.24" stroke="#C084FC" strokeWidth="2.4" />
          <circle cx="19" cy="21" r="1.9" fill="#E9D5FF" />
          <circle cx="29" cy="21" r="1.9" fill="#E9D5FF" />
          <path d="M18.5 27.5C20 30.5 28 30.5 29.5 27.5" stroke="#F472B6" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'droplets':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 9C24 9 13.5 21 13.5 28.5C13.5 34.3 18.2 39 24 39C29.8 39 34.5 34.3 34.5 28.5C34.5 21 24 9 24 9Z"
            fill="#F43F5E"
            fillOpacity="0.32"
            stroke="#FB7185"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M19 29.5C19 32.3 21.2 34.5 24 34.5"
            stroke="#FFE4E6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'dna':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M16 10C16 18 32 18 32 24C32 30 16 30 16 38" stroke="#22D3EE" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 10C32 18 16 18 16 24C16 30 32 30 32 38" stroke="#A78BFA" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M18 13H30M18 35H30M20 24H28" stroke="#E0F2FE" strokeOpacity="0.8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'flask':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M18 10H30M20 10V18.5L12.5 33.5C11.4 35.6 12.9 38 15.2 38H32.8C35.1 38 36.6 35.6 35.5 33.5L28 18.5V10" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.8 29.5H32.2L34.4 33.8C34.9 34.8 34.2 36 33 36H15C13.8 36 13.1 34.8 13.6 33.8L15.8 29.5Z" fill="#10B981" fillOpacity="0.45" />
          <circle cx="22" cy="32.5" r="1.5" fill="#A7F3D0" />
          <circle cx="27" cy="31" r="1.2" fill="#A7F3D0" />
        </svg>
      );

    case 'scan':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="13.5" fill="#F59E0B" fillOpacity="0.18" stroke="#FBBF24" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="7" fill="#0F172A" fillOpacity="0.35" stroke="#FDE68A" strokeWidth="2" />
          <path d="M12 24H36" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'microscope':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="20" y="10" width="7" height="16" rx="2.5" transform="rotate(-15 20 10)" fill="#60A5FA" fillOpacity="0.35" stroke="#93C5FD" strokeWidth="2.2" />
          <path d="M29 19C33.5 21 35 28 31 34H17M14 37H34" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M18 30H26" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'pill':
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <g transform="rotate(-40 24 24)">
            <rect x="12" y="17" width="24" height="14" rx="7" fill="#F59E0B" fillOpacity="0.28" stroke="#FBBF24" strokeWidth="2.4" />
            <path d="M24 17H29C32.87 17 36 20.13 36 24C36 27.87 32.87 31 29 31H24V17Z" fill="#FB7185" fillOpacity="0.45" />
          </g>
        </svg>
      );
  }
}
