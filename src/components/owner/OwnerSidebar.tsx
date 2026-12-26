import React from 'react';
import {
  BarChart3,
  ChefHat,
  LayoutDashboard,
  LogOut,
  QrCode,
  ScanLine,
  Settings,
  Smartphone,
  Tag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { DashboardSection, OutletSettings } from '../../types';

interface OwnerSidebarProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  activeQueueCount: number;
  pendingRequestsCount?: number;
  settings: OutletSettings;
  onOpenCustomerPortal: () => void;
  onSignOut?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: DashboardSection;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}> = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'antrean', label: 'Antrean & Dapur', icon: ChefHat },
  { id: 'menu', label: 'Menu & Stok', icon: UtensilsCrossed },
  { id: 'meja', label: 'Meja & QR', icon: QrCode },
  { id: 'promo', label: 'Promo & Diskon', icon: Tag },
  { id: 'laporan', label: 'Laporan', icon: BarChart3 },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export const OwnerSidebar: React.FC<OwnerSidebarProps> = ({
  activeSection,
  onSelectSection,
  activeQueueCount,
  pendingRequestsCount = 0,
  settings,
  onOpenCustomerPortal,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const initials = settings.ownerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleSelect = (id: DashboardSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="flex flex-col gap-6">
        {/* Brand & Outlet */}
        <div className="flex items-start justify-between gap-2 px-2">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-[10px] bg-primary text-on-primary flex items-center justify-center shrink-0">
                <ScanLine size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-on-surface whitespace-nowrap">
                {settings.brandName}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant truncate">
              {settings.outletName.replace(' — ', ' · ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-container"
          >
            <X size={18} />
          </button>
        </div>

        {/* 7 Navigation Sections */}
        <nav className="flex flex-col gap-1" aria-label="Navigasi Pemilik Usaha">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-sm font-semibold transition-colors duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-container'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    size={18}
                    strokeWidth={isActive ? 2.1 : 1.75}
                    className={isActive ? 'text-on-primary shrink-0' : 'text-on-surface-variant shrink-0'}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'antrean' && activeQueueCount > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full text-xs font-semibold tabular-nums ${
                      isActive
                        ? 'bg-on-primary text-primary'
                        : 'bg-primary text-on-primary'
                    }`}
                  >
                    {activeQueueCount}
                  </span>
                )}
                {item.id === 'pengaturan' && pendingRequestsCount > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full text-xs font-semibold tabular-nums ${
                      isActive
                        ? 'bg-on-primary text-primary'
                        : 'bg-primary text-on-primary'
                    }`}
                  >
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Customer Portal Quick Launcher */}
        <div className="pt-2 border-t border-outline-variant/60">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenCustomerPortal();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] border border-outline-variant bg-surface-lowest text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors duration-150 whitespace-nowrap"
          >
            <Smartphone size={17} strokeWidth={1.8} className="text-primary shrink-0" />
            <span className="truncate">Portal Customer</span>
          </button>
        </div>
      </div>

      {/* Owner Identity */}
      <div className="border-t border-outline-variant pt-3 px-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-surface-variant text-on-surface-variant flex items-center justify-center text-xs font-semibold shrink-0">
            {initials || 'PH'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-on-surface truncate">{settings.ownerName}</p>
            <p className="text-xs text-on-surface-variant truncate">{settings.ownerRole}</p>
          </div>
        </div>
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            title="Keluar akun pemilik"
            aria-label="Keluar akun pemilik"
            className="p-2 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-colors shrink-0"
          >
            <LogOut size={16} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 min-h-screen bg-surface-low border-r border-outline-variant sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full bg-surface-low border-r border-outline-variant overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
