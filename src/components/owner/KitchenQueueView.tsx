import React, { useState } from 'react';
import { CheckCircle2, ChefHat, Clock, Utensils } from 'lucide-react';
import { Order, OrderStatus } from '../../types';
import { formatRp, formatTimeId } from '../../utils/format';

interface KitchenQueueViewProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const COLUMNS: Array<{
  status: OrderStatus;
  title: string;
  actionLabel?: string;
  nextStatus?: OrderStatus;
}> = [
  { status: 'baru', title: 'Pesanan Baru', actionLabel: 'Terima & Masak', nextStatus: 'diproses' },
  { status: 'diproses', title: 'Sedang Dimasak', actionLabel: 'Tandai Siap', nextStatus: 'siap' },
  { status: 'siap', title: 'Siap Disajikan', actionLabel: 'Selesaikan', nextStatus: 'selesai' },
  { status: 'selesai', title: 'Selesai' },
];

export const KitchenQueueView: React.FC<KitchenQueueViewProps> = ({
  orders,
  onUpdateStatus,
}) => {
  const [filterMode, setFilterMode] = useState<'semua' | 'dinein' | 'takeaway'>('semua');

  const filtered = orders.filter((o) => filterMode === 'semua' || o.mode === filterMode);

  return (
    <div className="flex flex-col gap-5">
      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-[10px] bg-surface-container w-fit">
          {(
            [
              { id: 'semua', label: 'Semua Mode' },
              { id: 'dinein', label: 'Dine-in' },
              { id: 'takeaway', label: 'Takeaway' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterMode(opt.id)}
              className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-colors whitespace-nowrap ${
                filterMode === opt.id
                  ? 'bg-surface-lowest text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-on-surface-variant tabular-nums">
          {filtered.filter((o) => o.status !== 'selesai').length} pesanan aktif ·{' '}
          {filtered.filter((o) => o.status === 'selesai').length} selesai hari ini
        </p>
      </div>

      {/* 4-Column Kitchen Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {COLUMNS.map((col) => {
          const list = filtered.filter((o) => o.status === col.status);
          return (
            <section
              key={col.status}
              className="bg-surface-low border border-outline-variant rounded-2xl p-3.5 flex flex-col gap-3"
              aria-label={col.title}
            >
              <header className="flex items-center justify-between gap-2 px-1">
                <h2 className="font-display text-sm font-semibold text-on-surface">
                  {col.title}
                </h2>
                <span className="font-mono text-xs font-semibold text-on-surface-variant tabular-nums">
                  {list.length}
                </span>
              </header>

              {list.length === 0 ? (
                <div className="py-8 px-3 text-center rounded-xl border border-dashed border-outline-variant/70 text-xs text-on-surface-variant flex flex-col items-center gap-1.5">
                  {col.status === 'selesai' ? (
                    <CheckCircle2 size={18} />
                  ) : col.status === 'diproses' ? (
                    <ChefHat size={18} />
                  ) : (
                    <Utensils size={18} />
                  )}
                  <span>Belum ada pesanan</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {list.map((order) => (
                    <article
                      key={order.id}
                      className="bg-surface-lowest border border-outline-variant rounded-xl p-3.5 flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                              {order.id}
                            </span>
                            <span className="text-xs text-on-surface-variant">·</span>
                            <span className="text-xs font-semibold text-on-surface">
                              {order.tableName}
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {order.customerName} · {order.paymentMethod}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-on-surface-variant tabular-nums shrink-0">
                          <Clock size={12} />
                          {formatTimeId(order.createdAt)}
                        </span>
                      </div>

                      <ul className="flex flex-col gap-2 border-y border-outline-variant/60 py-2.5">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="text-xs flex flex-col gap-0.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-on-surface">
                                {item.qty}x {item.name}
                              </span>
                            </div>
                            <span className="text-on-surface-variant">
                              {item.variantLabel}
                              {item.spiceLevel ? ` · ${item.spiceLevel}` : ''}
                            </span>
                            {item.addons.length > 0 && (
                              <span className="text-on-surface-variant">
                                + {item.addons.join(', ')}
                              </span>
                            )}
                            {item.note && (
                              <span className="text-warning font-medium">
                                Catatan: {item.note}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-on-surface tabular-nums">
                          {formatRp(order.total)}
                        </span>
                        {col.nextStatus && col.actionLabel && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(order.id, col.nextStatus!)}
                            className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors whitespace-nowrap ${
                              col.status === 'baru'
                                ? 'bg-primary text-on-primary hover:bg-primary-container'
                                : col.status === 'diproses'
                                ? 'bg-secondary text-on-secondary hover:opacity-90'
                                : 'bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-high'
                            }`}
                          >
                            {col.actionLabel}
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
