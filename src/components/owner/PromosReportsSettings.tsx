import React, { useRef, useState } from 'react';
import { Download, Loader2, Moon, Plus, QrCode, RotateCcw, Sun, Tag, Trash2, Upload } from 'lucide-react';
import { AccessRequest, Order, OutletSettings, PromoItem, TeamMember, TeamRole } from '../../types';
import { formatRp, formatTimeId } from '../../utils/format';
import { compressImageFileToDataUrl } from '../../utils/image';
import { TeamAccessCard } from './TeamAccessCard';

/* ================= PROMOS ================= */

interface PromosViewProps {
  promos: PromoItem[];
  onTogglePromo: (id: string) => void;
  onAddPromo: (promo: PromoItem) => void;
  onDeletePromo: (id: string) => void;
}

export const PromosView: React.FC<PromosViewProps> = ({
  promos,
  onTogglePromo,
  onAddPromo,
  onDeletePromo,
}) => {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'fixed' | 'percent'>('fixed');
  const [value, setValue] = useState('15000');
  const [minOrder, setMinOrder] = useState('75000');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode || !title.trim()) return;
    onAddPromo({
      id: `promo-${Date.now()}`,
      code: cleanCode,
      title: title.trim(),
      description: `Minimal pesanan ${formatRp(parseInt(minOrder, 10) || 0)}.`,
      type,
      value: Math.max(1, parseInt(value, 10) || 1),
      minOrder: Math.max(0, parseInt(minOrder, 10) || 0),
      active: true,
      usedCount: 0,
    });
    setCode('');
    setTitle('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section className="xl:col-span-4 bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-on-surface">Buat Kode Promo</h2>
          <p className="text-xs text-on-surface-variant">
            Promo aktif otomatis dapat dipakai pelanggan saat checkout di Portal Customer.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="promo-code" className="text-xs font-semibold text-on-surface">
              Kode Voucher
            </label>
            <input
              id="promo-code"
              type="text"
              placeholder="Contoh: KEMANG15"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 font-mono text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="promo-title" className="text-xs font-semibold text-on-surface">
              Nama Promo
            </label>
            <input
              id="promo-title"
              type="text"
              placeholder="Contoh: Diskon Sore Kemang"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="promo-type" className="text-xs font-semibold text-on-surface">
                Jenis Potongan
              </label>
              <select
                id="promo-type"
                value={type}
                onChange={(e) => setType(e.target.value as 'fixed' | 'percent')}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="fixed">Nominal (Rp)</option>
                <option value="percent">Persen (%)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="promo-value" className="text-xs font-semibold text-on-surface">
                Nilai {type === 'percent' ? '(%)' : '(Rp)'}
              </label>
              <input
                id="promo-value"
                type="number"
                min={1}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 font-mono text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="promo-min" className="text-xs font-semibold text-on-surface">
              Minimal Pesanan (Rp)
            </label>
            <input
              id="promo-min"
              type="number"
              min={0}
              step={5000}
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 font-mono text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
          >
            <Plus size={16} />
            <span>Simpan &amp; Aktifkan</span>
          </button>
        </form>
      </section>

      <section className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {promos.length === 0 ? (
          <div className="md:col-span-2 bg-surface-lowest border border-dashed border-outline-variant rounded-2xl p-10 text-center flex flex-col items-center gap-1.5">
            <Tag size={24} className="text-on-surface-variant" />
            <p className="font-display text-base font-semibold text-on-surface">
              Belum ada kode promo
            </p>
            <p className="text-xs text-on-surface-variant max-w-xs">
              Buat kode voucher di panel kiri untuk menawarkan potongan harga ke pelanggan.
            </p>
          </div>
        ) : (
          promos.map((promo) => (
            <article
              key={promo.id}
              className="h-full bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Tag size={16} className="text-primary shrink-0" />
                    <span className="font-mono text-sm font-semibold text-primary">
                      {promo.code}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      promo.active ? 'text-secondary' : 'text-on-surface-variant'
                    }`}
                  >
                    {promo.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-on-surface">
                  {promo.title}
                </h3>
                <p className="text-xs text-on-surface-variant">{promo.description}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant/60">
                <span className="text-xs text-on-surface-variant tabular-nums">
                  {promo.usedCount}x digunakan · Min. {formatRp(promo.minOrder)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onTogglePromo(promo.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                      promo.active
                        ? 'bg-secondary text-on-secondary'
                        : 'bg-surface-container border border-outline-variant text-on-surface'
                    }`}
                  >
                    {promo.active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePromo(promo.id)}
                    aria-label={`Hapus promo ${promo.code}`}
                    className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
};

/* ================= REPORTS ================= */

interface ReportsViewProps {
  orders: Order[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ orders }) => {
  const grossSales = orders.reduce((s, o) => s + o.subtotal, 0);
  const totalDiscount = orders.reduce((s, o) => s + o.discount, 0);
  const totalTax = orders.reduce((s, o) => s + o.tax, 0);
  const netSales = orders.reduce((s, o) => s + o.total, 0);

  const paymentTotals = (['QRIS', 'Tunai di Outlet'] as const).map((method) => {
    const subset = orders.filter((o) => {
      const m = o.paymentMethod as string;
      if (method === 'Tunai di Outlet') return m === 'Tunai di Outlet' || m === 'Tunai';
      return m === method;
    });
    return {
      method,
      count: subset.length,
      total: subset.reduce((s, o) => s + o.total, 0),
    };
  });

  const handleExportCsv = () => {
    const headers = ['ID Pesanan', 'Meja', 'Mode', 'Pelanggan', 'Pembayaran', 'Status', 'Subtotal', 'Diskon', 'Pajak', 'Total'];
    const rows = orders.map((o) => [
      o.id,
      o.tableName,
      o.mode,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.paymentMethod,
      o.status,
      o.subtotal,
      o.discount,
      o.tax,
      o.total,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laporan-scanmakan.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Penjualan Kotor</p>
          <p className="font-display text-xl font-bold text-on-surface tabular-nums mt-1">
            {formatRp(grossSales)}
          </p>
        </div>
        <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Total Diskon Promo</p>
          <p className="font-display text-xl font-bold text-error tabular-nums mt-1">
            -{formatRp(totalDiscount)}
          </p>
        </div>
        <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Pajak Restoran</p>
          <p className="font-display text-xl font-bold text-on-surface tabular-nums mt-1">
            {formatRp(totalTax)}
          </p>
        </div>
        <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Total Penerimaan</p>
          <p className="font-display text-xl font-bold text-secondary tabular-nums mt-1">
            {formatRp(netSales)}
          </p>
        </div>
      </div>

      {/* Payment breakdown */}
      <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Ringkasan Metode Pembayaran
            </h2>
            <p className="text-xs text-on-surface-variant">Akumulasi transaksi hari ini</p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-high whitespace-nowrap"
          >
            <Download size={14} />
            <span>Unduh CSV</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {paymentTotals.map((row) => {
            const pct = netSales > 0 ? Math.round((row.total / netSales) * 100) : 0;
            return (
              <div key={row.method} className="bg-surface-low border border-outline-variant/70 rounded-xl p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-on-surface">{row.method}</span>
                  <span className="font-mono text-on-surface-variant tabular-nums">{pct}%</span>
                </div>
                <p className="font-display text-lg font-bold text-on-surface tabular-nums">
                  {formatRp(row.total)}
                </p>
                <div className="h-1.5 w-full rounded-full bg-surface-container overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs text-on-surface-variant tabular-nums">
                  {row.count} transaksi
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ledger Table */}
      <section className="bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Riwayat Transaksi
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-low text-xs font-semibold text-on-surface-variant">
                <th className="py-2.5 px-4 whitespace-nowrap">Order</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Waktu</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Meja / Mode</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Pelanggan</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Pembayaran</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 text-sm">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-on-surface-variant">
                    Belum ada riwayat transaksi. Pesanan baru akan otomatis tercatat di sini.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-surface-low/60">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-primary tabular-nums whitespace-nowrap">
                      {o.id}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatTimeId(o.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs text-on-surface whitespace-nowrap">
                      {o.tableName} · {o.mode === 'dinein' ? 'Dine-in' : 'Takeaway'}
                    </td>
                    <td className="py-3 px-4 text-sm text-on-surface whitespace-nowrap">
                      {o.customerName}
                    </td>
                    <td className="py-3 px-4 text-xs text-on-surface-variant whitespace-nowrap">
                      {o.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm font-semibold text-on-surface tabular-nums whitespace-nowrap">
                      {formatRp(o.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* ================= SETTINGS ================= */

interface SettingsViewProps {
  settings: OutletSettings;
  isSuperOwner: boolean;
  teamMembers: TeamMember[];
  accessRequests: AccessRequest[];
  onUpdateSettings: (patch: Partial<OutletSettings>) => void;
  onResetSystem: (resetProfile: boolean) => void;
  onLoadDemoData: () => void;
  onAddTeamMember: (member: TeamMember) => Promise<void>;
  onRemoveTeamMember: (email: string) => Promise<void>;
  onApproveAccessRequest: (request: AccessRequest, role: TeamRole) => Promise<void>;
  onRejectAccessRequest: (uid: string) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  isSuperOwner,
  teamMembers,
  accessRequests,
  onUpdateSettings,
  onResetSystem,
  onLoadDemoData,
  onAddTeamMember,
  onRemoveTeamMember,
  onApproveAccessRequest,
  onRejectAccessRequest,
}) => {
  const [savedMsg, setSavedMsg] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetProfile, setResetProfile] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [uploadingQris, setUploadingQris] = useState(false);
  const [qrisNotice, setQrisNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const qrisInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(true);
    window.setTimeout(() => setSavedMsg(false), 2200);
  };

  const handleQrisUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingQris(true);
    setQrisNotice(null);
    try {
      const { dataUrl, sizeKb } = await compressImageFileToDataUrl(file, {
        maxDimension: 820,
        maxDataUrlLength: 210000,
        initialQuality: 0.86,
      });
      onUpdateSettings({ qrisImage: dataUrl });
      setQrisNotice({
        text: `QRIS berhasil diunggah (${sizeKb} KB) dan aktif di halaman pembayaran pelanggan.`,
        ok: true,
      });
    } catch (err) {
      setQrisNotice({
        text: err instanceof Error ? err.message : 'Gagal mengunggah gambar QRIS.',
        ok: false,
      });
    } finally {
      setUploadingQris(false);
    }
  };

  return (
    <div className="max-w-2xl flex flex-col gap-6">
      <form
        onSubmit={handleSave}
        className="bg-surface-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5"
      >
        <div>
          <h2 className="font-display text-lg font-semibold text-on-surface">
            Profil Outlet &amp; Operasional
          </h2>
          <p className="text-xs text-on-surface-variant">
            Informasi ini tampil di header Dashboard dan Portal Customer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-outlet" className="text-xs font-semibold text-on-surface">
              Nama Outlet
            </label>
            <input
              id="set-outlet"
              type="text"
              value={settings.outletName}
              onChange={(e) => onUpdateSettings({ outletName: e.target.value })}
              className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-owner" className="text-xs font-semibold text-on-surface">
              Nama Pemilik Usaha
            </label>
            <input
              id="set-owner"
              type="text"
              placeholder="Contoh: Ibu Katrin"
              value={settings.ownerName}
              onChange={(e) => onUpdateSettings({ ownerName: e.target.value })}
              className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-hours" className="text-xs font-semibold text-on-surface">
              Jam Buka
            </label>
            <input
              id="set-hours"
              type="text"
              value={settings.openHours}
              onChange={(e) => onUpdateSettings({ openHours: e.target.value })}
              className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-address" className="text-xs font-semibold text-on-surface">
              Alamat Lengkap
            </label>
            <input
              id="set-address"
              type="text"
              value={settings.address}
              onChange={(e) => onUpdateSettings({ address: e.target.value })}
              className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        <div className="border-t border-outline-variant/60 pt-4 flex flex-col gap-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-on-surface">Pajak Restoran (PB1 10%)</p>
              <p className="text-xs text-on-surface-variant">
                Otomatis dihitung pada ringkasan keranjang pelanggan.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.taxEnabled}
              onChange={(e) => onUpdateSettings({ taxEnabled: e.target.checked })}
              className="w-5 h-5 rounded border-outline text-primary focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-on-surface">
                Konfirmasi Otomatis Pesanan QR
              </p>
              <p className="text-xs text-on-surface-variant">
                Pesanan baru langsung masuk ke status Sedang Dimasak.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoConfirmQr}
              onChange={(e) => onUpdateSettings({ autoConfirmQr: e.target.checked })}
              className="w-5 h-5 rounded border-outline text-primary focus:ring-primary"
            />
          </label>

          <div className="flex items-center justify-between gap-4 pt-1">
            <div>
              <p className="text-sm font-semibold text-on-surface">Tampilan Tema</p>
              <p className="text-xs text-on-surface-variant">
                Pilih mode terang atau gelap sesuai pencahayaan kasir.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-high whitespace-nowrap"
            >
              {settings.darkMode ? <Sun size={15} /> : <Moon size={15} />}
              <span>{settings.darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/60">
          {savedMsg && <span className="text-xs font-semibold text-secondary">Tersimpan</span>}
          <button
            type="submit"
            className="px-4 py-2 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
          >
            Simpan Pengaturan
          </button>
        </div>
      </form>

      {/* Owner QRIS Upload Card */}
      <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-on-surface flex items-center gap-2">
            <QrCode size={18} className="text-primary" />
            <span>QRIS Pemilik Usaha</span>
          </h2>
          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
            Unggah gambar kode QRIS Anda agar otomatis muncul saat pelanggan memilih metode
            pembayaran <strong>QRIS</strong> di halaman checkout.
          </p>
        </div>

        <input
          ref={qrisInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          onChange={(e) => void handleQrisUpload(e)}
          className="hidden"
        />

        {settings.qrisImage ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-surface-low border border-outline-variant">
            <div className="bg-white p-2.5 rounded-xl border border-outline-variant shrink-0 self-start">
              <img
                src={settings.qrisImage}
                alt={`QRIS ${settings.outletName}`}
                className="w-36 h-36 object-contain"
              />
            </div>
            <div className="flex flex-col gap-2 min-w-0">
              <p className="text-sm font-semibold text-on-surface">{settings.outletName}</p>
              <p className="text-xs text-on-surface-variant">
                Pemilik: {settings.ownerName}
              </p>
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  disabled={uploadingQris}
                  onClick={() => qrisInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-surface-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
                >
                  <Upload size={14} />
                  <span>Ganti QRIS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ qrisImage: null });
                    setQrisNotice({ text: 'Gambar QRIS dihapus.', ok: true });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-semibold text-error hover:bg-error-container/50"
                >
                  <Trash2 size={14} />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploadingQris}
            onClick={() => qrisInputRef.current?.click()}
            className="w-full flex flex-col items-center justify-center gap-2 px-4 py-7 rounded-xl border border-dashed border-outline-variant bg-surface-low hover:border-primary/70 hover:bg-surface-container/60 transition-colors cursor-pointer disabled:opacity-60"
          >
            {uploadingQris ? (
              <Loader2 size={24} className="text-primary animate-spin" />
            ) : (
              <QrCode size={24} className="text-primary" />
            )}
            <div className="text-center">
              <p className="text-sm font-semibold text-on-surface">
                {uploadingQris ? 'Memproses gambar QRIS...' : 'Upload Gambar QRIS'}
              </p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Format JPG, PNG, atau WebP · Pastikan kode QR terlihat jelas
              </p>
            </div>
          </button>
        )}

        {qrisNotice && (
          <p
            role="status"
            className={`text-xs font-semibold rounded-[10px] px-3.5 py-2.5 ${
              qrisNotice.ok
                ? 'text-on-secondary-container bg-secondary-container/70'
                : 'text-error bg-error-container/50'
            }`}
          >
            {qrisNotice.text}
          </p>
        )}
      </section>

      {/* Multi-User Team & Access Control (Super Owner only) */}
      <TeamAccessCard
        teamMembers={teamMembers}
        accessRequests={accessRequests}
        isSuperOwner={isSuperOwner}
        onAddMember={onAddTeamMember}
        onRemoveMember={onRemoveTeamMember}
        onApproveRequest={onApproveAccessRequest}
        onRejectRequest={onRejectAccessRequest}
      />

      {/* Reset & System Data Card */}
      <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-on-surface">
            Reset &amp; Data Sistem
          </h2>
          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
            Gunakan reset untuk menghapus seluruh meja, QR, menu, pesanan, transaksi, promo, dan
            keranjang agar sistem bersih seperti baru.
          </p>
        </div>

        {statusNotice && (
          <p
            role="status"
            className="text-xs font-semibold text-on-secondary-container bg-secondary-container/70 rounded-[10px] px-3.5 py-2.5"
          >
            {statusNotice}
          </p>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setResetProfile(false);
              setConfirmOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-error text-on-error text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <RotateCcw size={15} />
            <span>Reset ke Sistem Baru</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onLoadDemoData();
              setStatusNotice('Data contoh berhasil dimuat kembali.');
              window.setTimeout(() => setStatusNotice(null), 3500);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-surface-container border border-outline-variant text-on-surface text-sm font-semibold hover:bg-surface-high transition-colors whitespace-nowrap"
          >
            <span>Muat Data Contoh</span>
          </button>
        </div>
      </section>

      {/* Reset Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="bg-surface-lowest border border-outline-variant rounded-[20px] max-w-md w-full p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-xs font-semibold text-error">Tindakan Tidak Dapat Dibatalkan</p>
              <h3
                id="reset-confirm-title"
                className="font-display text-xl font-bold text-on-surface mt-1"
              >
                Reset semua data ke sistem baru?
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed mt-2">
                Seluruh data operasional berikut akan dihapus permanen dari database cloud:
              </p>
              <ul className="text-xs text-on-surface list-disc pl-5 mt-2 space-y-1">
                <li>Semua meja &amp; titik pindai QR</li>
                <li>Semua daftar menu &amp; status stok</li>
                <li>Semua antrean dapur &amp; riwayat transaksi</li>
                <li>Semua promo, kode voucher, dan keranjang aktif</li>
              </ul>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-[10px] bg-surface-low border border-outline-variant cursor-pointer">
              <input
                type="checkbox"
                checked={resetProfile}
                onChange={(e) => setResetProfile(e.target.checked)}
                className="mt-0.5 rounded border-outline accent-primary"
              />
              <span className="text-xs text-on-surface">
                Reset juga nama outlet, alamat, jam buka, dan pengaturan pajak ke default awal.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline-variant/60">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 rounded-[10px] bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-high"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSystem(resetProfile);
                  setConfirmOpen(false);
                  setStatusNotice('Semua data berhasil direset. Sistem siap digunakan dari awal.');
                  window.setTimeout(() => setStatusNotice(null), 4000);
                }}
                className="px-4 py-2 rounded-[10px] bg-error text-on-error text-xs font-semibold hover:opacity-90"
              >
                Ya, Reset Semua Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
