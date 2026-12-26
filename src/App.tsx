import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { Loader2, Menu, Plus, RefreshCw, Smartphone } from 'lucide-react';
import { auth, OWNER_EMAIL } from './firebase';
import { DEFAULT_CATEGORIES, INITIAL_SETTINGS } from './data/seed';
import {
  addCategoryInDb,
  addMenuInDb,
  addPromoInDb,
  addTablesBatch,
  addTeamMemberInDb,
  approveAccessRequestInDb,
  clearTableOccupancyInDb,
  deleteCategoryInDb,
  deleteMenuInDb,
  deletePromoInDb,
  deleteTableInDb,
  incrementTableScanInDb,
  rejectAccessRequestInDb,
  removeTeamMemberInDb,
  resetSystemInFirestore,
  saveOutletSettings,
  seedDemoDataInFirestore,
  subscribeAccessRequests,
  subscribeCategories,
  subscribeMenu,
  subscribeOrders,
  subscribeOutletSettings,
  subscribeOwnAccessRequest,
  subscribeOwnAuthorization,
  subscribePromos,
  subscribeSingleOrder,
  subscribeTables,
  subscribeTeamMembers,
  submitCustomerOrder,
  toggleMenuAvailabilityInDb,
  togglePromoInDb,
  toggleTableActiveInDb,
  updateMenuPriceInDb,
  updateOrderStatusInDb,
} from './services/firestoreService';
import {
  AccessRequest,
  AppView,
  CartItem,
  CategoryItem,
  DashboardSection,
  MenuItem,
  Order,
  OrderMode,
  OrderStatus,
  OutletSettings,
  PaymentMethod,
  PromoItem,
  TableItem,
  TeamMember,
  TeamRole,
} from './types';
import { OwnerSidebar } from './components/owner/OwnerSidebar';
import { OwnerAuthGate } from './components/owner/OwnerAuthGate';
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

const CART_STORAGE_KEY = 'scanmakan_cart_v1';
const LAST_ORDER_KEY = 'scanmakan_last_order_doc_v1';

function loadCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function loadLastOrderDocId(): string | null {
  try {
    const raw = window.localStorage.getItem(LAST_ORDER_KEY);
    return raw && /^[a-zA-Z0-9_-]+$/.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

const SECTION_META: Record<DashboardSection, { title: string; subtitle: string }> = {
  ringkasan: {
    title: 'Ringkasan Operasional',
    subtitle: 'Pantau omzet, pesanan aktif, dan performa menu hari ini secara real-time',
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
    subtitle: 'Kelola titik pindai QR, kapasitas meja, dan okupansi real-time',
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
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [teamMembership, setTeamMembership] = useState<TeamMember | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [ownAccessRequest, setOwnAccessRequest] = useState<AccessRequest | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);

  const [tables, setTables] = useState<TableItem[]>([]);
  const [customCategories, setCustomCategories] = useState<CategoryItem[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [promos, setPromos] = useState<PromoItem[]>([]);
  const [settings, setSettings] = useState<OutletSettings>(INITIAL_SETTINGS);
  const [settingsLoadedFromDb, setSettingsLoadedFromDb] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const categories = useMemo<CategoryItem[]>(() => {
    const map = new Map<string, CategoryItem>();
    DEFAULT_CATEGORIES.forEach((c) => map.set(c.id, c));
    customCategories.forEach((c) => {
      if (map.has(c.id)) {
        map.set(c.id, { ...c, isDefault: true });
      } else {
        map.set(c.id, { ...c, isDefault: false });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => a.order - b.order || a.label.localeCompare(b.label)
    );
  }, [customCategories]);

  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [lastOrderDocId, setLastOrderDocId] = useState<string | null>(() => loadLastOrderDocId());
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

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
      return params.get('meja') || '01';
    } catch {
      return '01';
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

  const settingsTimerRef = useRef<number | null>(null);
  const scannedCodesRef = useRef<Set<string>>(new Set());

  const isSuperOwner = Boolean(
    user && user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase() && user.emailVerified
  );
  const isOwnerAuthenticated = isSuperOwner || Boolean(user && user.emailVerified && teamMembership);

  // Track Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Check real-time authorization for non-super-owner Google accounts
  useEffect(() => {
    if (!authReady || !user || !user.email || isSuperOwner) {
      setTeamMembership(null);
      setOwnAccessRequest(null);
      setCheckingAccess(false);
      return;
    }
    setCheckingAccess(true);
    const unsubAuth = subscribeOwnAuthorization(user.email, (member) => {
      setTeamMembership(member);
      setCheckingAccess(false);
    });
    const unsubReq = subscribeOwnAccessRequest(user.uid, (req) => {
      setOwnAccessRequest(req);
    });
    return () => {
      unsubAuth();
      unsubReq();
    };
  }, [authReady, user, isSuperOwner]);

  // Subscribe team list & pending access requests for Super Owner
  useEffect(() => {
    if (!authReady || !isSuperOwner) {
      setTeamMembers([]);
      setAccessRequests([]);
      return;
    }
    const unsubTeam = subscribeTeamMembers(setTeamMembers);
    const unsubReqs = subscribeAccessRequests(setAccessRequests);
    return () => {
      unsubTeam();
      unsubReqs();
    };
  }, [authReady, isSuperOwner]);

  // Persist cart & lastOrderDocId locally per device
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (lastOrderDocId) {
        window.localStorage.setItem(LAST_ORDER_KEY, lastOrderDocId);
      } else {
        window.localStorage.removeItem(LAST_ORDER_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [lastOrderDocId]);

  // Real-time public catalog sync (works without login for customer phones AND for owner)
  useEffect(() => {
    if (!authReady) return;
    let settledCount = 0;
    const markSettled = () => {
      settledCount += 1;
      if (settledCount >= 3) setDataLoading(false);
    };

    const unsubSettings = subscribeOutletSettings((next) => {
      if (next) {
        setSettings(next);
        setSettingsLoadedFromDb(true);
      } else {
        setSettings(INITIAL_SETTINGS);
        setSettingsLoadedFromDb(false);
      }
      markSettled();
    });

    const unsubTables = subscribeTables((list) => {
      setTables(list);
      markSettled();
    });

    const unsubCategories = subscribeCategories((list) => {
      setCustomCategories(list);
    });

    const unsubMenu = subscribeMenu((list) => {
      setMenu(list);
      markSettled();
    });

    const unsubPromos = subscribePromos(isOwnerAuthenticated, (list) => {
      setPromos(list);
    });

    return () => {
      unsubSettings();
      unsubTables();
      unsubCategories();
      unsubMenu();
      unsubPromos();
    };
  }, [authReady, isOwnerAuthenticated]);

  // Real-time orders list ONLY for verified owner dashboard
  useEffect(() => {
    if (!authReady || !isOwnerAuthenticated) {
      setOrders([]);
      return;
    }
    const unsubOrders = subscribeOrders((list) => {
      setOrders(list);
    });
    return unsubOrders;
  }, [authReady, isOwnerAuthenticated]);

  // Real-time single order tracker for customer's phone
  useEffect(() => {
    if (!lastOrderDocId) {
      setTrackedOrder(null);
      return;
    }
    const unsub = subscribeSingleOrder(lastOrderDocId, (order) => {
      setTrackedOrder(order);
    });
    return unsub;
  }, [lastOrderDocId]);

  // Increment QR scan counter once per page load when customer enters via QR URL
  useEffect(() => {
    if (appView !== 'customer' || tables.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const mejaParam = params.get('meja');
    if (!mejaParam || scannedCodesRef.current.has(mejaParam)) return;
    const tableObj = tables.find((t) => t.code === mejaParam);
    if (tableObj) {
      scannedCodesRef.current.add(mejaParam);
      void incrementTableScanInDb(tableObj);
    }
  }, [appView, tables]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(settings.darkMode));
  }, [settings.darkMode]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (settingsTimerRef.current !== null) {
        window.clearTimeout(settingsTimerRef.current);
      }
    };
  }, []);

  const activeQueueCount = orders.filter(
    (o) => o.status === 'baru' || o.status === 'diproses' || o.status === 'siap'
  ).length;

  // Table handlers
  const handleAddTables = useCallback((newTables: TableItem[]) => {
    void addTablesBatch(newTables);
  }, []);

  const handleToggleTableActive = useCallback(
    (id: number) => {
      const target = tables.find((t) => t.id === id);
      if (target) void toggleTableActiveInDb(target);
    },
    [tables]
  );

  const handleDeleteTable = useCallback(
    (id: number) => {
      const target = tables.find((t) => t.id === id);
      if (target) void deleteTableInDb(target);
    },
    [tables]
  );

  const handleClearTableOccupancy = useCallback(
    (id: number) => {
      const target = tables.find((t) => t.id === id);
      if (target) void clearTableOccupancyInDb(target);
    },
    [tables]
  );

  const handleOpenCustomerForTable = useCallback(
    (code: string, mode: OrderMode) => {
      const target = tables.find((t) => t.code === code);
      if (target) void incrementTableScanInDb(target);
      setActiveTableCode(code);
      setOrderMode(mode);
      setAppView('customer');
      window.scrollTo({ top: 0 });
    },
    [tables]
  );

  // Category handlers
  const handleAddCategory = useCallback(async (category: CategoryItem) => {
    await addCategoryInDb(category);
  }, []);

  const handleDeleteCategory = useCallback(async (id: string) => {
    await deleteCategoryInDb(id);
  }, []);

  // Menu handlers
  const handleAddMenu = useCallback((item: MenuItem) => {
    void addMenuInDb(item);
  }, []);

  const handleToggleAvailability = useCallback(
    (id: string) => {
      const target = menu.find((m) => m.id === id);
      if (target) void toggleMenuAvailabilityInDb(target);
    },
    [menu]
  );

  const handleDeleteMenu = useCallback((id: string) => {
    void deleteMenuInDb(id);
  }, []);

  const handleUpdateMenuPrice = useCallback((id: string, price: number) => {
    void updateMenuPriceInDb(id, price);
  }, []);

  // Order handlers
  const handleUpdateOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus) => {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) return;
      void updateOrderStatusInDb(targetOrder, nextStatus, tables);
    },
    [orders, tables]
  );

  const handleAdvanceOrder = useCallback(
    (orderId: string) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      const next: OrderStatus =
        order.status === 'baru'
          ? 'diproses'
          : order.status === 'diproses'
          ? 'siap'
          : 'selesai';
      void updateOrderStatusInDb(order, next, tables);
    },
    [orders, tables]
  );

  // Cart & checkout handlers
  const handleAddToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === item.cartKey);
      return existing
        ? prev.map((c) =>
            c.cartKey === item.cartKey ? { ...c, qty: c.qty + item.qty } : c
          )
        : [...prev, item];
    });
  }, []);

  const handleUpdateCartQty = useCallback((cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  }, []);

  const handleRemoveCartItem = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }, []);

  const handlePlaceOrder = useCallback(
    async (payload: {
      customerName: string;
      paymentMethod: PaymentMethod;
      promoCode?: string;
      discount: number;
      subtotal: number;
      tax: number;
      total: number;
    }): Promise<boolean> => {
      if (cart.length === 0) return false;
      setSubmittingOrder(true);
      setOrderError(null);
      try {
        const result = await submitCustomerOrder({
          cart,
          tables,
          menu,
          promos,
          settings,
          settingsLoadedFromDb,
          activeTableCode,
          orderMode,
          ...payload,
        });
        setCart([]);
        setLastOrderDocId(result.orderDocId);
        return true;
      } catch {
        setOrderError('Pesanan gagal dikirim. Periksa koneksi internet Anda dan coba lagi.');
        return false;
      } finally {
        setSubmittingOrder(false);
      }
    },
    [
      cart,
      tables,
      menu,
      promos,
      settings,
      settingsLoadedFromDb,
      activeTableCode,
      orderMode,
    ]
  );

  // Promo & settings handlers
  const handleTogglePromo = useCallback(
    (id: string) => {
      const target = promos.find((p) => p.id === id);
      if (target) void togglePromoInDb(target);
    },
    [promos]
  );

  const handleAddPromo = useCallback((promo: PromoItem) => {
    void addPromoInDb(promo);
  }, []);

  const handleDeletePromo = useCallback((id: string) => {
    void deletePromoInDb(id);
  }, []);

  const handleUpdateSettings = useCallback(
    (patch: Partial<OutletSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (isOwnerAuthenticated) {
          if (settingsTimerRef.current !== null) {
            window.clearTimeout(settingsTimerRef.current);
          }
          if ('qrisImage' in patch) {
            void saveOutletSettings(next);
          } else {
            settingsTimerRef.current = window.setTimeout(() => {
              void saveOutletSettings(next);
            }, 800);
          }
        }
        return next;
      });
    },
    [isOwnerAuthenticated]
  );

  const handleResetSystem = useCallback(
    (resetProfile: boolean) => {
      setCart([]);
      setLastOrderDocId(null);
      setTrackedOrder(null);
      setActiveTableCode('01');
      setOrderMode('dinein');
      setResetVersion((v) => v + 1);
      void resetSystemInFirestore(resetProfile, settings);
    },
    [settings]
  );

  const handleLoadDemoData = useCallback(() => {
    setActiveTableCode('12');
    setOrderMode('dinein');
    setResetVersion((v) => v + 1);
    void seedDemoDataInFirestore();
  }, []);

  const handleSignOut = useCallback(() => {
    void signOut(auth);
  }, []);

  if (!authReady || dataLoading) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center gap-3 p-4">
        <Loader2 size={28} className="text-primary animate-spin" />
        <p className="text-xs font-semibold text-on-surface-variant">
          Memuat data {settings.brandName}...
        </p>
      </div>
    );
  }

  if (appView === 'customer') {
    return (
      <CustomerPortal
        menu={menu}
        categories={categories}
        tables={tables}
        promos={promos}
        trackedOrder={trackedOrder}
        settings={settings}
        activeTableCode={activeTableCode}
        orderMode={orderMode}
        cart={cart}
        submittingOrder={submittingOrder}
        orderError={orderError}
        onChangeTable={setActiveTableCode}
        onChangeMode={setOrderMode}
        onAddToCart={handleAddToCart}
        onUpdateCartQty={handleUpdateCartQty}
        onRemoveCartItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onBackToOwner={() => setAppView('owner')}
        onDismissTracker={() => {
          setLastOrderDocId(null);
          setTrackedOrder(null);
        }}
      />
    );
  }

  if (!isOwnerAuthenticated) {
    return (
      <OwnerAuthGate
        user={user}
        outletName={settings.outletName}
        checkingAccess={checkingAccess}
        existingRequest={ownAccessRequest}
        onOpenCustomerPortal={() => setAppView('customer')}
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
        pendingRequestsCount={isSuperOwner ? accessRequests.length : 0}
        settings={settings}
        onOpenCustomerPortal={() => setAppView('customer')}
        onSignOut={handleSignOut}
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
              <span>Sinkron Cloud</span>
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
              orders={orders}
              tables={tables}
              menu={menu}
              onNavigate={setActiveSection}
              onAdvanceOrder={handleAdvanceOrder}
            />
          )}

          {activeSection === 'antrean' && (
            <KitchenQueueView
              orders={orders}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          )}

          {activeSection === 'menu' && (
            <MenuStockView
              menu={menu}
              categories={categories}
              onToggleAvailability={handleToggleAvailability}
              onDeleteMenu={handleDeleteMenu}
              onUpdatePrice={handleUpdateMenuPrice}
              onOpenAddMenu={() => setAddMenuOpen(true)}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          )}

          {activeSection === 'meja' && (
            <TablesQrView
              key={resetVersion}
              tables={tables}
              outletName={settings.outletName}
              onAddTables={handleAddTables}
              onToggleTableActive={handleToggleTableActive}
              onDeleteTable={handleDeleteTable}
              onOpenCustomerForTable={handleOpenCustomerForTable}
              onClearTableOccupancy={handleClearTableOccupancy}
            />
          )}

          {activeSection === 'promo' && (
            <PromosView
              promos={promos}
              onTogglePromo={handleTogglePromo}
              onAddPromo={handleAddPromo}
              onDeletePromo={handleDeletePromo}
            />
          )}

          {activeSection === 'laporan' && <ReportsView orders={orders} />}

          {activeSection === 'pengaturan' && (
            <SettingsView
              settings={settings}
              isSuperOwner={isSuperOwner}
              teamMembers={teamMembers}
              accessRequests={accessRequests}
              onUpdateSettings={handleUpdateSettings}
              onResetSystem={handleResetSystem}
              onLoadDemoData={handleLoadDemoData}
              onAddTeamMember={addTeamMemberInDb}
              onRemoveTeamMember={removeTeamMemberInDb}
              onApproveAccessRequest={(req: AccessRequest, role: TeamRole) =>
                approveAccessRequestInDb(req, role)
              }
              onRejectAccessRequest={rejectAccessRequestInDb}
            />
          )}
        </main>
      </div>

      <AddMenuModal
        open={addMenuOpen}
        categories={categories}
        onClose={() => setAddMenuOpen(false)}
        onSave={handleAddMenu}
        onAddCategory={handleAddCategory}
      />
    </div>
  );
}
