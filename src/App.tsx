import React, { useEffect, useState, useCallback } from 'react';
import {
  Menu,
  Search,
  Bell,
  Download,
  RefreshCw,
  LogOut,
  Shield,
  Sun,
  Moon,
  UserCog,
  AlertCircle,
} from 'lucide-react';
import { api, getAuthToken, setUnauthorizedHandler, type AuthUser } from './api';
import { applyTheme, loadSavedTheme, saveTheme } from './theme';
import type { NavPage, OverviewResponse, ThemeMode } from './types';
import { Sidebar } from './components/Sidebar';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const PAGE_TITLES: Record<NavPage, string> = {
  overview: 'Dashboard',
  pln: 'PLN & Penghematan',
  gridmap: 'Grid Map',
  reports: 'Laporan & Export',
  diagnostics: '3-Phase & BMS',
  alerts: 'Alert & Fault',
  control: 'Inverter Control',
  crm: 'CRM & Maintenance',
  system: 'API & System',
  users: 'Manajemen User',
  settings: 'Pengaturan Akun',
};

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());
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
    applyTheme(theme);
    saveTheme(theme);
  }, [theme]);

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
      <div className="min-h-screen bg-background p-6 max-w-6xl mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!authUser) {
    return <LoginPage theme={theme} onThemeChange={setTheme} onSuccess={(u) => setAuthUser(u)} />;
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
    if (
      q.includes('grid') ||
      q.includes('map') ||
      q.includes('topologi') ||
      q.includes('cos') ||
      q.includes('mdp') ||
      q.includes('gedung')
    ) {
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
    <div className="min-h-screen flex bg-background text-foreground">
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
        <header className="sticky top-0 z-30 h-14 border-b bg-background/95 backdrop-blur-xs px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden"
            >
              <Menu className="size-4" />
            </Button>

            <div className="hidden sm:flex items-center gap-2 text-sm font-medium shrink-0">
              <span>{PAGE_TITLES[page]}</span>
            </div>

            <Separator orientation="vertical" className="hidden md:block h-4" />

            <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-sm hidden md:block">
              <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari laporan, 3-fasa, BMS, control, tiket..."
                className="h-8 pl-8 text-xs"
              />
            </form>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => fetchOverview(true)}
              disabled={refreshing}
              title="Sync data live"
              aria-label="Sync data live"
            >
              <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              aria-label="Ganti tema"
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            {isAdmin && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => handleSelectPage('crm')}
                title="Tiket & Audit Log"
                aria-label="Notifikasi CRM"
              >
                <Bell className="size-4" />
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              onClick={() => setPage('reports')}
              className="hidden sm:inline-flex"
            >
              <Download className="size-3.5" />
              <span>Export</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu akun"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ml-1"
                >
                  <UserAvatar
                    name={authUser.displayName}
                    username={authUser.username}
                    avatarUrl={authUser.avatarUrl}
                    size="md"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-medium leading-none">{authUser.displayName}</p>
                    <p className="text-xs text-muted-foreground">
                      @{authUser.username} • {authUser.role}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setPage('settings')}>
                  <UserCog className="size-4" />
                  <span>Pengaturan Akun</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                  <LogOut className="size-4" />
                  <span>Keluar</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="size-4" />
              <AlertTitle>Koneksi API Terganggu</AlertTitle>
              <AlertDescription>
                Gagal mengambil data live: {error}. Pastikan backend berjalan di port 5001.
              </AlertDescription>
            </Alert>
          )}

          {loading && !overview && page !== 'users' && page !== 'settings' && page !== 'gridmap' ? (
            <DashboardSkeleton />
          ) : (
            <div key={page}>
              {page === 'overview' && overview && (
                <OverviewPage data={overview} theme={theme} onNavigate={setPage} />
              )}
              {page === 'pln' && <PlnPage theme={theme} />}
              {page === 'gridmap' && (
                <div className="gridmap-scope">
                  <GridMapPage overview={overview} isAdmin={isAdmin} />
                </div>
              )}
              {page === 'reports' && <ReportsPage theme={theme} />}
              {page === 'diagnostics' && overview && <DiagnosticsPage data={overview} />}
              {page === 'alerts' && <AlertsPage />}
              {page === 'control' &&
                (isAdmin ? (
                  <ControlPage inverterSn={overview?.inverterSn ?? null} />
                ) : (
                  <Card>
                    <CardContent className="py-12 text-center space-y-2">
                      <Shield className="size-8 mx-auto text-destructive" />
                      <h2 className="text-base font-semibold">Akses Terbatas (Khusus Admin)</h2>
                      <p className="text-sm text-muted-foreground">
                        Halaman Inverter Control hanya dapat diakses oleh Administrator.
                      </p>
                    </CardContent>
                  </Card>
                ))}
              {page === 'crm' &&
                (isAdmin ? (
                  <CrmPage />
                ) : (
                  <Card>
                    <CardContent className="py-12 text-center space-y-2">
                      <Shield className="size-8 mx-auto text-destructive" />
                      <h2 className="text-base font-semibold">Akses Terbatas (Khusus Admin)</h2>
                      <p className="text-sm text-muted-foreground">
                        Halaman CRM & Maintenance hanya dapat diakses oleh Administrator.
                      </p>
                    </CardContent>
                  </Card>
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
