import React, { useMemo, useState } from 'react';
import { ArrowLeft, Info, Minus, Plus, QrCode } from 'lucide-react';
import { AddonOption, CartItem, MenuItem } from '../../types';
import { formatRp } from '../../utils/format';
import { FoodImage } from '../FoodImage';

interface MenuDetailViewProps {
  item: MenuItem;
  outletName: string;
  tableLabel: string;
  expanded: boolean;
  onBack: () => void;
  onAddToCart: (cartItem: CartItem) => void;
}

export const MenuDetailView: React.FC<MenuDetailViewProps> = ({
  item,
  outletName,
  tableLabel,
  expanded,
  onBack,
  onAddToCart,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    item.variants[0]?.id ?? 'default'
  );
  const [selectedSpice, setSelectedSpice] = useState<string>(
    item.spiceLevels[0] ?? ''
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  const selectedVariant =
    item.variants.find((v) => v.id === selectedVariantId) ??
    item.variants[0] ?? { id: 'default', label: 'Porsi Reguler', priceAdd: 0 };

  const selectedAddons: AddonOption[] = useMemo(
    () => item.addons.filter((a) => selectedAddonIds.includes(a.id)),
    [item.addons, selectedAddonIds]
  );

  const addonTotal = selectedAddons.reduce((sum, a) => sum + a.priceAdd, 0);
  const unitTotal = item.price + selectedVariant.priceAdd + addonTotal;
  const grandTotal = unitTotal * qty;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const appendNote = (text: string) => {
    setNote((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return text;
      if (trimmed.toLowerCase().includes(text.toLowerCase())) return prev;
      return `${trimmed}, ${text}`;
    });
  };

  const handleConfirm = () => {
    const addonKey = [...selectedAddonIds].sort().join(',');
    const cartKey = `${item.id}|${selectedVariant.id}|${selectedSpice}|${addonKey}|${note.trim()}`;
    onAddToCart({
      cartKey,
      menuId: item.id,
      name: item.name,
      basePrice: item.price,
      image: item.image,
      variantLabel: selectedVariant.label,
      variantPrice: selectedVariant.priceAdd,
      spiceLevel: selectedSpice || undefined,
      addons: selectedAddons,
      note: note.trim(),
      qty,
    });
  };

  const containerWidth = expanded ? 'max-w-4xl' : 'max-w-[390px]';

  return (
    <div
      className={`${containerWidth} mx-auto w-full min-h-full bg-surface flex flex-col pb-24 ${
        expanded ? 'border-x border-outline-variant/60' : 'shadow-sm border-x border-outline-variant/50'
      }`}
    >
      {/* Contextual Header */}
      <header className="sticky top-0 z-20 bg-surface border-b border-outline-variant px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke katalog menu"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-high transition-colors shrink-0"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex flex-col min-w-0">
            <h1 className="font-display text-base font-semibold text-on-surface truncate">
              Detail &amp; Kustomisasi
            </h1>
            <span className="text-xs text-on-surface-variant truncate">{outletName}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-surface-container border border-outline-variant shrink-0">
          <QrCode size={14} className="text-primary" aria-hidden="true" />
          <span className="font-mono text-xs font-medium text-on-surface tabular-nums whitespace-nowrap">
            {tableLabel}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col gap-4">
        {/* Hero Media & Overview */}
        <section className={`flex flex-col ${expanded ? 'md:grid md:grid-cols-12 md:bg-surface-lowest md:border-b md:border-outline-variant' : ''}`}>
          <div className={expanded ? 'md:col-span-5' : ''}>
            <FoodImage
              src={item.image}
              alt={item.name}
              className={`w-full object-cover ${expanded ? 'h-56 md:h-full' : 'h-56'}`}
              iconSize={40}
            />
          </div>

          <div
            className={`px-4 pt-4 pb-4 bg-surface-lowest border-b border-outline-variant flex flex-col justify-center gap-2.5 ${
              expanded ? 'md:col-span-7 md:border-b-0 md:p-6' : ''
            }`}
          >
            <div className="flex items-center gap-2 flex-wrap text-xs font-semibold">
              {item.tags.map((tag) => (
                <span
                  key={tag}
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
              ))}
              {item.tags.length > 0 && (
                <span className="text-outline" aria-hidden="true">·</span>
              )}
              <span className={item.available ? 'text-secondary' : 'text-error'}>
                {item.available ? 'Tersedia' : 'Stok Habis'}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-[22px] leading-tight font-bold text-on-surface text-balance">
                {item.name}
              </h2>
              <span className="font-display text-lg font-bold text-primary tabular-nums shrink-0">
                {formatRp(item.price)}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-on-surface-variant">
              {item.description}
            </p>

            {item.allergen && (
              <div className="flex items-center gap-1.5 pt-1 text-on-surface-variant">
                <Info size={14} className="shrink-0" aria-hidden="true" />
                <span className="text-xs">{item.allergen}</span>
              </div>
            )}
          </div>
        </section>

        {/* Form Controls */}
        <div className={`px-4 flex flex-col gap-4 ${expanded ? 'md:grid md:grid-cols-2 md:items-start' : ''}`}>
          {/* 1. Varian / Porsi */}
          {item.variants.length > 0 && (
            <section
              className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-3"
              aria-label="Pilihan Porsi"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-on-surface">
                    Pilih Porsi / Paket
                  </h3>
                  <p className="text-xs text-on-surface-variant">Pilih salah satu varian</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-surface-variant text-on-surface-variant text-xs font-semibold">
                  Wajib
                </span>
              </div>

              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Varian Porsi">
                {item.variants.map((variant) => {
                  const active = variant.id === selectedVariant.id;
                  return (
                    <label
                      key={variant.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-[10px] border cursor-pointer transition-colors ${
                        active
                          ? 'border-primary bg-surface-low'
                          : 'border-outline-variant bg-surface-lowest hover:bg-surface-low'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="radio"
                          name="variant"
                          checked={active}
                          onChange={() => setSelectedVariantId(variant.id)}
                          className="accent-primary w-4 h-4 shrink-0"
                        />
                        <span className="text-sm text-on-surface">{variant.label}</span>
                      </span>
                      <span
                        className={`text-xs font-semibold tabular-nums shrink-0 ${
                          variant.priceAdd > 0 ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        {variant.priceAdd > 0 ? `+ ${formatRp(variant.priceAdd)}` : 'Gratis'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {/* Right column grouping on wide mode */}
          <div className="flex flex-col gap-4">
            {/* 2. Level Pedas */}
            {item.spiceLevels.length > 0 && (
              <section
                className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-3"
                aria-label="Level Pedas"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-on-surface">
                    Level Pedas
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-surface-variant text-on-surface-variant text-xs font-semibold">
                    Wajib
                  </span>
                </div>

                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Level Pedas">
                  {item.spiceLevels.map((lvl) => {
                    const active = lvl === selectedSpice;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedSpice(lvl)}
                        className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-low'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. Add-ons */}
            {item.addons.length > 0 && (
              <section
                className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-3"
                aria-label="Tambahan Lauk"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-on-surface">
                      Tambahan (Add-on)
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Opsional, bisa pilih lebih dari satu
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-on-surface-variant">Opsional</span>
                </div>

                <div className="flex flex-col gap-2">
                  {item.addons.map((addon) => {
                    const checked = selectedAddonIds.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-[10px] border cursor-pointer transition-colors ${
                          checked
                            ? 'border-primary bg-surface-low'
                            : 'border-outline-variant bg-surface-lowest hover:bg-surface-low'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon.id)}
                            className="accent-primary w-4 h-4 rounded shrink-0"
                          />
                          <span className="text-sm text-on-surface">{addon.label}</span>
                        </span>
                        <span className="text-xs font-semibold text-primary tabular-nums shrink-0">
                          + {formatRp(addon.priceAdd)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* 4. Special Notes */}
          <section
            className={`bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-3 ${
              expanded ? 'md:col-span-2' : ''
            }`}
            aria-label="Catatan Khusus"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-on-surface">
                Catatan Khusus Dapur
              </h3>
              <span className="text-xs font-semibold text-on-surface-variant">Opsional</span>
            </div>

            {item.quickNotes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.quickNotes.map((qn) => (
                  <button
                    key={qn}
                    type="button"
                    onClick={() => appendNote(qn)}
                    className="px-2.5 py-1 rounded-full bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-high transition-colors"
                  >
                    + {qn}
                  </button>
                ))}
              </div>
            )}

            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-label="Catatan khusus untuk dapur"
              placeholder="Tulis permintaan khusus (misal: kuah dipisah, catatan alergi)..."
              className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
            />
          </section>
        </div>
      </main>

      {/* Sticky Bottom Bar */}
      <div
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full ${containerWidth} z-30 bg-surface-lowest border-t border-outline-variant px-4 py-3`}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-surface-container border border-outline-variant rounded-[10px] p-1 shrink-0">
            <button
              type="button"
              aria-label="Kurangi jumlah"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="inline-flex items-center justify-center w-9 h-9 rounded-[7px] bg-surface-lowest text-on-surface hover:bg-surface-high transition-colors"
            >
              <Minus size={16} />
            </button>
            <span className="w-6 text-center text-sm font-semibold text-on-surface tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              aria-label="Tambah jumlah"
              onClick={() => setQty((q) => q + 1)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-[7px] bg-surface-lowest text-on-surface hover:bg-surface-high transition-colors"
            >
              <Plus size={16} />
            </button>
          </div>

          <button
            type="button"
            disabled={!item.available}
            onClick={handleConfirm}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors tabular-nums"
          >
            {item.available ? `Tambah · ${formatRp(grandTotal)}` : 'Stok Sedang Habis'}
          </button>
        </div>
      </div>
    </div>
  );
};
