import type { ThemeMode } from './types';

export interface ModePalette {
  base: string;      // 60% — latar utama halaman
  secondary: string; // 30% — kartu, sidebar, panel
  accent: string;    // 10% — tombol utama, indikator aktif, grafik
}

export interface ThemePalettes {
  light: ModePalette;
  dark: ModePalette;
}

const STORAGE_KEY = 'deye-plts-palette-603010';
const THEME_KEY = 'deye-scada-theme';

export const DEFAULT_PALETTES: ThemePalettes = {
  light: {
    base: '#f4f6f9',
    secondary: '#ffffff',
    accent: '#007aff',
  },
  dark: {
    base: '#0a0c10',
    secondary: '#131720',
    accent: '#2b8aff',
  },
};

export const QUICK_THEMES: Record<ThemeMode, Array<{ name: string; tag?: string; palette: ModePalette }>> = {
  light: [
    { name: 'Graphite', palette: DEFAULT_PALETTES.light },
    { name: 'Pure White', palette: { base: '#ffffff', secondary: '#f4f6fa', accent: '#007aff' } },
    { name: 'Kawan Emerald', palette: { base: '#f9fafb', secondary: '#ffffff', accent: '#00a76f' } },
    { name: 'Warm Paper', palette: { base: '#faf8f5', secondary: '#ffffff', accent: '#d97706' } },
    { name: 'Solar Ivory', tag: 'Baru', palette: { base: '#fdfcf7', secondary: '#ffffff', accent: '#ea580c' } },
    { name: 'Nordic Mist', tag: 'Baru', palette: { base: '#eef4f8', secondary: '#ffffff', accent: '#0284c7' } },
    { name: 'Rose Quartz', tag: 'Baru', palette: { base: '#fdf5f7', secondary: '#ffffff', accent: '#e11d48' } },
    { name: 'Slate Indigo', palette: { base: '#f1f5f9', secondary: '#ffffff', accent: '#4f46e5' } },
  ],
  dark: [
    { name: 'Obsidian', palette: DEFAULT_PALETTES.dark },
    { name: 'AMOLED', palette: { base: '#000000', secondary: '#111318', accent: '#3b82f6' } },
    { name: 'Midnight', palette: { base: '#070b16', secondary: '#10182b', accent: '#6366f1' } },
    { name: 'Forest', palette: { base: '#07110d', secondary: '#102019', accent: '#10b981' } },
    { name: 'Cyber Teal', tag: 'Baru', palette: { base: '#061014', secondary: '#0d1c22', accent: '#06b6d4' } },
    { name: 'Volcanic Amber', tag: 'Baru', palette: { base: '#120d0a', secondary: '#1d1612', accent: '#f59e0b' } },
    { name: 'Royal Amethyst', tag: 'Baru', palette: { base: '#0e0a16', secondary: '#181226', accent: '#a855f7' } },
    { name: 'Carbon Crimson', tag: 'Baru', palette: { base: '#110b0d', secondary: '#1c1215', accent: '#f43f5e' } },
  ],
};

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export const normalizeHex = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  const raw = value.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .split('')
      .map((c) => c + c)
      .join('')
      .toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toLowerCase()}`;
  return fallback;
};

export const hexToRgb = (hex: string) => {
  const v = normalizeHex(hex, '#000000').slice(1);
  return {
    r: parseInt(v.slice(0, 2), 16),
    g: parseInt(v.slice(2, 4), 16),
    b: parseInt(v.slice(4, 6), 16),
  };
};

const rgbToHex = (r: number, g: number, b: number) =>
  `#${[r, g, b]
    .map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0'))
    .join('')}`;

export const relativeLuminance = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};

export const hexToHsl = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;
  const max = Math.max(rf, gf, bf);
  const min = Math.min(rf, gf, bf);
  const delta = max - min;
  const l = (max + min) / 2;
  if (delta === 0) return { h: 0, s: 0, l: Math.round(l * 100) };
  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let h = 0;
  if (max === rf) h = ((gf - bf) / delta) % 6;
  else if (max === gf) h = (bf - rf) / delta + 2;
  else h = (rf - gf) / delta + 4;
  return {
    h: Math.round(((h * 60) + 360) % 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
};

export const hslToHex = (h: number, s: number, l: number) => {
  const hue = ((Number(h) % 360) + 360) % 360;
  const sat = clamp(Number(s), 0, 100) / 100;
  const light = clamp(Number(l), 0, 100) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
};

export const loadSavedTheme = (): ThemeMode => {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const saveTheme = (theme: ThemeMode) => {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
};

export const loadPalettes = (): ThemePalettes => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PALETTES;
    const parsed = JSON.parse(raw) as Partial<ThemePalettes>;
    return {
      light: {
        base: normalizeHex(parsed.light?.base, DEFAULT_PALETTES.light.base),
        secondary: normalizeHex(parsed.light?.secondary, DEFAULT_PALETTES.light.secondary),
        accent: normalizeHex(parsed.light?.accent, DEFAULT_PALETTES.light.accent),
      },
      dark: {
        base: normalizeHex(parsed.dark?.base, DEFAULT_PALETTES.dark.base),
        secondary: normalizeHex(parsed.dark?.secondary, DEFAULT_PALETTES.dark.secondary),
        accent: normalizeHex(parsed.dark?.accent, DEFAULT_PALETTES.dark.accent),
      },
    };
  } catch {
    return DEFAULT_PALETTES;
  }
};

export const savePalettes = (palettes: ThemePalettes) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(palettes));
  } catch {
    // ignore
  }
};

export const applyThemeAndPalette = (theme: ThemeMode, palettes: ThemePalettes) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = theme === 'dark';
  root.classList.toggle('dark', isDark);
  root.classList.toggle('light', !isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';

  const active = isDark ? palettes.dark : palettes.light;
  const secHsl = hexToHsl(active.secondary);
  const accHsl = hexToHsl(active.accent);
  const secLight = relativeLuminance(active.secondary) > 0.36;
  const accLight = relativeLuminance(active.accent) > 0.42;
  const accRgb = hexToRgb(active.accent);

  const subtleHex = hslToHex(secHsl.h, clamp(secHsl.s, 4, 24), secLight ? clamp(secHsl.l - 4, 8, 96) : clamp(secHsl.l + 4, 6, 90));
  const elevatedHex = hslToHex(secHsl.h, clamp(secHsl.s, 4, 26), secLight ? clamp(secHsl.l - 8, 8, 94) : clamp(secHsl.l + 8, 8, 90));
  const borderHex = hslToHex(secHsl.h, clamp(secHsl.s, 5, 22), secLight ? clamp(secHsl.l - 12, 10, 92) : clamp(secHsl.l + 10, 12, 88));
  const borderStrongHex = hslToHex(secHsl.h, clamp(secHsl.s, 5, 24), secLight ? clamp(secHsl.l - 20, 10, 86) : clamp(secHsl.l + 17, 15, 84));

  // Glassmorphism: surfaces become translucent, so the fixed page gradient
  // shows through. Solid tokens stay available for menus, selects and tooltips.
  const secRgb = hexToRgb(active.secondary);
  const canvasRgb = hexToRgb(active.base);
  const subtleRgb = hexToRgb(subtleHex);
  const surfaceAlpha = isDark ? 0.62 : 0.55;
  const glow2Rgb = hexToRgb(hslToHex(accHsl.h + 42, clamp(accHsl.s, 40, 80), isDark ? 55 : 60));
  const glow3Rgb = hexToRgb(hslToHex(accHsl.h - 48, clamp(accHsl.s, 35, 75), isDark ? 50 : 62));

  // Adaptive Hero Banner & Inverter Core Node (Light = soft accent-tinted surface, Dark = deep accent-tinted surface)
  const heroBgHex = isDark
    ? hslToHex(accHsl.h, clamp(accHsl.s, 28, 52), 12)
    : hslToHex(accHsl.h, clamp(accHsl.s, 45, 78), 95);
  const heroBorderHex = isDark
    ? `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.30)`
    : `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.24)`;
  const heroCardBg = isDark ? 'rgba(255, 255, 255, 0.05)' : active.secondary;
  const heroCardBorder = isDark ? 'rgba(255, 255, 255, 0.10)' : borderHex;

  const accentLightHex = hslToHex(accHsl.h, clamp(accHsl.s, 60, 95), isDark ? 68 : 42);
  const accentHoverHex = hslToHex(accHsl.h, accHsl.s, clamp(accHsl.l - 7, 15, 85));

  const vars: Record<string, string> = {
    '--bg-canvas': active.base,
    '--bg-surface': `rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, ${surfaceAlpha})`,
    '--bg-surface-solid': active.secondary,
    '--bg-chrome': `rgba(${canvasRgb.r}, ${canvasRgb.g}, ${canvasRgb.b}, ${isDark ? 0.70 : 0.62})`,
    '--bg-subtle': subtleHex,
    '--bg-subtle-glass': `rgba(${subtleRgb.r}, ${subtleRgb.g}, ${subtleRgb.b}, ${isDark ? 0.58 : 0.55})`,
    '--glass-border': isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.90)',
    '--glass-highlight': isDark ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08)' : 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
    '--glass-shadow': isDark
      ? '0 0 0 1px rgba(255, 255, 255, 0.08), 0 1px 2px rgba(0, 0, 0, 0.45), 0 8px 16px -6px rgba(0, 0, 0, 0.42), 0 24px 48px -16px rgba(0, 0, 0, 0.55)'
      : '0 0 0 1px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.06), 0 6px 12px -4px rgba(15, 23, 42, 0.08), 0 18px 36px -12px rgba(15, 23, 42, 0.14)',
    '--glass-shadow-hover': isDark
      ? '0 2px 4px rgba(0, 0, 0, 0.50), 0 12px 24px -8px rgba(0, 0, 0, 0.48), 0 34px 64px -20px rgba(0, 0, 0, 0.62)'
      : '0 2px 4px rgba(15, 23, 42, 0.07), 0 10px 20px -6px rgba(15, 23, 42, 0.10), 0 28px 52px -16px rgba(15, 23, 42, 0.18)',
    '--shadow-inset': isDark ? 'inset 0 1px 2px rgba(0, 0, 0, 0.35)' : 'inset 0 1px 2px rgba(15, 23, 42, 0.06)',
    '--shadow-control': isDark
      ? '0 1px 2px rgba(0, 0, 0, 0.40), 0 2px 6px -2px rgba(0, 0, 0, 0.45)'
      : '0 1px 2px rgba(15, 23, 42, 0.07), 0 2px 6px -2px rgba(15, 23, 42, 0.08)',
    '--glow-1': `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, ${isDark ? 0.28 : 0.34})`,
    '--glow-2': `rgba(${glow2Rgb.r}, ${glow2Rgb.g}, ${glow2Rgb.b}, ${isDark ? 0.20 : 0.26})`,
    '--glow-3': `rgba(${glow3Rgb.r}, ${glow3Rgb.g}, ${glow3Rgb.b}, ${isDark ? 0.18 : 0.22})`,
    '--bg-elevated': elevatedHex,
    '--bg-topology': subtleHex,
    '--bg-dot': borderHex,
    '--bg-hero': heroBgHex,
    '--bg-hero-border': heroBorderHex,
    '--bg-hero-card': heroCardBg,
    '--bg-hero-card-border': heroCardBorder,
    '--hero-title': isDark ? '#ffffff' : '#0f172a',
    '--hero-text': isDark ? '#cbd5e1' : '#334155',
    '--hero-muted': isDark ? '#94a3b8' : '#5f6b7c',
    '--hero-track': isDark ? 'rgba(255, 255, 255, 0.14)' : elevatedHex,
    '--text-primary': secLight ? '#0f172a' : '#f5f7fa',
    '--text-secondary': secLight ? '#334155' : '#cbd5e1',
    '--text-muted': secLight ? '#5f6b7c' : '#8b95a7',
    '--border-hairline': borderHex,
    '--border-strong': borderStrongHex,
    '--wire-idle': borderStrongHex,
    '--chart-grid': borderHex,
    '--chart-axis': secLight ? '#64748b' : '#8b95a7',
    '--c-primary': active.accent,
    '--c-primary-hover': accentHoverHex,
    '--c-primary-fg': accLight ? '#0f172a' : '#ffffff',
    '--c-primary-light': accentLightHex,
    '--c-primary-bg': `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, ${isDark ? 0.18 : 0.12})`,
    '--accent-blue': active.accent,
    '--accent-blue-bg': `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, ${isDark ? 0.18 : 0.12})`,
    '--accent-load': active.accent,
    '--accent-load-bg': `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, ${isDark ? 0.18 : 0.12})`,
    '--accent-load-border': `rgba(${accRgb.r}, ${accRgb.g}, ${accRgb.b}, 0.34)`,
  };

  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
};
