import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  Monitor,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Smartphone,
  Utensils,
} from 'lucide-react';
import {
  CartItem,
  MenuCategory,
  MenuItem,
  Order,
  OrderMode,
  OutletSettings,
  PaymentMethod,
  PromoItem,
  TableItem,
} from '../../types';
import { formatRp, formatTimeId } from '../../utils/format';
import { FoodImage } from '../FoodImage';
import { CartDrawer } from './CartDrawer';
import { MenuDetailView } from './MenuDetailView';

interface CustomerPortalProps {
  menu: MenuItem[];
  tables: TableItem[];
  promos: PromoItem[];
  trackedOrder: Order | null;
  settings: OutletSettings;
  activeTableCode: string;
  orderMode: OrderMode;
  cart: CartItem[];
  submittingOrder?: boolean;
  orderError?: string | null;
  onChangeTable: (code: string) => void;
  onChangeMode: (mode: OrderMode) => void;
  onAddToCart: (item: CartItem) => void;
  onUpdateCartQty: (cartKey: string, delta: number) => void;
  onRemoveCartItem: (cartKey: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    discount: number;
    subtotal: number;
    tax: number;
    total: number;
  }) => Promise<boolean>;
  onBackToOwner: () => void;
  onDismissTracker: () => void;
}

const ORDER_STEPS: Array<{ key: Order['status']; label: string }> = [
  { key: 'baru', label: 'Diterima' },
  { key: 'diproses', label: 'Dimasak' },
  { key: 'siap', label: 'Siap' },
  { key: 'selesai', label: 'Selesai' },
];

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  menu,
  tables,
  promos,
  trackedOrder,
  settings,
  activeTableCode,
  orderMode,
  cart,
  submittingOrder = false,
  orderError = null,
  onChangeTable,
  onChangeMode,
  onAddToCart,
  onUpdateCartQty,
  onRemoveCartItem,
  onPlaceOrder,
  onBackToOwner,
  onDismissTracker,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'semua' | MenuCategory>('semua');
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [expandedLayout, setExpandedLayout] = useState(false);
  const [showTracker, setShowTracker] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const activeTable = tables.find((t) => t.code === activeTableCode);
  const tableLabel =
    orderMode === 'takeaway'
      ? 'Takeaway'
      : activeTable?.name ?? `Meja ${activeTableCode}`;

  const featuredItems = useMemo(
    () => menu.filter((m) => m.featured && m.available),
    [menu]
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return menu.filter((item) => {
      const catMatch = activeCategory === 'semua' || item.category === activeCategory;
      const nameMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.shortMeta.toLowerCase().includes(q);
      return catMatch && nameMatch;
    });
  }, [menu, activeCategory, searchQuery]);

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const cartTotal = cart.reduce((sum, i) => {
    const addonSum = i.addons.reduce((a, b) => a + b.priceAdd, 0);
    return sum + (i.basePrice + i.variantPrice + addonSum) * i.qty;
  }, 0);

  const showQuickToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1800);
  };

  const handleQuickAdd = (item: MenuItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!item.available) return;
    const defaultVariant = item.variants[0] ?? {
      id: 'reguler',
      label: 'Porsi Reguler',
      priceAdd: 0,
    };
    const defaultSpice = item.spiceLevels[0] ?? '';
    const cartKey = `${item.id}|${defaultVariant.id}|${defaultSpice}||`;
    onAddToCart({
      cartKey,
      menuId: item.id,
      name: item.name,
      basePrice: item.price,
      image: item.image,
      variantLabel: defaultVariant.label,
      variantPrice: defaultVariant.priceAdd,
      spiceLevel: defaultSpice || undefined,
      addons: [],
      note: '',
      qty: 1,
    });
    showQuickToast(`${item.shortName} ditambahkan`);
  };

  const selectedItem = menu.find((m) => m.id === selectedMenuId) ?? null;

  const containerWidth = expandedLayout ? 'max-w-5xl' : 'max-w-[390px]';

  return (
    <div className="min-h-screen bg-surface-container/70 flex flex-col">
      {/* Subtle Desktop Preview Switcher Bar */}
      <div className="hidden md:flex items-center justify-between gap-4 px-6 py-2.5 bg-surface-lowest border-b border-outline-variant">
        <button
          type="button"
          onClick={onBackToOwner}
          className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface hover:text-primary transition-colors whitespace-nowrap"
        >
          <ArrowLeft size={15} />
          <span>Kembali ke Dashboard Pemilik</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-on-surface-variant font-medium">Simulasi QR:</span>
            <select
              aria-label="Pilih meja simulasi QR"
              value={activeTableCode}
              onChange={(e) => onChangeTable(e.target.value)}
              disabled={tables.length === 0}
              className="rounded-[8px] border border-outline-variant bg-surface px-2.5 py-1 font-mono text-xs text-on-surface disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {tables.length === 0 ? (
                <option value={activeTableCode}>Belum ada meja</option>
              ) : (
                tables.map((t) => (
                  <option key={t.id} value={t.code}>
                    {t.name} ({t.area}){!t.active ? ' — Nonaktif' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-0.5 p-0.5 rounded-[8px] bg-surface-container border border-outline-variant/60">
            <button
              type="button"
              onClick={() => setExpandedLayout(false)}
              title="Tampilan Ponsel (390px)"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-semibold transition-colors ${
                !expandedLayout
                  ? 'bg-surface-lowest text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Smartphone size={13} />
              <span>Ponsel</span>
            </button>
            <button
              type="button"
              onClick={() => setExpandedLayout(true)}
              title="Tampilan Lebar"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-semibold transition-colors ${
                expandedLayout
                  ? 'bg-surface-lowest text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Monitor size={13} />
              <span>Lebar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Portal Canvas */}
      <div className="flex-1 flex flex-col">
        {selectedItem ? (
          <MenuDetailView
            item={selectedItem}
            outletName={settings.outletName}
            tableLabel={tableLabel}
            expanded={expandedLayout}
            onBack={() => setSelectedMenuId(null)}
            onAddToCart={(cartItem) => {
              onAddToCart(cartItem);
              setSelectedMenuId(null);
              showQuickToast(`${cartItem.qty}x ${selectedItem.shortName} masuk keranjang`);
            }}
          />
        ) : (
          <div
            className={`${containerWidth} mx-auto w-full min-h-full bg-surface flex flex-col pb-28 ${
              expandedLayout
                ? 'border-x border-outline-variant/60'
                : 'md:shadow-sm md:border-x md:border-outline-variant/50'
            }`}
          >
            {/* Sticky Header: Outlet + Scan Meja + Mode Dine-in/Takeaway */}
            <header className="sticky top-0 z-20 bg-surface border-b border-outline-variant px-4 py-3 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={onBackToOwner}
                      className="md:hidden text-primary font-semibold hover:underline"
                    >
                      Dashboard
                    </button>
                    <span className="md:hidden text-on-surface-variant">·</span>
                    <span className="font-semibold text-primary">{settings.brandName}</span>
                    <span className="text-on-surface-variant">· Buka {settings.openHours}</span>
                  </div>
                  <h1 className="font-display text-lg font-bold text-on-surface truncate">
                    {settings.outletName}
                  </h1>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-surface-container border border-outline-variant shrink-0">
                  <QrCode size={15} className="text-primary" aria-hidden="true" />
                  <span className="font-mono text-xs font-medium text-on-surface tabular-nums whitespace-nowrap">
                    {tableLabel}
                  </span>
                </div>
              </div>

              {/* Segmented Mode Toggle */}
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-surface-container"
                role="group"
                aria-label="Mode Pemesanan"
              >
                <button
                  type="button"
                  onClick={() => onChangeMode('dinein')}
                  className={`py-2 px-3 rounded-[7px] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                    orderMode === 'dinein'
                      ? 'bg-surface-lowest text-on-surface shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Utensils
                    size={14}
                    className={orderMode === 'dinein' ? 'text-primary' : ''}
                    aria-hidden="true"
                  />
                  <span>Dine-in</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('takeaway')}
                  className={`py-2 px-3 rounded-[7px] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                    orderMode === 'takeaway'
                      ? 'bg-surface-lowest text-on-surface shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <ShoppingBag
                    size={14}
                    className={orderMode === 'takeaway' ? 'text-primary' : ''}
                    aria-hidden="true"
                  />
                  <span>Takeaway</span>
                </button>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 px-4 py-4 flex flex-col gap-6">
              {/* Inactive Table Notice */}
              {activeTable && !activeTable.active && orderMode === 'dinein' && (
                <div className="bg-error-container text-on-error-container border border-error/30 rounded-xl p-3 text-xs font-medium">
                  QR {activeTable.name} sedang dinonaktifkan sementara oleh pengelola. Silakan pilih mode Takeaway atau meja lain.
                </div>
              )}

              {/* Active Order Tracker Banner */}
              {trackedOrder && (
                <section
                  className="bg-surface-lowest border border-outline-variant rounded-2xl p-3.5 flex flex-col gap-2.5"
                  aria-label="Status Pesanan Aktif"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {trackedOrder.status === 'selesai' ? (
                        <CheckCircle2 size={16} className="text-secondary shrink-0" />
                      ) : (
                        <ChefHat size={16} className="text-primary shrink-0" />
                      )}
                      <span className="font-mono text-xs font-semibold text-on-surface tabular-nums">
                        {trackedOrder.id}
                      </span>
                      <span className="text-xs text-on-surface-variant truncate">
                        · {formatTimeId(trackedOrder.createdAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTracker((s) => !s)}
                      className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                    >
                      {showTracker ? 'Tutup' : 'Lacak'}
                    </button>
                  </div>

                  {/* Step Indicator */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {ORDER_STEPS.map((step, idx) => {
                      const currentIdx = ORDER_STEPS.findIndex(
                        (s) => s.key === trackedOrder.status
                      );
                      const done = idx <= currentIdx;
                      return (
                        <div key={step.key} className="flex flex-col gap-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              done ? 'bg-primary' : 'bg-surface-high'
                            }`}
                          />
                          <span
                            className={`text-[11px] font-semibold text-center ${
                              done ? 'text-on-surface' : 'text-on-surface-variant'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {showTracker && (
                    <div className="pt-2 border-t border-outline-variant/60 flex flex-col gap-1.5 text-xs">
                      {trackedOrder.items.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between text-on-surface-variant">
                          <span>
                            {it.qty}x {it.name}
                          </span>
                          <span className="tabular-nums">{formatRp(it.unitTotal * it.qty)}</span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between pt-1.5 font-semibold text-on-surface">
                        <span>Total ({trackedOrder.paymentMethod})</span>
                        <span className="tabular-nums text-primary">{formatRp(trackedOrder.total)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={onDismissTracker}
                        className="self-end text-[11px] font-semibold text-on-surface-variant hover:text-error pt-1"
                      >
                        Sembunyikan kartu
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* Searchbar + Category Filter */}
              <section className="flex flex-col gap-3" aria-label="Pencarian dan Kategori Menu">
                <div className="relative flex items-center bg-surface-lowest border border-outline-variant rounded-[10px] px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/35 focus-within:border-primary">
                  <Search size={17} className="text-on-surface-variant mr-2 shrink-0" aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Cari menu"
                    placeholder="Cari rendang, ayam pop, atau minuman..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                  />
                </div>

                <div
                  className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
                  role="tablist"
                  aria-label="Kategori Menu"
                >
                  {(
                    [
                      { id: 'semua', label: 'Semua' },
                      { id: 'lauk', label: 'Lauk Utama' },
                      { id: 'minuman', label: 'Minuman' },
                      { id: 'sayur', label: 'Sayur & Sambal' },
                    ] as const
                  ).map((cat) => {
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-low'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Featured Best Seller Strip */}
              {featuredItems.length > 0 && activeCategory === 'semua' && !searchQuery && (
                <section className="flex flex-col gap-3" aria-label="Menu Andalan">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-on-surface">
                      Paling Laris Hari Ini
                    </h2>
                    <span className="text-xs font-semibold text-primary">Pilihan Pengunjung</span>
                  </div>

                  <div
                    className={
                      expandedLayout
                        ? 'grid grid-cols-2 sm:grid-cols-3 gap-3.5'
                        : 'flex gap-3 overflow-x-auto no-scrollbar pb-1'
                    }
                  >
                    {featuredItems.map((item) => (
                      <article
                        key={item.id}
                        onClick={() => setSelectedMenuId(item.id)}
                        className={`${
                          expandedLayout ? 'w-full' : 'shrink-0 w-44'
                        } bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden flex flex-col cursor-pointer hover:border-primary/60 transition-colors`}
                      >
                        <div className="relative">
                          <FoodImage
                            src={item.image}
                            alt={item.name}
                            className={`w-full object-cover ${expandedLayout ? 'h-36' : 'h-28'}`}
                            iconSize={28}
                          />
                        </div>
                        <div className="p-3 flex flex-col gap-2 flex-1 justify-between">
                          <div>
                            <p className="text-[11px] font-semibold text-warning mb-0.5">
                              {item.tags[0] ?? 'Favorit'}
                            </p>
                            <h3 className="font-display text-sm font-semibold text-on-surface leading-snug">
                              {item.shortName}
                            </h3>
                            <p className="text-xs text-on-surface-variant">{item.shortMeta}</p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-sm font-semibold text-primary tabular-nums">
                              {formatRp(item.price)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah ${item.shortName}`}
                              onClick={(e) => handleQuickAdd(item, e)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container border border-outline-variant text-primary hover:bg-primary hover:text-on-primary hover:border-primary transition-colors"
                            >
                              <Plus size={16} strokeWidth={2.2} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* Vertical Menu List */}
              <section className="flex flex-col gap-3" aria-label="Daftar Menu">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-on-surface">
                    Daftar Menu
                  </h2>
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    {filteredMenu.length} menu
                  </span>
                </div>

                {filteredMenu.length === 0 ? (
                  <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-8 text-center flex flex-col items-center gap-2">
                    <Clock size={24} className="text-on-surface-variant" />
                    <p className="text-sm font-semibold text-on-surface">
                      Menu tidak ditemukan
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Coba kata kunci lain atau pilih kategori Semua.
                    </p>
                  </div>
                ) : (
                  <div
                    className={
                      expandedLayout
                        ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
                        : 'flex flex-col gap-3'
                    }
                  >
                    {filteredMenu.map((item) => (
                      <article
                        key={item.id}
                        onClick={() => item.available && setSelectedMenuId(item.id)}
                        className={`border border-outline-variant rounded-2xl p-3 flex items-center gap-3 transition-colors ${
                          item.available
                            ? 'bg-surface-lowest cursor-pointer hover:border-primary/60'
                            : 'bg-surface-low opacity-75'
                        }`}
                      >
                        <FoodImage
                          src={item.image}
                          alt={item.name}
                          className="w-20 h-20 rounded-[12px] object-cover shrink-0"
                          iconSize={24}
                        />
                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                          <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-semibold">
                            {!item.available ? (
                              <span className="text-error">Habis</span>
                            ) : item.tags.length > 0 ? (
                              item.tags.map((tag, idx) => (
                                <React.Fragment key={tag}>
                                  {idx > 0 && (
                                    <span className="text-outline" aria-hidden="true">·</span>
                                  )}
                                  <span
                                    className={
                                      tag === 'Best Seller'
                                        ? 'text-warning'
                                        : tag === 'Pedas'
                                        ? 'text-error'
                                        : tag === 'Favorit'
                                        ? 'text-secondary'
                                        : 'text-on-surface-variant'
                                    }
                                  >
                                    {tag}
                                  </span>
                                </React.Fragment>
                              ))
                            ) : (
                              <span className="text-secondary">Tersedia</span>
                            )}
                          </div>

                          <h3 className="font-display text-[15px] font-semibold text-on-surface leading-snug truncate">
                            {item.name}
                          </h3>
                          <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span
                              className={`text-sm font-semibold tabular-nums ${
                                item.available ? 'text-primary' : 'text-on-surface-variant'
                              }`}
                            >
                              {formatRp(item.price)}
                            </span>
                            {item.available ? (
                              <button
                                type="button"
                                onClick={(e) => handleQuickAdd(item, e)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors whitespace-nowrap"
                              >
                                + Tambah
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled
                                className="inline-flex items-center px-3 py-1.5 rounded-full bg-surface-high text-on-surface-variant text-xs font-semibold cursor-not-allowed whitespace-nowrap"
                              >
                                Stok Habis
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </main>

            {/* Quick Added Toast */}
            {toast && (
              <div
                role="status"
                className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-semibold shadow-md whitespace-nowrap"
              >
                {toast}
              </div>
            )}

            {/* Floating Bottom Cart Bar */}
            <div
              className={`fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] ${
                expandedLayout ? 'max-w-[440px]' : 'max-w-[358px]'
              } z-30`}
            >
              <div className="bg-inverse-surface text-inverse-on-surface rounded-full px-4 py-2.5 shadow-lg flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full bg-surface-variant text-on-surface text-xs font-semibold tabular-nums shrink-0">
                    {cartCount}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] opacity-80 leading-tight">Total Keranjang</span>
                    <span className="text-sm font-semibold tabular-nums leading-tight truncate">
                      {formatRp(cartTotal)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Lihat Keranjang</span>
                  <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        orderMode={orderMode}
        tableLabel={tableLabel}
        promos={promos}
        settings={settings}
        submitting={submittingOrder}
        orderError={orderError}
        onClose={() => setCartOpen(false)}
        onUpdateQty={onUpdateCartQty}
        onRemoveItem={onRemoveCartItem}
        onPlaceOrder={async (payload) => {
          const ok = await onPlaceOrder(payload);
          if (ok) {
            setCartOpen(false);
            setShowTracker(true);
            showQuickToast('Pesanan berhasil dikirim ke dapur');
          }
          return ok;
        }}
      />
    </div>
  );
};
