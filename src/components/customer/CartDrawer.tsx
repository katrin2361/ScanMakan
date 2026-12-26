import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import {
  CartItem,
  OrderMode,
  OutletSettings,
  PaymentMethod,
  PromoItem,
} from '../../types';
import { formatRp } from '../../utils/format';
import { FoodImage } from '../FoodImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  orderMode: OrderMode;
  tableLabel: string;
  promos: PromoItem[];
  settings: OutletSettings;
  submitting?: boolean;
  orderError?: string | null;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    discount: number;
    subtotal: number;
    tax: number;
    total: number;
  }) => Promise<boolean>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  orderMode,
  tableLabel,
  promos,
  settings,
  submitting = false,
  orderError = null,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const addonSum = item.addons.reduce((a, b) => a + b.priceAdd, 0);
        return sum + (item.basePrice + item.variantPrice + addonSum) * item.qty;
      }, 0),
    [items]
  );

  const appliedPromo = useMemo(
    () => promos.find((p) => p.code === appliedPromoCode && p.active) ?? null,
    [promos, appliedPromoCode]
  );

  const discount = useMemo(() => {
    if (!appliedPromo || subtotal < appliedPromo.minOrder) return 0;
    return appliedPromo.type === 'percent'
      ? Math.round((subtotal * appliedPromo.value) / 100)
      : Math.min(subtotal, appliedPromo.value);
  }, [appliedPromo, subtotal]);

  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = settings.taxEnabled ? Math.round((taxableAmount * settings.taxRate) / 100) : 0;
  const total = taxableAmount + tax;

  if (!open) return null;

  const handleApplyPromo = () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    const found = promos.find((p) => p.code === clean && p.active);
    if (!found) {
      setAppliedPromoCode(null);
      setPromoMessage({ text: 'Kode promo tidak ditemukan atau tidak aktif.', ok: false });
      return;
    }
    if (subtotal < found.minOrder) {
      setAppliedPromoCode(null);
      setPromoMessage({
        text: `Minimal pesanan ${formatRp(found.minOrder)} untuk kode ${found.code}.`,
        ok: false,
      });
      return;
    }
    setAppliedPromoCode(found.code);
    setPromoMessage({ text: `Promo ${found.code} berhasil diterapkan.`, ok: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;
    const ok = await onPlaceOrder({
      customerName: customerName.trim() || 'Tamu',
      paymentMethod,
      promoCode: discount > 0 && appliedPromo ? appliedPromo.code : undefined,
      discount,
      subtotal,
      tax,
      total,
    });
    if (ok) {
      setCustomerName('');
      setPromoInput('');
      setAppliedPromoCode(null);
      setPromoMessage(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
    >
      <div
        className="bg-surface-lowest border border-outline-variant rounded-t-[24px] sm:rounded-[20px] w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-outline-variant mx-auto mt-2.5" />
        <header className="px-5 py-4 border-b border-outline-variant flex items-center justify-between gap-3">
          <div>
            <h2 id="cart-drawer-title" className="font-display text-lg font-bold text-on-surface">
              Keranjang Pesanan
            </h2>
            <p className="text-xs text-on-surface-variant">
              {orderMode === 'dinein' ? `Dine-in · ${tableLabel}` : 'Takeaway · Bawa Pulang'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-high"
          >
            <X size={18} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-2">
            <p className="font-display text-base font-semibold text-on-surface">
              Keranjang masih kosong
            </p>
            <p className="text-xs text-on-surface-variant">
              Pilih menu favorit Anda untuk mulai memesan dari {tableLabel}.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 px-4 py-2 rounded-[10px] bg-primary text-on-primary text-xs font-semibold"
            >
              Pilih Menu
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
              {/* Items */}
              <ul className="flex flex-col divide-y divide-outline-variant/60">
                {items.map((item) => {
                  const addonSum = item.addons.reduce((a, b) => a + b.priceAdd, 0);
                  const unitPrice = item.basePrice + item.variantPrice + addonSum;
                  return (
                    <li key={item.cartKey} className="py-3 first:pt-0 flex items-start gap-3">
                      <FoodImage
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 rounded-[10px] object-cover shrink-0"
                        iconSize={18}
                      />
                      <div className="flex-1 min-w-0 flex flex-col gap-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-on-surface leading-snug">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.cartKey)}
                            aria-label={`Hapus ${item.name}`}
                            className="text-on-surface-variant hover:text-error p-0.5 shrink-0"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <p className="text-xs text-on-surface-variant">
                          {item.variantLabel}
                          {item.spiceLevel ? ` · ${item.spiceLevel}` : ''}
                        </p>
                        {item.addons.length > 0 && (
                          <p className="text-xs text-on-surface-variant">
                            + {item.addons.map((a) => a.label).join(', ')}
                          </p>
                        )}
                        {item.note && (
                          <p className="text-xs text-warning font-medium">
                            Catatan: {item.note}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1.5">
                          <span className="text-sm font-semibold text-primary tabular-nums">
                            {formatRp(unitPrice * item.qty)}
                          </span>
                          <div className="flex items-center gap-1.5 bg-surface-container border border-outline-variant rounded-[8px] p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartKey, -1)}
                              aria-label="Kurangi jumlah"
                              className="w-7 h-7 rounded-[6px] bg-surface-lowest flex items-center justify-center text-on-surface hover:bg-surface-high"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-5 text-center text-xs font-semibold tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.cartKey, 1)}
                              aria-label="Tambah jumlah"
                              className="w-7 h-7 rounded-[6px] bg-surface-lowest flex items-center justify-center text-on-surface hover:bg-surface-high"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Customer Name */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant/60">
                <label htmlFor="cust-name" className="text-xs font-semibold text-on-surface">
                  Nama Pemesan
                </label>
                <input
                  id="cust-name"
                  type="text"
                  placeholder="Nama panggilan Anda (opsional)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              {/* Payment Method */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-on-surface">Metode Pembayaran</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['QRIS', 'Tunai di Outlet'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2.5 px-3 rounded-[10px] text-xs font-semibold border transition-colors ${
                        paymentMethod === method
                          ? 'border-primary bg-surface-low text-primary'
                          : 'border-outline-variant bg-surface-lowest text-on-surface-variant hover:bg-surface-low'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>

                {paymentMethod === 'QRIS' && (
                  <div className="mt-1 bg-surface-low border border-outline-variant rounded-xl p-3.5 flex flex-col items-center gap-2 text-center">
                    {settings.qrisImage ? (
                      <>
                        <p className="text-xs font-semibold text-on-surface">
                          Scan QRIS {settings.outletName}
                        </p>
                        <div className="bg-white p-2.5 rounded-xl border border-outline-variant">
                          <img
                            src={settings.qrisImage}
                            alt={`QRIS pembayaran ${settings.outletName}`}
                            className="w-44 h-44 object-contain"
                          />
                        </div>
                        <p className="text-[11px] text-on-surface-variant">
                          A/N {settings.ownerName} · Nominal{' '}
                          <strong className="text-primary tabular-nums">{formatRp(total)}</strong>
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        Gambar QRIS belum diunggah oleh pemilik usaha. Silakan bayar langsung di
                        kasir atau pilih <strong>Tunai di Outlet</strong>.
                      </p>
                    )}
                  </div>
                )}

                {paymentMethod === 'Tunai di Outlet' && (
                  <p className="text-[11px] text-on-surface-variant bg-surface-low border border-outline-variant/70 rounded-[10px] px-3 py-2">
                    Silakan lakukan pembayaran tunai langsung di kasir outlet setelah pesanan
                    dikonfirmasi.
                  </p>
                )}
              </div>

              {/* Promo Code */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="promo-apply" className="text-xs font-semibold text-on-surface">
                  Kode Promo
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center bg-surface border border-outline-variant rounded-[10px] px-3">
                    <Tag size={14} className="text-on-surface-variant mr-2 shrink-0" />
                    <input
                      id="promo-apply"
                      type="text"
                      placeholder="Mis: MINANG10"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      className="w-full py-2 bg-transparent font-mono text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-3.5 py-2 rounded-[10px] bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-high whitespace-nowrap"
                  >
                    Pakai
                  </button>
                </div>
                {promoMessage && (
                  <p
                    className={`text-xs font-medium flex items-center gap-1 ${
                      promoMessage.ok ? 'text-secondary' : 'text-error'
                    }`}
                  >
                    {promoMessage.ok && <Check size={13} />}
                    <span>{promoMessage.text}</span>
                  </p>
                )}
              </div>

              {/* Summary */}
              <div className="bg-surface-low border border-outline-variant rounded-xl p-3.5 flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium">{formatRp(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between text-secondary">
                    <span>Diskon ({appliedPromo?.code})</span>
                    <span className="tabular-nums font-semibold">-{formatRp(discount)}</span>
                  </div>
                )}
                {settings.taxEnabled && (
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span>Pajak Restoran ({settings.taxRate}%)</span>
                    <span className="tabular-nums font-medium">{formatRp(tax)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm font-bold text-on-surface pt-2 mt-1 border-t border-outline-variant/60">
                  <span>Total Bayar</span>
                  <span className="tabular-nums text-primary">{formatRp(total)}</span>
                </div>
              </div>
            </div>

            <footer className="px-5 py-3.5 border-t border-outline-variant bg-surface-lowest flex flex-col gap-2">
              {orderError && (
                <p className="text-xs font-medium text-error text-center bg-error-container/50 rounded-lg px-3 py-2">
                  {orderError}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors tabular-nums disabled:opacity-60"
              >
                {submitting
                  ? 'Mengirim pesanan ke dapur...'
                  : `Kirim Pesanan ke Dapur · ${formatRp(total)}`}
              </button>
            </footer>
          </form>
        )}
      </div>
    </div>
  );
};
