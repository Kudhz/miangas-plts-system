import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Moon, Palette, RotateCcw, Sun, X, Check } from 'lucide-react';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen';
import type { ThemeMode } from '../types';
import {
  DEFAULT_PALETTES,
  QUICK_THEMES,
  applyThemeAndPalette,
  hexToHsl,
  hslToHex,
  type ModePalette,
  type ThemePalettes,
} from '../theme';

interface AppearancePickerProps {
  theme: ThemeMode;
  palettes: ThemePalettes;
  onThemeChange: (next: ThemeMode) => void;
  onPalettesChange: (next: ThemePalettes) => void;
}

const ROLES: Array<{ key: keyof ModePalette; ratio: string; label: string; hint: string }> = [
  { key: 'base', ratio: '60%', label: 'Base', hint: 'Latar utama halaman & area kerja' },
  { key: 'secondary', ratio: '30%', label: 'Secondary', hint: 'Kartu, sidebar, panel & modal' },
  { key: 'accent', ratio: '10%', label: 'Accent', hint: 'Tombol utama, hero tint, indikator & grafik' },
];

const HEX_RE = /^#[0-9a-f]{6}$/i;

export const AppearancePicker: React.FC<AppearancePickerProps> = ({
  theme,
  palettes,
  onThemeChange,
  onPalettesChange,
}) => {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<keyof ModePalette>('accent');

  const activeModePalette = palettes[theme];
  const activeHex = activeModePalette[role];
  const [hsl, setHsl] = useState(() => hexToHsl(activeHex));
  const [hexDraft, setHexDraft] = useState(activeHex);

  useEffect(() => {
    setHsl(hexToHsl(activeHex));
    setHexDraft(activeHex);
  }, [activeHex]);

  // Close on Escape and prevent background scroll while modal is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const currentPresetName =
    QUICK_THEMES[theme].find(
      (p) =>
        p.palette.base === activeModePalette.base &&
        p.palette.secondary === activeModePalette.secondary &&
        p.palette.accent === activeModePalette.accent
    )?.name ?? 'Custom';

  const updateRoleColor = (nextHex: string) => {
    onPalettesChange({
      ...palettes,
      [theme]: {
        ...activeModePalette,
        [role]: nextHex,
      },
    });
  };

  const previewHsl = (patch: Partial<{ h: number; s: number; l: number }>) => {
    const next = { ...hsl, ...patch };
    setHsl(next);
    const hex = hslToHex(next.h, next.s, next.l);
    setHexDraft(hex);
    applyThemeAndPalette(theme, {
      ...palettes,
      [theme]: { ...activeModePalette, [role]: hex },
    });
  };

  const commitHsl = (patch: Partial<{ h: number; s: number; l: number }>) => {
    const next = { ...hsl, ...patch };
    const hex = hslToHex(next.h, next.s, next.l);
    setHsl(next);
    setHexDraft(hex);
    updateRoleColor(hex);
  };

  const applyPreset = (preset: ModePalette) => {
    onPalettesChange({
      ...palettes,
      [theme]: { ...preset },
    });
  };

  const resetCurrentMode = () => {
    onPalettesChange({
      ...palettes,
      [theme]: { ...DEFAULT_PALETTES[theme] },
    });
  };

  const roleMeta = ROLES.find((r) => r.key === role) ?? ROLES[2];
  const { mounted: modalMounted, visible: modalVisible } = useAnimatedOpen(open, 190);

  const modalNode = modalMounted
    ? createPortal(
        <div
          className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-[6px] p-4 transition-opacity duration-200 ease-out ${
            modalVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="appearance-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="scada-panel glass-frosted w-full max-w-xl max-h-[88dvh] flex flex-col overflow-hidden transition-all duration-200 ease-out"
            style={{
              opacity: modalVisible ? 1 : 0,
              transform: modalVisible ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(6px)',
            }}
          >
            {/* Fixed Modal Header */}
            <div
              className="px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
                >
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <h2
                    id="appearance-title"
                    className="text-base font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Tema & Warna Dashboard
                  </h2>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Light/Dark Mode + Preset Tema + Palet 60-30-10
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup pengaturan tema"
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 space-y-5 overflow-y-auto overscroll-contain flex-1">
              {/* Light / Dark Mode Switch */}
              <div
                className="grid grid-cols-2 gap-2 p-1 rounded-xl border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {(['light', 'dark'] as ThemeMode[]).map((m) => {
                  const active = theme === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onThemeChange(m)}
                      className="flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-opacity cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--c-primary)',
                              color: 'var(--c-primary-fg)',
                            }
                          : { color: 'var(--text-muted)' }
                      }
                    >
                      {m === 'light' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                      {m === 'light' ? 'Light Mode (Default)' : 'Dark Mode'}
                    </button>
                  );
                })}
              </div>

              {/* Quick Theme Presets */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                  Pilihan Tema ({theme === 'light' ? 'Light' : 'Dark'})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {QUICK_THEMES[theme].map((item) => {
                    const isCurrent =
                      item.palette.base === activeModePalette.base &&
                      item.palette.secondary === activeModePalette.secondary &&
                      item.palette.accent === activeModePalette.accent;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => applyPreset(item.palette)}
                        className="p-2.5 rounded-xl border text-left transition-opacity cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: isCurrent ? 'var(--c-primary)' : 'var(--border-hairline)',
                          boxShadow: isCurrent ? '0 0 0 2px var(--c-primary-bg)' : 'none',
                        }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="text-xs font-semibold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {item.name}
                          </span>
                          {isCurrent ? (
                            <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--c-primary)' }} />
                          ) : item.tag ? (
                            <span
                              className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                              style={{
                                backgroundColor: 'var(--c-primary-bg)',
                                color: 'var(--c-primary)',
                              }}
                            >
                              {item.tag}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5">
                          <span
                            className="h-4 flex-1 rounded border"
                            style={{
                              backgroundColor: item.palette.base,
                              borderColor: 'var(--border-strong)',
                            }}
                          />
                          <span
                            className="h-4 w-6 rounded border"
                            style={{
                              backgroundColor: item.palette.secondary,
                              borderColor: 'var(--border-strong)',
                            }}
                          />
                          <span
                            className="h-4 w-5 rounded"
                            style={{ backgroundColor: item.palette.accent }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 60-30-10 Fine Tuning */}
              <div className="scada-inset p-4 space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => {
                    const active = role === r.key;
                    return (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() => setRole(r.key)}
                        className="px-2.5 py-2 rounded-lg border text-left transition-opacity cursor-pointer"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--c-primary)',
                              }
                            : {
                                backgroundColor: 'transparent',
                                borderColor: 'var(--border-hairline)',
                              }
                        }
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {r.label}
                          </span>
                          <span
                            className="h-3.5 w-3.5 rounded-full border"
                            style={{
                              backgroundColor: activeModePalette[r.key],
                              borderColor: 'var(--border-strong)',
                            }}
                          />
                        </div>
                        <div className="text-[10px] font-data mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {r.ratio}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {roleMeta.hint}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="color"
                      aria-label={`Color picker ${roleMeta.label}`}
                      value={activeHex}
                      onChange={(e) => updateRoleColor(e.target.value)}
                      className="h-8 w-8 rounded-lg border cursor-pointer bg-transparent"
                      style={{ borderColor: 'var(--border-strong)' }}
                    />
                    <input
                      type="text"
                      aria-label={`Hex ${roleMeta.label}`}
                      value={hexDraft}
                      onChange={(e) => {
                        const val = e.target.value;
                        setHexDraft(val);
                        if (HEX_RE.test(val)) updateRoleColor(val.toLowerCase());
                      }}
                      className="scada-input w-24 px-2.5 py-1 text-xs font-data uppercase"
                    />
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <label className="block">
                    <div className="flex justify-between mb-1" style={{ color: 'var(--text-secondary)' }}>
                      <span>Hue</span>
                      <span className="font-data">{hsl.h}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={hsl.h}
                      onChange={(e) => previewHsl({ h: Number(e.target.value) })}
                      onMouseUp={(e) => commitHsl({ h: Number((e.target as HTMLInputElement).value) })}
                      onTouchEnd={(e) => commitHsl({ h: Number((e.target as HTMLInputElement).value) })}
                      className="w-full accent-[var(--c-primary)]"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between mb-1" style={{ color: 'var(--text-secondary)' }}>
                      <span>Saturation</span>
                      <span className="font-data">{hsl.s}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={hsl.s}
                      onChange={(e) => previewHsl({ s: Number(e.target.value) })}
                      onMouseUp={(e) => commitHsl({ s: Number((e.target as HTMLInputElement).value) })}
                      onTouchEnd={(e) => commitHsl({ s: Number((e.target as HTMLInputElement).value) })}
                      className="w-full accent-[var(--c-primary)]"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between mb-1" style={{ color: 'var(--text-secondary)' }}>
                      <span>Lightness</span>
                      <span className="font-data">{hsl.l}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={hsl.l}
                      onChange={(e) => previewHsl({ l: Number(e.target.value) })}
                      onMouseUp={(e) => commitHsl({ l: Number((e.target as HTMLInputElement).value) })}
                      onTouchEnd={(e) => commitHsl({ l: Number((e.target as HTMLInputElement).value) })}
                      className="w-full accent-[var(--c-primary)]"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Fixed Modal Footer */}
            <div
              className="px-6 py-4 border-t flex items-center justify-between shrink-0"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <button
                type="button"
                onClick={resetCurrentMode}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset {theme === 'light' ? 'Light' : 'Dark'}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--c-primary)',
                  color: 'var(--c-primary-fg)',
                }}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Pengaturan Tema (Light/Dark & Palet 60-30-10)"
        aria-label="Buka pengaturan tema dan palet warna"
        className="inline-flex items-center gap-2 h-9 px-3 rounded-full border text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        {theme === 'light' ? (
          <Sun className="h-3.5 w-3.5" style={{ color: 'var(--c-primary)' }} />
        ) : (
          <Moon className="h-3.5 w-3.5" style={{ color: 'var(--c-primary)' }} />
        )}
        <span className="hidden md:inline">{currentPresetName}</span>
        <span
          className="h-3 w-3 rounded-full border shrink-0"
          style={{
            backgroundColor: activeModePalette.accent,
            borderColor: 'var(--border-strong)',
          }}
        />
      </button>
      {modalNode}
    </>
  );
};
