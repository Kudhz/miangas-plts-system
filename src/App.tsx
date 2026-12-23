import React, { useEffect, useState, useCallback } from 'react';
import { Menu, Search, Bell, Download, RefreshCw, LogOut, Shield } from 'lucide-react';
import { api, getAuthToken, setUnauthorizedHandler, type AuthUser } from './api';
import {
  applyThemeAndPalette,
  loadPalettes,
  loadSavedTheme,
  savePalettes,
  saveTheme,
  type ThemePalettes,
} from './theme';
import type { NavPage, OverviewResponse, ThemeMode } from './types';
import { Sidebar } from './components/Sidebar';
import { AppearancePicker } from './components/AppearancePicker';
import { DashboardSkeleton } from './components/Skeleton';
import { LoginPage } from './components/LoginPage';
import { OverviewPage } from './components/OverviewPage';
import { PlnPage } from './components/PlnPage';
import { GridMapPage } from './components/GridMapPage';
import { ReportsPage } from './components/ReportsPage';
import { DiagnosticsPage } from './components/DiagnosticsPage';
import { AlertsPage } from './components/AlertsPage';
import { ControlPage } from './components/ControlPage';
import { CrmPage } from './components/CrmPage';
import { SystemPage } from './components/SystemPage';
import { AdminUsersPage } from './components/AdminUsersPage';
import { UserSettingsPage } from './components/UserSettingsPage';
import { UserAvatar } from './components/UserAvatar';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());
  const [palettes, setPalettes] = useState<ThemePalettes>(() => loadPalettes());
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [page, setPage] = useState<NavPage>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    applyThemeAndPalette(theme, palettes);
    saveTheme(theme);
    savePalettes(palettes);
  }, [theme, palettes]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthUser(null);
      setOverview(null);
    });
    const token = getAuthToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me()
      .then((res) => setAuthUser(res.user))
      .catch(() => {
        api.logout();
        setAuthUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const fetchOverview = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    try {
      const data = await api.getOverview(force);
      setOverview(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal terhubung ke API backend');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authUser) return;
    setLoading(true);
    fetchOverview(false);
    const interval = setInterval(() => fetchOverview(false), 60_000);
    return () => clearInterval(interval);
  }, [authUser, fetchOverview]);

  const handleLogout = () => {
    api.logout();
    setAuthUser(null);
    setOverview(null);
    setPage('overview');
  };

  if (authChecking) {
    return (
      <div
        className="min-h-screen p-6 max-w-6xl mx-auto"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <DashboardSkeleton />
      </div>
    );
  }

  if (!authUser) {
    return (
      <LoginPage
        theme={theme}
        palettes={palettes}
        onThemeChange={setTheme}
        onPalettesChange={setPalettes}
        onSuccess={(u) => setAuthUser(u)}
      />
    );
  }

  const isAdmin = authUser.role === 'admin';
  const adminOnlyPages: NavPage[] = ['control', 'crm', 'users'];

  const handleSelectPage = (next: NavPage) => {
    if (adminOnlyPages.includes(next) && !isAdmin) {
      setPage('overview');
      return;
    }
    setPage(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.toLowerCase().trim();
    if (!q) return;
    if (q.includes('grid') || q.includes('map') || q.includes('topologi') || q.includes('cos') || q.includes('mdp') || q.includes('gedung')) {
      setPage('gridmap');
    } else if (q.includes('pln') || q.includes('hemat') || q.includes('tarif') || q.includes('tagihan')) {
      setPage('pln');
    } else if (q.includes('export') || q.includes('laporan') || q.includes('puncak') || q.includes('bulan')) {
      setPage('reports');
    } else if (q.includes('alert') || q.includes('fault') || q.includes('alarm') || q.includes('gagal') || q.includes('error')) {
      setPage('alerts');
    } else if (q.includes('fasa') || q.includes('bms') || q.includes('pv') || q.includes('tegangan')) {
      setPage('diagnostics');
    } else if (isAdmin && (q.includes('control') || q.includes('setting') || q.includes('tou') || q.includes('mode'))) {
      setPage('control');
    } else if (isAdmin && (q.includes('tiket') || q.includes('crm') || q.includes('pic') || q.includes('audit'))) {
      setPage('crm');
    } else if (q.includes('api') || q.includes('token') || q.includes('cache')) {
      setPage('system');
    } else if (isAdmin && (q.includes('user') || q.includes('admin') || q.includes('akun'))) {
      setPage('users');
    } else if (
      q.includes('profil') ||
      q.includes('foto') ||
      q.includes('password') ||
      q.includes('hp') ||
      q.includes('email')
    ) {
      setPage('settings');
    } else {
      setPage('overview');
    }
  };

  const inverterDevice = overview?.devices.find((d) => d.deviceType === 'INVERTER');
  const isOnline = inverterDevice?.connectStatus === 1;

  return (
    <div
      className="min-h-screen flex transition-colors"
      style={{ backgroundColor: 'transparent', color: 'var(--text-primary)' }}
    >
      <Sidebar
        active={page}
        onSelect={handleSelectPage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        userRole={authUser.role}
        stationName={overview?.station?.name}
        inverterSn={overview?.inverterSn}
        online={isOnline}
        rawCount={overview?.rawCount}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="glass-chrome sticky top-0 z-30 h-[72px] px-4 lg:px-8 flex items-center justify-between gap-4 border-b"
          style={{
            backgroundColor: 'var(--bg-chrome)',
            borderColor: 'var(--glass-border)',
          }}
        >
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative flex-1 hidden sm:block">
              <Search
                className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari laporan, 3-fasa, BMS, control, tiket..."
                className="scada-input w-full pl-10 pr-12 py-2 text-xs"
              />
              <span
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-data px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                Enter
              </span>
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{
                backgroundColor: 'var(--c-primary-bg)',
                color: 'var(--c-primary)',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--c-primary)' }}
              />
              <span>MIANGAS PLTS</span>
            </div>

            <button
              type="button"
              onClick={() => fetchOverview(true)}
              disabled={refreshing}
              title="Sync data live"
              aria-label="Sync data live"
              className="h-9 w-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <AppearancePicker
              theme={theme}
              palettes={palettes}
              onThemeChange={setTheme}
              onPalettesChange={setPalettes}
            />

            {isAdmin && (
              <button
                type="button"
                onClick={() => handleSelectPage('crm')}
                title="Tiket & Audit Log"
                aria-label="Notifikasi CRM"
                className="h-9 w-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Bell className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setPage('reports')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--c-primary)',
                color: 'var(--c-primary-fg)',
              }}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export Laporan</span>
            </button>

            <button
              type="button"
              onClick={() => setPage('settings')}
              title={`${authUser.displayName} (@${authUser.username}) — Pengaturan Akun`}
              aria-label="Profil dan pengaturan akun"
              className="rounded-full cursor-pointer transition-transform hover:scale-105"
            >
              <UserAvatar
                name={authUser.displayName}
                username={authUser.username}
                avatarUrl={authUser.avatarUrl}
                size="md"
              />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar (Logout)"
              aria-label="Keluar"
              className="h-9 w-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ui-hover-surface"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-muted)',
              }}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          {error && (
            <div
              className="mb-6 rounded-2xl border px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: 'var(--c-error-bg)',
                borderColor: 'var(--accent-danger-border)',
                color: 'var(--c-error)',
              }}
            >
              Gagal mengambil data live: {error}. Pastikan backend berjalan di port 5001.
            </div>
          )}

          {loading && !overview && page !== 'users' && page !== 'settings' && page !== 'gridmap' ? (
            <DashboardSkeleton />
          ) : (
            <div key={page} className="fade-enter">
              {page === 'overview' && overview && (
                <OverviewPage data={overview} theme={theme} onNavigate={setPage} />
              )}
              {page === 'pln' && <PlnPage theme={theme} />}
              {page === 'gridmap' && <GridMapPage overview={overview} isAdmin={isAdmin} />}
              {page === 'reports' && <ReportsPage theme={theme} />}
              {page === 'diagnostics' && overview && <DiagnosticsPage data={overview} />}
              {page === 'alerts' && <AlertsPage />}
              {page === 'control' &&
                (isAdmin ? (
                  <ControlPage inverterSn={overview?.inverterSn ?? null} />
                ) : (
                  <div className="scada-card p-8 text-center space-y-2">
                    <Shield className="h-8 w-8 mx-auto" style={{ color: 'var(--c-error)' }} />
                    <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                      Akses Terbatas (Khusus Admin)
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Halaman Inverter Control hanya dapat diakses oleh Administrator.
                    </p>
                  </div>
                ))}
              {page === 'crm' &&
                (isAdmin ? (
                  <CrmPage />
                ) : (
                  <div className="scada-card p-8 text-center space-y-2">
                    <Shield className="h-8 w-8 mx-auto" style={{ color: 'var(--c-error)' }} />
                    <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                      Akses Terbatas (Khusus Admin)
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Halaman CRM & Maintenance hanya dapat diakses oleh Administrator.
                    </p>
                  </div>
                ))}
              {page === 'system' && <SystemPage onForceRefresh={() => fetchOverview(true)} />}
              {page === 'users' && (
                <AdminUsersPage
                  currentUser={authUser}
                  onCurrentUserUpdated={(updated) => setAuthUser(updated)}
                />
              )}
              {page === 'settings' && (
                <UserSettingsPage
                  user={authUser}
                  onUserUpdated={(updated) => setAuthUser(updated)}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
