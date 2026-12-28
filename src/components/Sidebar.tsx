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
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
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
  inverterSn,
  online,
  rawCount,
}) => {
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
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors cursor-pointer',
          isActive
            ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
            : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground font-normal'
        )}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="size-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {badge !== undefined && (
          <Badge variant="secondary" className="font-data text-[10px] px-1.5 py-0">
            {badge}
          </Badge>
        )}
      </button>
    );
  };

  const sidebarBody = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-2.5 px-4 border-b border-sidebar-border">
        <BrandLogo size={30} />
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight truncate leading-none">
            Miangas PLTS
          </div>
          <div className="text-[11px] text-muted-foreground truncate mt-0.5">
            Monitoring System
          </div>
        </div>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-medium text-muted-foreground">
            Monitoring & Energi
          </div>
          {PRIMARY_MENU.filter((item) => !item.adminOnly || userRole === 'admin').map((item) =>
            renderItem(item, item.id === 'diagnostics' && rawCount ? rawCount : undefined)
          )}
        </div>

        <Separator />

        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-medium text-muted-foreground">
            Operasional & Akses
          </div>
          {OPS_MENU.filter((item) => !item.adminOnly || userRole === 'admin').map((item) =>
            renderItem(item)
          )}
        </div>
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <div className="rounded-lg border bg-card p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Zap className="size-3.5 text-amber-500" />
              <span>Deye 20K Hybrid</span>
            </div>
            <Badge variant={online ? 'success' : 'destructive'} className="text-[10px] px-1.5 py-0">
              {online ? 'Online' : 'Offline'}
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            17.6 kWp 3-Fasa • SN{' '}
            <span className="font-data text-foreground">{inverterSn ?? '-'}</span>
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-sidebar-border">
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={(open) => !open && onCloseMobile()}>
        <SheetContent side="left" className="p-0 w-64">
          <SheetTitle className="sr-only">Navigasi Miangas PLTS</SheetTitle>
          <SheetDescription className="sr-only">Menu navigasi utama aplikasi</SheetDescription>
          {sidebarBody}
        </SheetContent>
      </Sheet>
    </>
  );
};
