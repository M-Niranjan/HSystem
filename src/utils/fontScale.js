export const FONT_SIZE_STORAGE_KEY = 'medicare_font_size';

export const FONT_SIZE_PRESETS = [
  { id: 'small', label: 'Small', subtitle: 'Compact', px: 14, previewPx: 12 },
  { id: 'default', label: 'Default', subtitle: 'Standard', px: 16, previewPx: 14 },
  { id: 'medium', label: 'Medium', subtitle: 'Comfortable', px: 17, previewPx: 16 },
  { id: 'large', label: 'Large', subtitle: 'Easy Read', px: 18.5, previewPx: 18 }
];

export const getSavedFontSizePreset = () => {
  try {
    const saved = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
    if (FONT_SIZE_PRESETS.some((p) => p.id === saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'default';
};

export const applyFontSizePreset = (presetId = 'default') => {
  const preset = FONT_SIZE_PRESETS.find((p) => p.id === presetId) || FONT_SIZE_PRESETS[1];
  try {
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, preset.id);
  } catch {
    // Ignore storage errors
  }

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    let osScale = typeof window !== 'undefined' && Number.isFinite(window.__medicareOsTextScale)
      ? window.__medicareOsTextScale
      : 1;

    if (osScale <= 0.4 || osScale >= 3) osScale = 1;
    const adjusted = Math.max(9, Math.min(26, preset.px / osScale));
    root.style.fontSize = `${adjusted.toFixed(3)}px`;
    root.setAttribute('data-font-size', preset.id);
  }

  return preset;
};
