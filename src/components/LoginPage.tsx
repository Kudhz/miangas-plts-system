import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, ArrowRight } from 'lucide-react';
import { api, type AuthUser } from '../api';
import type { ThemeMode } from '../types';
import type { ThemePalettes } from '../theme';
import { BrandLogo } from './BrandLogo';
import { AppearancePicker } from './AppearancePicker';

interface LoginPageProps {
  theme: ThemeMode;
  palettes: ThemePalettes;
  onThemeChange: (next: ThemeMode) => void;
  onPalettesChange: (next: ThemePalettes) => void;
  onSuccess: (user: AuthUser) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  theme,
  palettes,
  onThemeChange,
  onPalettesChange,
  onSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(username.trim(), password);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal. Periksa username & password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between p-4 sm:p-6 transition-colors"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={36} />
          <div>
            <div className="text-sm font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
              Miangas PLTS
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              PLTS System 20KWP
            </div>
          </div>
        </div>
        <AppearancePicker
          theme={theme}
          palettes={palettes}
          onThemeChange={onThemeChange}
          onPalettesChange={onPalettesChange}
        />
      </div>

      {/* Centered Login Card */}
      <div className="w-full max-w-md mx-auto my-8 fade-enter">
        <div className="scada-panel p-7 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <BrandLogo size={54} className="shadow-sm" />
            </div>
            <h1 className="text-xl font-bold tracking-tight pt-1" style={{ color: 'var(--text-primary)' }}>
              Masuk ke Miangas PLTS System
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Gunakan akun operator untuk memantau telemetri, laporan energi, dan kontrol inverter.
            </p>
          </div>

          {error && (
            <div
              className="rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--c-error-bg)',
                borderColor: 'var(--accent-danger-border)',
                color: 'var(--c-error)',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Username
              </span>
              <div className="relative mt-1.5">
                <User
                  className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="scada-input w-full pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Password
              </span>
              <div className="relative mt-1.5">
                <Lock
                  className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="scada-input w-full pl-10 pr-10 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold shadow-xs transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
              style={{
                backgroundColor: 'var(--c-primary)',
                color: 'var(--c-primary-fg)',
              }}
            >
              <span>{loading ? 'Memverifikasi...' : 'Masuk Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      <footer className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
        Miangas PLTS System 20KWP • Protected Access
      </footer>
    </div>
  );
};
