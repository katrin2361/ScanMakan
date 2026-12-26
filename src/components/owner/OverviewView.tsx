import React from 'react';
import {
  ArrowRight,
  ChefHat,
  QrCode,
  Receipt,
  TrendingUp,
  Users,
} from 'lucide-react';
import { HOURLY_SALES_DATA } from '../../data/seed';
import { DashboardSection, MenuItem, Order, TableItem } from '../../types';
import { formatRp, formatTimeId } from '../../utils/format';
import { FoodImage } from '../FoodImage';

interface OverviewViewProps {
  orders: Order[];
  tables: TableItem[];
  menu: MenuItem[];
  onNavigate: (section: DashboardSection) => void;
  onAdvanceOrder: (orderId: string) => void;
}

const STATUS_LABEL: Record<Order['status'], { text: string; className: string }> = {
  baru: { text: 'Baru Masuk', className: 'text-primary' },
  diproses: { text: 'Dimasak', className: 'text-warning' },
  siap: { text: 'Siap Disajikan', className: 'text-secondary' },
  selesai: { text: 'Selesai', className: 'text-on-surface-variant' },
};

export const OverviewView: React.FC<OverviewViewProps> = ({
  orders,
  tables,
  menu,
  onNavigate,
  onAdvanceOrder,
}) => {
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const activeOrders = orders.filter((o) => o.status !== 'selesai');
  const occupiedCount = tables.filter((t) => t.occupied).length;
  const totalScans = tables.reduce((sum, t) => sum + t.scans, 0);

  const maxRev = Math.max(...HOURLY_SALES_DATA.map((d) => d.revenue), 1);
  const topDishes = [...menu].sort((a, b) => b.soldToday - a.soldToday).slice(0, 4);

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
        <article className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Omzet Hari Ini</h2>
            <TrendingUp size={18} className="text-primary shrink-0" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {formatRp(totalRevenue)}
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              {orders.length > 0 ? (
                <span className="text-secondary">+14% dibanding kemarin</span>
              ) : (
                'Belum ada transaksi'
              )}
            </p>
          </div>
        </article>

        <article className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Total Pesanan</h2>
            <Receipt size={18} className="text-primary shrink-0" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {orders.length} Pesanan
            </p>
            <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
              {activeOrders.length} sedang berjalan
            </p>
          </div>
        </article>

        <article className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Meja Terisi</h2>
            <Users size={18} className="text-secondary shrink-0" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {occupiedCount} / {tables.length} Meja
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              {tables.length - occupiedCount} meja siap digunakan
            </p>
          </div>
        </article>

        <article className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Total Scan QR</h2>
            <QrCode size={18} className="text-primary shrink-0" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {totalScans} Scan
            </p>
            <p className="text-xs mt-1 text-on-surface-variant">
              {totalScans > 0 ? (
                <span className="text-secondary">89% konversi ke pesanan</span>
              ) : (
                'Belum ada scan QR'
              )}
            </p>
          </div>
        </article>
      </section>

      {/* Hourly Sales Chart + Active Kitchen Queue */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                Tren Penjualan per Jam
              </h2>
              <p className="text-xs text-on-surface-variant">
                {orders.length > 0
                  ? 'Puncak pesanan terjadi pukul 12:00–13:30 WIB'
                  : 'Grafik akan terisi otomatis saat pesanan mulai masuk'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Lihat Laporan</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="h-52 rounded-xl border border-dashed border-outline-variant/70 flex flex-col items-center justify-center text-center px-4 gap-1.5">
              <TrendingUp size={24} className="text-on-surface-variant" />
              <p className="text-sm font-semibold text-on-surface">Belum ada data penjualan</p>
              <p className="text-xs text-on-surface-variant max-w-xs">
                Buat meja QR dan menu pertama Anda, lalu pesanan pelanggan akan tercatat di sini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-8 gap-2 sm:gap-3 items-end h-52 pt-4">
              {HOURLY_SALES_DATA.map((bar) => {
                const heightPct = Math.max(12, Math.round((bar.revenue / maxRev) * 100));
                const isPeak = bar.revenue === maxRev;
                return (
                  <div key={bar.hour} className="h-full flex flex-col items-center justify-end gap-2">
                    <span className="text-[11px] font-mono text-on-surface-variant tabular-nums hidden sm:block">
                      {bar.orders}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        title={`${bar.hour} · ${bar.orders} pesanan · ${formatRp(bar.revenue)}`}
                        className={`w-full rounded-t-[8px] transition-opacity hover:opacity-90 ${
                          isPeak ? 'bg-primary' : 'bg-surface-variant dark:bg-primary/40'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-on-surface-variant tabular-nums">
                      {bar.hour.slice(0, 2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                Antrean Dapur Aktif
              </h2>
              <p className="text-xs text-on-surface-variant">
                {activeOrders.length} pesanan memerlukan perhatian
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('antrean')}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Kelola Semua</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {activeOrders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center gap-2">
              <ChefHat size={28} className="text-on-surface-variant" />
              <p className="text-sm font-semibold text-on-surface">Semua pesanan selesai</p>
              <p className="text-xs text-on-surface-variant">
                Pesanan baru dari QR meja akan langsung muncul di sini.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-outline-variant/60">
              {activeOrders.slice(0, 4).map((order) => (
                <div key={order.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-mono font-semibold text-on-surface tabular-nums">
                        {order.id}
                      </span>
                      <span className="text-on-surface-variant">·</span>
                      <span className="text-on-surface-variant">{order.tableName}</span>
                      <span className="text-on-surface-variant">·</span>
                      <span className={`font-semibold ${STATUS_LABEL[order.status].className}`}>
                        {STATUS_LABEL[order.status].text}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-on-surface truncate mt-0.5">
                      {order.customerName} — {order.items.reduce((s, i) => s + i.qty, 0)} item ·{' '}
                      <span className="tabular-nums">{formatTimeId(order.createdAt)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAdvanceOrder(order.id)}
                    className="px-3 py-1.5 rounded-[8px] bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-primary hover:text-on-primary hover:border-primary transition-colors whitespace-nowrap shrink-0"
                  >
                    {order.status === 'baru'
                      ? 'Proses'
                      : order.status === 'diproses'
                      ? 'Siap'
                      : 'Selesai'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Top Selling Dishes */}
      <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Menu Paling Laris Hari Ini
            </h2>
            <p className="text-xs text-on-surface-variant">Berdasarkan jumlah porsi terjual</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Atur Stok Menu</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {topDishes.length === 0 ? (
          <div className="py-8 rounded-xl border border-dashed border-outline-variant/70 text-center flex flex-col items-center gap-1.5">
            <p className="text-sm font-semibold text-on-surface">Belum ada menu terdaftar</p>
            <p className="text-xs text-on-surface-variant">
              Tambahkan menu di halaman Menu &amp; Stok agar dapat dipesan pelanggan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {topDishes.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-low border border-outline-variant/70"
              >
                <FoodImage
                  src={item.image}
                  alt={item.name}
                  className="w-14 h-14 rounded-[10px] object-cover shrink-0"
                  iconSize={18}
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-on-surface truncate">
                    {item.shortName}
                  </h3>
                  <p className="text-xs text-primary font-semibold tabular-nums">
                    {formatRp(item.price)}
                  </p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {item.soldToday} terjual
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
