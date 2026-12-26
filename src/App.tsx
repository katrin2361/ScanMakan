import { useCallback, useEffect, useState } from 'react';
import { Menu, Plus, RefreshCw, Smartphone } from 'lucide-react';
import {
  IMAGES,
  INITIAL_MENU,
  INITIAL_ORDERS,
  INITIAL_PROMOS,
  INITIAL_SETTINGS,
  INITIAL_TABLES,
} from './data/seed';
import {
  AppView,
  CartItem,
  DashboardSection,
  MenuItem,
  Order,
  OrderMode,
  OrderStatus,
  OutletSettings,
  PaymentMethod,
  PromoItem,
  TableItem,
} from './types';
import { OwnerSidebar } from './components/owner/OwnerSidebar';
import { TablesQrView } from './components/owner/TablesQrView';
import { OverviewView } from './components/owner/OverviewView';
import { KitchenQueueView } from './components/owner/KitchenQueueView';
import { MenuStockView } from './components/owner/MenuStockView';
import {
  PromosView,
  ReportsView,
  SettingsView,
} from './components/owner/PromosReportsSettings';
import { AddMenuModal } from './components/owner/AddMenuModal';
import { CustomerPortal } from './components/customer/CustomerPortal';

const STORAGE_KEY = 'scanmakan_state_v1';

interface PersistedState {
  tables: TableItem[];
  menu: MenuItem[];
  orders: Order[];
  promos: PromoItem[];
  settings: OutletSettings;
  cart: CartItem[];
  lastOrderId: string | null;
}

const INITIAL_CART: CartItem[] = [
  {
    cartKey: 'rendang-sapi|reguler|Sedang||',
    menuId: 'rendang-sapi',
    name: 'Rendang Sapi Khas Minang',
    basePrice: 38000,
    image: IMAGES.rendang,
    variantLabel: 'Porsi Reguler (1 Potong)',
    variantPrice: 0,
    spiceLevel: 'Sedang',
    addons: [],
    note: '',
    qty: 1,
  },
  {
    cartKey: 'ayam-pop|reguler|Tidak Pedas||',
    menuId: 'ayam-pop',
    name: 'Ayam Pop Sambal Merah',
    basePrice: 28000,
    image: IMAGES.ayamPop,
    variantLabel: 'Porsi Reguler (1 Potong)',
    variantPrice: 0,
    spiceLevel: 'Tidak Pedas',
    addons: [],
    note: '',
    qty: 1,
  },
];

function getDefaultState(): PersistedState {
  return {
    tables: INITIAL_TABLES,
    menu: INITIAL_MENU,
    orders: INITIAL_ORDERS,
    promos: INITIAL_PROMOS,
    settings: INITIAL_SETTINGS,
    cart: INITIAL_CART,
    lastOrderId: null,
  };
}

function getFreshSystemState(settings: OutletSettings): PersistedState {
  return {
    tables: [],
    menu: [],
    orders: [],
    promos: [],
    settings,
    cart: [],
    lastOrderId: null,
  };
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      tables: Array.isArray(parsed.tables) ? parsed.tables : INITIAL_TABLES,
      menu: Array.isArray(parsed.menu) ? parsed.menu : INITIAL_MENU,
      orders: Array.isArray(parsed.orders) ? parsed.orders : INITIAL_ORDERS,
      promos: Array.isArray(parsed.promos) ? parsed.promos : INITIAL_PROMOS,
      settings: parsed.settings
        ? { ...INITIAL_SETTINGS, ...parsed.settings }
        : INITIAL_SETTINGS,
      cart: Array.isArray(parsed.cart) ? parsed.cart : INITIAL_CART,
      lastOrderId: typeof parsed.lastOrderId === 'string' ? parsed.lastOrderId : null,
    };
  } catch {
    return getDefaultState();
  }
}

