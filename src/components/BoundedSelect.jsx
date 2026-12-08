import React, { useState, useRef, useEffect, memo } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const ACCENT_RING = {
  blue: 'border-blue-500/70 ring-2 ring-blue-500/20',
  emerald: 'border-emerald-500/70 ring-2 ring-emerald-500/20',
  teal: 'border-teal-500/70 ring-2 ring-teal-500/20',
  rose: 'border-rose-500/70 ring-2 ring-rose-500/20',
  sky: 'border-sky-500/70 ring-2 ring-sky-500/20'
};

const ACCENT_ITEM = {
  blue: 'bg-blue-500/15 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/25 font-bold',
  emerald: 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 font-bold',
  teal: 'bg-teal-500/15 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/25 font-bold',
  rose: 'bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/25 font-bold',
  sky: 'bg-sky-500/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/25 font-bold'
};

/**
 * Premium frosted-glass select dropdown whose options menu stays strictly bounded
 * within its parent container (`left-0 right-0 max-w-full`) on mobile and desktop.
 */
function BoundedSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select option',
  triggerClassName = '',
  menuClassName = '',
  accent = 'blue',
  leadingIcon = null,
  disabled = false,
  ariaLabel
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const activeRing = ACCENT_RING[accent] || ACCENT_RING.blue;
  const activeItem = ACCENT_ITEM[accent] || ACCENT_ITEM.blue;

  return (
    <div ref={rootRef} className={`relative w-full ${open ? 'z-40' : ''}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-white/80 dark:bg-slate-900/75 backdrop-blur-xl border border-slate-200/90 dark:border-white/12 hover:border-slate-300 dark:hover:border-white/25 rounded-xl text-xs font-bold text-slate-900 dark:text-white text-left shadow-xs transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
          open ? activeRing : ''
        } ${triggerClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {leadingIcon && <span className="shrink-0 text-slate-400">{leadingIcon}</span>}
          {selected?.dot && (
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ${selected.dot}`} />
          )}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-slate-700 dark:text-white' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 top-full mt-1.5 z-50 w-full max-w-full max-h-60 overflow-y-auto overscroll-contain hide-scrollbar rounded-2xl bg-white/88 dark:bg-[#0b1222]/85 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 dark:border-white/15 ring-1 ring-black/5 dark:ring-white/5 shadow-[0_22px_50px_-12px_rgba(15,23,42,0.45)] p-1.5 space-y-0.5 animate-in fade-in zoom-in-95 duration-150 ${menuClassName}`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2.5 text-center text-xs text-slate-400">No options available</div>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onClick={() => {
                    if (opt.disabled) return;
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs text-left border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isSelected
                      ? activeItem
                      : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 flex-1">
                    {opt.dot && (
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ${opt.dot}`} />
                    )}
                    <span className="break-words leading-snug">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default memo(BoundedSelect);
