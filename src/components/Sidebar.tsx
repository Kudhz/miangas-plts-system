import React from 'react';
import {
  LayoutGrid,
  Network,
  BarChart3,
  Cpu,
  Siren,
  Sliders,
  ClipboardList,
  Server,
  Users,
  UserCog,
  Zap,
  PlugZap,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen';
import type { NavPage, UserRole } from '../types';

interface SidebarProps {
  active: NavPage;
  onSelect: (page: NavPage) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  userRole?: UserRole;
  stationName?: string;
  inverterSn?: string | null;
  online?: boolean;
  rawCount?: number;
}

const PRIMARY_MENU: Array<{
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}> = [
  { id: 'overview', label: 'Dashboard', icon: LayoutGrid },
  { id: 'pln', label: 'PLN & Penghematan', icon: PlugZap },
  { id: 'gridmap', label: 'Grid Map', icon: Network },
  { id: 'reports', label: 'Laporan & Export', icon: BarChart3 },
  { id: 'diagnostics', label: '3-Phase & BMS', icon: Cpu },
  { id: 'alerts', label: 'Alert & Fault', icon: Siren },
  { id: 'control', label: 'Inverter Control', icon: Sliders, adminOnly: true },
];

const OPS_MENU: Array<{
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}> = [
  { id: 'crm', label: 'CRM & Maintenance', icon: ClipboardList, adminOnly: true },
  { id: 'system', label: 'API & System', icon: Server },
  { id: 'users', label: 'Manajemen User', icon: Users, adminOnly: true },
  { id: 'settings', label: 'Pengaturan Akun', icon: UserCog },
];

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onSelect,
  mobileOpen,
  onCloseMobile,
  userRole,
  stationName: _stationName,
  inverterSn,
  online,
  rawCount,
}) => {
  const { mounted: drawerMounted, visible: drawerVisible } = useAnimatedOpen(mobileOpen, 240);

  const renderItem = (
    item: { id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> },
    badge?: string | number
  ) => {
    const Icon = item.icon;
    const isActive = active === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelect(item.id);
          onCloseMobile();
        }}
        className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] cursor-pointer ${
          isActive ? '' : 'ui-hover-surface'
        }`}
        style={
          isActive
            ? {
                backgroundColor: 'var(--c-primary-bg)',
                color: 'var(--c-primary)',
                fontWeight: 700,
              }
            : {
                color: 'var(--text-muted)',
                fontWeight: 500,
              }
        }
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon className="h-[18px] w-[18px] shrink-0" />
          <span className="truncate">{item.label}</span>
        </div>
        {badge !== undefined && (
          <span
            className="text-[11px] font-data font-semibold px-2 py-0.5 rounded-md"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  const content = (
    <div
      className="flex h-full flex-col border-r"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Brand (KawanCPNS Logo Lockup) */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo size={40} className="shadow-sm" />
          <div className="min-w-0">
            <div
              className="text-[15px] font-bold tracking-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              Miangas PLTS
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              PLTS System
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup navigasi"
          className="lg:hidden p-1.5 rounded-lg"
          style={{ color: 'var(--text-muted)' }}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav aria-label="Navigasi utama" className="flex-1 px-3.5 py-2 space-y-6 overflow-y-auto">
        <div>
          <div
            className="px-3.5 pb-2 text-[10.5px] font-bold tracking-wider uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Monitoring & Energi
          </div>
          <div className="space-y-1">
            {PRIMARY_MENU.filter((item) => !item.adminOnly || userRole === 'admin').map((item) =>
              renderItem(
                item,
                item.id === 'diagnostics' && rawCount ? rawCount : undefined
              )
            )}
          </div>
        </div>

        <div>
          <div
            className="px-3.5 pb-2 text-[10.5px] font-bold tracking-wider uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Operasional & Akses
          </div>
          <div className="space-y-1">
            {OPS_MENU.filter((item) => !item.adminOnly || userRole === 'admin').map((item) =>
              renderItem(item)
            )}
          </div>
        </div>
      </nav>

      {/* Bottom Inverter Card (KawanCPNS PRO Card Equivalent) */}
      <div className="p-4">
        <div className="scada-inset p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#FFAB00]" />
            <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Deye 20K Hybrid
            </span>
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Miangas PLTS System • 17.6 kWp 3-Fasa terhubung live.
          </p>
          <div className="pt-1">
            <span
              className="inline-flex items-center gap-1.5 text-[10.5px] font-data font-bold px-2.5 py-1 rounded-md"
              style={
                online
                  ? { backgroundColor: 'var(--c-success-bg)', color: 'var(--c-success)' }
                  : { backgroundColor: 'var(--c-error-bg)', color: 'var(--c-error)' }
              }
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  online ? 'bg-[#16a34a]' : 'bg-[#ef4444]'
                }`}
              />
              {online ? `AKTIF • SN ${inverterSn ?? '-'}` : 'OFFLINE'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {drawerMounted && (
        <div
          className={`fixed inset-0 z-50 lg:hidden flex ${
            drawerVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-200 ease-out"
            style={{ opacity: drawerVisible ? 1 : 0 }}
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div
            className="relative w-64 max-w-[85vw] h-full z-10 will-change-transform"
            style={{
              transform: drawerVisible ? 'translateX(0)' : 'translateX(-100%)',
              transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {content}
          </div>
        </div>
      )}
    </>
  );
};