const SECTION_META: Record<DashboardSection, { title: string; subtitle: string }> = {
  ringkasan: {
    title: 'Ringkasan Operasional',
    subtitle: 'Jumat, 26 Des 2026 · Pantau omzet, pesanan aktif, dan performa menu hari ini',
  },
  antrean: {
    title: 'Antrean & Dapur',
    subtitle: 'Kelola alur pesanan masuk dari QR meja hingga siap disajikan ke pelanggan',
  },
  menu: {
    title: 'Manajemen Menu & Stok',
    subtitle: 'Atur ketersediaan menu, ubah harga, dan sinkronkan otomatis ke katalog pelanggan',
  },
  meja: {
    title: 'Manajemen Meja & QR Generator',
    subtitle: 'Jumat, 26 Des 2026 · Kelola titik pindai QR, kapasitas meja, dan okupansi real-time',
  },
  promo: {
    title: 'Promo & Diskon',
    subtitle: 'Buat kode voucher untuk meningkatkan transaksi pesanan langsung dari meja',
  },
  laporan: {
    title: 'Laporan Penjualan',
    subtitle: 'Ringkasan metode pembayaran, diskon, pajak, dan riwayat transaksi harian',
  },
  pengaturan: {
    title: 'Pengaturan Outlet',
    subtitle: 'Profil restoran, pajak restoran, alur konfirmasi pesanan, dan preferensi tema',
  },
};

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [appView, setAppView] = useState<AppView>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'customer' || params.has('meja')
        ? 'customer'
        : 'owner';
    } catch {
      return 'owner';
    }
  });
  const [activeSection, setActiveSection] = useState<DashboardSection>('meja');
  const [activeTableCode, setActiveTableCode] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('meja') || '12';
    } catch {
      return '12';
    }
  });
  const [orderMode, setOrderMode] = useState<OrderMode>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('mode') === 'takeaway' ? 'takeaway' : 'dinein';
    } catch {
      return 'dinein';
    }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Cross-tab synchronization
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as PersistedState);
        } catch {
          // Ignore malformed external payload
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(state.settings.darkMode));
  }, [state.settings.darkMode]);

  const activeQueueCount = state.orders.filter(
    (o) => o.status === 'baru' || o.status === 'diproses' || o.status === 'siap'
  ).length;

  // Table handlers
  const handleAddTables = useCallback((newTables: TableItem[]) => {
    setState((prev) => ({
      ...prev,
      tables: [...newTables, ...prev.tables],
    }));
  }, []);

  const handleToggleTableActive = useCallback((id: number) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === id ? { ...t, active: !t.active } : t
      ),
    }));
  }, []);

  const handleDeleteTable = useCallback((id: number) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.filter((t) => t.id !== id),
    }));
  }, []);

  const handleClearTableOccupancy = useCallback((id: number) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === id ? { ...t, occupied: false, orderId: null } : t
      ),
    }));
  }, []);

  const handleOpenCustomerForTable = useCallback((code: string, mode: OrderMode) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.code === code ? { ...t, scans: t.scans + 1 } : t
      ),
    }));
    setActiveTableCode(code);
    setOrderMode(mode);
    setAppView('customer');
    window.scrollTo({ top: 0 });
  }, []);

  // Menu handlers
  const handleAddMenu = useCallback((item: MenuItem) => {
    setState((prev) => ({
      ...prev,
      menu: [item, ...prev.menu],
    }));
  }, []);

  const handleToggleAvailability = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      menu: prev.menu.map((m) =>
        m.id === id ? { ...m, available: !m.available } : m
      ),
    }));
  }, []);

  const handleDeleteMenu = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      menu: prev.menu.filter((m) => m.id !== id),
    }));
  }, []);

  const handleUpdateMenuPrice = useCallback((id: string, price: number) => {
    setState((prev) => ({
      ...prev,
      menu: prev.menu.map((m) => (m.id === id ? { ...m, price } : m)),
    }));
  }, []);

  // Order handlers
  const handleUpdateOrderStatus = useCallback((orderId: string, nextStatus: OrderStatus) => {
    setState((prev) => {
      const targetOrder = prev.orders.find((o) => o.id === orderId);
      const updatedOrders = prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: nextStatus } : o
      );
      const updatedTables =
        targetOrder && nextStatus === 'selesai'
          ? prev.tables.map((t) =>
              t.orderId === orderId ? { ...t, occupied: false, orderId: null } : t
            )
          : prev.tables;
      return {
        ...prev,
        orders: updatedOrders,
        tables: updatedTables,
      };
    });
  }, []);

  const handleAdvanceOrder = useCallback(
    (orderId: string) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return;
      const next: OrderStatus =
        order.status === 'baru'
          ? 'diproses'
          : order.status === 'diproses'
          ? 'siap'
          : 'selesai';
      handleUpdateOrderStatus(orderId, next);
    },
    [state.orders, handleUpdateOrderStatus]
  );

  // Cart & checkout handlers
  const handleAddToCart = useCallback((item: CartItem) => {
    setState((prev) => {
      const existing = prev.cart.find((c) => c.cartKey === item.cartKey);
      const nextCart = existing
        ? prev.cart.map((c) =>
            c.cartKey === item.cartKey ? { ...c, qty: c.qty + item.qty } : c
          )
        : [...prev.cart, item];
      return { ...prev, cart: nextCart };
    });
  }, []);

  const handleUpdateCartQty = useCallback((cartKey: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.cartKey === cartKey ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0),
    }));
  }, []);

  const handleRemoveCartItem = useCallback((cartKey: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.cartKey !== cartKey),
    }));
  }, []);

  const handlePlaceOrder = useCallback(
    (payload: {
      customerName: string;
      paymentMethod: PaymentMethod;
      promoCode?: string;
      discount: number;
      subtotal: number;
      tax: number;
      total: number;
    }) => {
      setState((prev) => {
        const nextNum =
          prev.orders.reduce((max, o) => {
            const m = parseInt(o.id.replace(/\D/g, ''), 10) || 1000;
            return Math.max(max, m);
          }, 1042) + 1;
        const newId = `#ORD-${nextNum}`;
        const tableObj = prev.tables.find((t) => t.code === activeTableCode);
        const tableName =
          orderMode === 'takeaway'
            ? 'Takeaway'
            : tableObj?.name ?? `Meja ${activeTableCode}`;

        const newOrder: Order = {
          id: newId,
          tableCode: orderMode === 'takeaway' ? '00' : activeTableCode,
          tableName,
          mode: orderMode,
          customerName: payload.customerName,
          paymentMethod: payload.paymentMethod,
          status: prev.settings.autoConfirmQr ? 'diproses' : 'baru',
          items: prev.cart.map((c) => {
            const addonSum = c.addons.reduce((a, b) => a + b.priceAdd, 0);
            return {
              name: c.name,
              variantLabel: c.variantLabel,
              spiceLevel: c.spiceLevel,
              addons: c.addons.map((a) => a.label),
              note: c.note || undefined,
              qty: c.qty,
              unitTotal: c.basePrice + c.variantPrice + addonSum,
            };
          }),
          subtotal: payload.subtotal,
          discount: payload.discount,
          promoCode: payload.promoCode,
          tax: payload.tax,
          total: payload.total,
          createdAt: new Date().toISOString(),
        };

        const qtyByMenuId = new Map<string, number>();
        prev.cart.forEach((c) => {
          qtyByMenuId.set(c.menuId, (qtyByMenuId.get(c.menuId) ?? 0) + c.qty);
        });

        return {
          ...prev,
          orders: [newOrder, ...prev.orders],
          cart: [],
          lastOrderId: newId,
          tables:
            orderMode === 'dinein'
              ? prev.tables.map((t) =>
                  t.code === activeTableCode
                    ? { ...t, occupied: true, orderId: newId }
                    : t
                )
              : prev.tables,
          menu: prev.menu.map((m) =>
            qtyByMenuId.has(m.id)
              ? { ...m, soldToday: m.soldToday + (qtyByMenuId.get(m.id) ?? 0) }
              : m
          ),
          promos: payload.promoCode
            ? prev.promos.map((p) =>
                p.code === payload.promoCode
                  ? { ...p, usedCount: p.usedCount + 1 }
                  : p
              )
            : prev.promos,
        };
      });
    },
    [activeTableCode, orderMode]
  );

  // Promo & settings handlers
  const handleTogglePromo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      promos: prev.promos.map((p) =>
        p.id === id ? { ...p, active: !p.active } : p
      ),
    }));
  }, []);

  const handleAddPromo = useCallback((promo: PromoItem) => {
    setState((prev) => ({
      ...prev,
      promos: [promo, ...prev.promos],
    }));
  }, []);

  const handleDeletePromo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      promos: prev.promos.filter((p) => p.id !== id),
    }));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<OutletSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleResetSystem = useCallback(
    (resetProfile: boolean) => {
      const nextSettings = resetProfile ? INITIAL_SETTINGS : state.settings;
      const fresh = getFreshSystemState(nextSettings);
      setState(fresh);
      setActiveTableCode('01');
      setOrderMode('dinein');
      setResetVersion((v) => v + 1);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore storage error
      }
    },
    [state.settings]
  );

  const handleLoadDemoData = useCallback(() => {
    const demo = getDefaultState();
    setState(demo);
    setActiveTableCode('12');
    setOrderMode('dinein');
    setResetVersion((v) => v + 1);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
    } catch {
      // Ignore storage error
    }
  }, []);

  if (appView === 'customer') {
    return (
      <CustomerPortal
        menu={state.menu}
        tables={state.tables}
        promos={state.promos}
        orders={state.orders}
        settings={state.settings}
        activeTableCode={activeTableCode}
        orderMode={orderMode}
        cart={state.cart}
        lastOrderId={state.lastOrderId}
        onChangeTable={setActiveTableCode}
        onChangeMode={setOrderMode}
        onAddToCart={handleAddToCart}
        onUpdateCartQty={handleUpdateCartQty}
        onRemoveCartItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onBackToOwner={() => setAppView('owner')}
        onDismissTracker={() => setState((prev) => ({ ...prev, lastOrderId: null }))}
      />
    );
  }

  const meta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      <OwnerSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        activeQueueCount={activeQueueCount}
        settings={state.settings}
        onOpenCustomerPortal={() => setAppView('customer')}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-surface border-b border-outline-variant px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[10px] border border-outline-variant bg-surface-lowest text-on-surface shrink-0"
            >
              <Menu size={18} />
            </button>
            <div className="flex flex-col gap-0.5 min-w-0">
              <h1 className="font-display text-lg sm:text-[22px] font-bold text-on-surface truncate">
                {meta.title}
              </h1>
              <p className="text-xs text-on-surface-variant truncate">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs font-semibold text-secondary whitespace-nowrap">
              <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
              <span>Sinkron Real-time</span>
            </span>

            <button
              type="button"
              onClick={() => setAppView('customer')}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-[10px] bg-surface-lowest border border-outline-variant text-on-surface text-xs sm:text-sm font-semibold hover:bg-surface-container transition-colors whitespace-nowrap shrink-0"
            >
              <Smartphone size={15} strokeWidth={2} className="text-primary" aria-hidden="true" />
              <span>Tampilan Customer</span>
            </button>

            <button
              type="button"
              onClick={() => setAddMenuOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-[10px] bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:bg-primary-container transition-colors whitespace-nowrap shrink-0"
            >
              <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Tambah Menu</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full">
          {activeSection === 'ringkasan' && (
            <OverviewView
              orders={state.orders}
              tables={state.tables}
              menu={state.menu}
              onNavigate={setActiveSection}
              onAdvanceOrder={handleAdvanceOrder}
            />
          )}

          {activeSection === 'antrean' && (
            <KitchenQueueView
              orders={state.orders}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          )}

          {activeSection === 'menu' && (
            <MenuStockView
              menu={state.menu}
              onToggleAvailability={handleToggleAvailability}
              onDeleteMenu={handleDeleteMenu}
              onUpdatePrice={handleUpdateMenuPrice}
              onOpenAddMenu={() => setAddMenuOpen(true)}
            />
          )}

          {activeSection === 'meja' && (
            <TablesQrView
              key={resetVersion}
              tables={state.tables}
              outletName={state.settings.outletName}
              onAddTables={handleAddTables}
              onToggleTableActive={handleToggleTableActive}
              onDeleteTable={handleDeleteTable}
              onOpenCustomerForTable={handleOpenCustomerForTable}
              onClearTableOccupancy={handleClearTableOccupancy}
            />
          )}

          {activeSection === 'promo' && (
            <PromosView
              promos={state.promos}
              onTogglePromo={handleTogglePromo}
              onAddPromo={handleAddPromo}
              onDeletePromo={handleDeletePromo}
            />
          )}

          {activeSection === 'laporan' && <ReportsView orders={state.orders} />}

          {activeSection === 'pengaturan' && (
            <SettingsView
              settings={state.settings}
              onUpdateSettings={handleUpdateSettings}
              onResetSystem={handleResetSystem}
              onLoadDemoData={handleLoadDemoData}
            />
          )}
        </main>
      </div>

      <AddMenuModal
        open={addMenuOpen}
        onClose={() => setAddMenuOpen(false)}
        onSave={handleAddMenu}
      />
    </div>
  );
}
