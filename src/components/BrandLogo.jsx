import React, { useId } from 'react';

/** Crystal faceted glassmorphic brand mark + MediCare+ wordmark. */
export default function BrandLogo({
  size = 'md',
  showWordmark = true,
  subtitle = ''
}) {
  const uid = useId().replace(/:/g, '');
  const boxSize =
    size === 'lg'
      ? 'h-10 w-10 rounded-2xl'
      : size === 'sm'
        ? 'h-7 w-7 rounded-xl'
        : 'h-8 w-8 sm:h-9 sm:w-9 rounded-xl';
  const wordSize =
    size === 'lg'
      ? 'text-xl'
      : size === 'sm'
        ? 'text-sm'
        : 'text-xs xs:text-sm sm:text-base xl:text-lg';

  return (
    <div className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0 select-none">
      {/* Faceted Crystal Glass Shield Emblem */}
      <div
        className={`relative flex items-center justify-center overflow-hidden ${boxSize} border border-white/40 dark:border-white/25 shadow-lg group-hover:scale-105 transition duration-200 shrink-0`}
        style={{
          background:
            'linear-gradient(135deg, var(--accent-400, #34d399) 0%, var(--accent-500, #10b981) 50%, var(--accent-700, #047857) 100%)',
          boxShadow:
            '0 6px 18px -4px var(--accent-glow, rgba(16, 185, 129, 0.45)), inset 0 1.5px 1px rgba(255, 255, 255, 0.55)'
        }}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id={`prism-${uid}`} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="48%" stopColor="#ffffff" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`cross-${uid}`} x1="18" y1="7" x2="18" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e2f8f3" />
            </linearGradient>
          </defs>

          {/* Upper Crystal Specular Facet */}
          <path d="M0 0 H36 V14 C26 19 10 15 0 22 Z" fill={`url(#prism-${uid})`} />
          <path d="M5 4 H31" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />

          {/* Clean Rounded Medical Cross */}
          <rect x="15.2" y="8" width="5.6" height="20" rx="2.4" fill={`url(#cross-${uid})`} />
          <rect x="8" y="15.2" width="20" height="5.6" rx="2.4" fill={`url(#cross-${uid})`} />

          {/* Crisp ECG Crystal Pulse Accent */}
          <path
            d="M9.5 18 H13.5 L15.3 14.3 L17.9 21.8 L20.1 16.4 L21.7 18 H26.5"
            stroke="var(--accent-600, #059669)"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {showWordmark && (
        <div className="min-w-0">
          <span
            className={`${wordSize} font-black font-heading tracking-tight text-slate-900 dark:text-white whitespace-nowrap leading-tight block`}
          >
            MediCare
            <span
              className="font-black"
              style={{ color: 'var(--accent-400, #10b981)' }}
            >
              +
            </span>
          </span>
          {subtitle && (
            <span
              className="apple-eyebrow text-[10px] font-bold block"
              style={{ color: 'var(--accent-400, #10b981)' }}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
