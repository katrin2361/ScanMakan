import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  QrCode,
  ScanLine,
  Search,
  Table2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { OrderMode, TableItem } from '../../types';
import { TABLE_AREAS } from '../../data/seed';
import { getTableQrUrl, padTableCode } from '../../utils/format';
import { QrCodeSvg, downloadQrPng } from '../QrCodeSvg';

interface TablesQrViewProps {
  tables: TableItem[];
  outletName: string;
  onAddTables: (newTables: TableItem[]) => void;
  onToggleTableActive: (id: number) => void;
  onDeleteTable: (id: number) => void;
  onOpenCustomerForTable: (tableCode: string, mode: OrderMode) => void;
  onClearTableOccupancy: (id: number) => void;
}

type StatusFilter = 'semua' | 'terisi' | 'kosong' | 'nonaktif';

export const TablesQrView: React.FC<TablesQrViewProps> = ({
  tables,
  outletName,
  onAddTables,
  onToggleTableActive,
  onDeleteTable,
  onOpenCustomerForTable,
  onClearTableOccupancy,
}) => {
  // Generator Form State
  const [genMode, setGenMode] = useState<'batch' | 'single'>('batch');
  const [area, setArea] = useState<string>(TABLE_AREAS[0]);
  const [prefix, setPrefix] = useState<string>('Meja');
  const [startNum, setStartNum] = useState<number>(() => {
    if (tables.length === 0) return 1;
    const maxCode = tables.reduce((max, t) => Math.max(max, parseInt(t.code, 10) || 0), 0);
    return maxCode + 1;
  });
  const [count, setCount] = useState<number>(3);
  const [seats, setSeats] = useState<number>(4);
  const [defaultMode, setDefaultMode] = useState<OrderMode>('dinein');
  const [genFeedback, setGenFeedback] = useState<string | null>(null);

  // Directory Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('semua');
  const [areaFilter, setAreaFilter] = useState<string>('semua');

  // Preview Modal
  const [modalTableId, setModalTableId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const activeCount = tables.filter((t) => t.active).length;
  const inactiveCount = tables.length - activeCount;
  const occupiedTables = tables.filter((t) => t.occupied);
  const totalScans = tables.reduce((sum, t) => sum + t.scans, 0);
  const uniqueAreas = new Set(tables.map((t) => t.area)).size;

  const effectiveCount = genMode === 'single' ? 1 : Math.max(1, Math.min(50, count || 1));
  const safePrefix = prefix.trim() || 'Meja';
  const safeStart = Math.max(1, startNum || 1);
  const previewText =
    effectiveCount === 1
      ? `${safePrefix} ${padTableCode(safeStart)} (1 QR Baru)`
      : `${safePrefix} ${padTableCode(safeStart)} s/d ${safePrefix} ${padTableCode(
          safeStart + effectiveCount - 1
        )} (${effectiveCount} QR Baru)`;

  const filteredTables = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return tables.filter((t) => {
      const matchQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q);
      const matchArea = areaFilter === 'semua' || t.area === areaFilter;
      const matchStatus =
        statusFilter === 'semua' ||
        (statusFilter === 'terisi' && t.occupied) ||
        (statusFilter === 'kosong' && !t.occupied && t.active) ||
        (statusFilter === 'nonaktif' && !t.active);
      return matchQuery && matchArea && matchStatus;
    });
  }, [tables, searchQuery, statusFilter, areaFilter]);

  const modalTable = tables.find((t) => t.id === modalTableId) ?? null;

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const baseId = Date.now();
    const existingCodes = new Set(tables.map((t) => t.code));
    const created: TableItem[] = [];
    let nextNumber = safeStart;

    while (created.length < effectiveCount) {
      const code = padTableCode(nextNumber);
      if (!existingCodes.has(code)) {
        existingCodes.add(code);
        created.push({
          id: baseId + created.length,
          name: `${safePrefix} ${code}`,
          code,
          area,
          seats,
          mode: defaultMode,
          active: true,
          occupied: false,
          orderId: null,
          scans: 0,
        });
      }
      nextNumber += 1;
    }

    onAddTables(created);
    setStartNum(nextNumber);
    setGenFeedback(`${created.length} QR meja baru berhasil dibuat & diaktifkan.`);
    window.setTimeout(() => setGenFeedback(null), 3200);
  };

  const handleCopyLink = (table: TableItem) => {
    const url = getTableQrUrl(table.code, table.mode);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handlePrintCard = () => {
    window.print();
  };

  const occupiedNames =
    occupiedTables.length > 0
      ? occupiedTables
          .slice(0, 3)
          .map((t) => t.code)
          .join(', ')
      : 'Belum ada pesanan aktif';

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {/* 4 KPI Cards */}
      <section
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch"
        aria-label="Ringkasan Meja dan QR"
      >
        <article className="h-full bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Total Meja Terdaftar</h2>
            <Table2 size={18} strokeWidth={1.75} className="text-primary shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {tables.length} Meja
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Tersebar di {uniqueAreas} zona area
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Status QR Meja</h2>
            <QrCode size={18} strokeWidth={1.75} className="text-secondary shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {activeCount} Aktif
            </p>
            <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
              {inactiveCount} nonaktif sementara
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Okupansi Saat Ini</h2>
            <Users size={18} strokeWidth={1.75} className="text-primary shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {occupiedTables.length} / {tables.length} Terisi
            </p>
            <p className="text-xs text-secondary mt-1 truncate">
              {occupiedTables.length > 0 ? `Meja ${occupiedNames} aktif pesan` : occupiedNames}
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-on-surface-variant">Total Scan Hari Ini</h2>
            <ScanLine size={18} strokeWidth={1.75} className="text-primary shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-xl sm:text-[22px] font-bold text-on-surface tabular-nums">
              {totalScans} Scan
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              {totalScans > 0 ? (
                <span className="text-secondary">89% lanjut ke pesanan</span>
              ) : (
                'Belum ada scan hari ini'
              )}
            </p>
          </div>
        </article>
      </section>

      {/* Split Workspace: Batch QR Generator (Left) + Table Directory (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: QR Generator Panel */}
        <section
          className="xl:col-span-4 bg-surface-lowest border border-outline-variant rounded-2xl p-5 flex flex-col gap-5"
          aria-label="Generator QR Meja"
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Buat QR Meja Baru
            </h2>
            <p className="text-xs leading-relaxed text-on-surface-variant">
              Buat QR otomatis sesuai jumlah meja yang diinginkan dan langsung hubungkan ke menu.
            </p>
          </div>

          {/* Mode Tabs: Massal vs Satuan */}
          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-surface-container"
            role="tablist"
            aria-label="Mode Pembuatan QR"
          >
            <button
              type="button"
              role="tab"
              aria-selected={genMode === 'batch'}
              onClick={() => setGenMode('batch')}
              className={`py-2 px-3 rounded-[7px] text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                genMode === 'batch'
                  ? 'bg-surface-lowest text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Buat Massal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={genMode === 'single'}
              onClick={() => setGenMode('single')}
              className={`py-2 px-3 rounded-[7px] text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                genMode === 'single'
                  ? 'bg-surface-lowest text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Tambah Satuan
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleGenerate} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="gen-area" className="text-xs font-semibold text-on-surface">
                Zona / Area Meja
              </label>
              <select
                id="gen-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
              >
                <option value="Area Depan">Area Depan (Dekat Kasir)</option>
                <option value="Area Tengah">Area Tengah (Indoor)</option>
                <option value="Area Teras / VIP">Area Teras / VIP</option>
                <option value="Lantai 2">Lantai 2 (AC)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="gen-prefix" className="text-xs font-semibold text-on-surface">
                  Awalan Nama
                </label>
                <input
                  id="gen-prefix"
                  type="text"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="gen-start" className="text-xs font-semibold text-on-surface">
                  Nomor Mulai
                </label>
                <input
                  id="gen-start"
                  type="number"
                  min={1}
                  value={startNum}
                  onChange={(e) => setStartNum(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 font-mono text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                />
              </div>
            </div>

            {genMode === 'batch' && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="gen-count" className="text-xs font-semibold text-on-surface">
                    Jumlah Meja Dibuat
                  </label>
                  <div className="flex items-center gap-1">
                    {[3, 5, 10].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCount(preset)}
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                          count === preset
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container text-on-surface hover:bg-surface-high'
                        }`}
                      >
                        +{preset}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="gen-count"
                  type="number"
                  min={1}
                  max={50}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)))}
                  className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 font-mono text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="gen-seats" className="text-xs font-semibold text-on-surface">
                  Kapasitas Kursi
                </label>
                <select
                  id="gen-seats"
                  value={seats}
                  onChange={(e) => setSeats(parseInt(e.target.value, 10))}
                  className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                >
                  <option value={2}>2 Kursi</option>
                  <option value={4}>4 Kursi</option>
                  <option value={6}>6 Kursi</option>
                  <option value={8}>8 Kursi</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="gen-mode" className="text-xs font-semibold text-on-surface">
                  Mode Otomatis
                </label>
                <select
                  id="gen-mode"
                  value={defaultMode}
                  onChange={(e) => setDefaultMode(e.target.value as OrderMode)}
                  className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                >
                  <option value="dinein">Dine-in</option>
                  <option value="takeaway">Takeaway</option>
                </select>
              </div>
            </div>

            {/* Live Range Preview */}
            <div className="bg-surface-low border border-outline-variant rounded-[10px] p-3 flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface-variant">
                Pratinjau Hasil Generate
              </span>
              <p className="text-sm font-semibold text-primary tabular-nums">{previewText}</p>
              <p className="text-xs text-on-surface-variant">
                Setiap QR langsung mengarah ke katalog menu dengan nomor meja terdaftar.
              </p>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors duration-150 whitespace-nowrap"
            >
              <QrCode size={18} strokeWidth={2} aria-hidden="true" />
              <span>Buat &amp; Aktifkan QR</span>
            </button>

            {genFeedback && (
              <p
                role="status"
                className="text-xs font-semibold text-secondary text-center bg-secondary-container/70 text-on-secondary-container rounded-lg px-3 py-2"
              >
                {genFeedback}
              </p>
            )}
          </form>
        </section>

        {/* Right Column: Table Directory & QR Management */}
        <section
          className="xl:col-span-8 flex flex-col gap-4"
          aria-label="Daftar Meja dan Titik Pindai QR"
        >
          {/* Search & Filters */}
          <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-3.5 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px] relative flex items-center bg-surface border border-outline-variant rounded-[10px] px-3 py-2 focus-within:ring-2 focus-within:ring-primary/35 focus-within:border-primary">
                <Search size={17} className="text-on-surface-variant mr-2 shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Cari meja atau area"
                  placeholder="Cari nomor meja atau area..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter status meja">
                {(
                  [
                    { id: 'semua', label: 'Semua' },
                    { id: 'terisi', label: 'Terisi' },
                    { id: 'kosong', label: 'Kosong' },
                    { id: 'nonaktif', label: 'Nonaktif' },
                  ] as Array<{ id: StatusFilter; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={statusFilter === item.id}
                    onClick={() => setStatusFilter(item.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      statusFilter === item.id
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-high'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap border-t border-outline-variant/60 pt-2.5">
              <span className="text-xs font-semibold text-on-surface-variant">Area:</span>
              {['semua', ...TABLE_AREAS].map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={areaFilter === a}
                  onClick={() => setAreaFilter(a)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    areaFilter === a
                      ? 'bg-surface-variant text-on-surface'
                      : 'bg-surface-container text-on-surface-variant hover:bg-surface-high'
                  }`}
                >
                  {a === 'semua' ? 'Semua Area' : a}
                </button>
              ))}
            </div>
          </div>

          {/* Tables Grid */}
          {filteredTables.length === 0 ? (
            <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-10 text-center flex flex-col items-center gap-2">
              <QrCode size={28} className="text-on-surface-variant" aria-hidden="true" />
              <p className="font-display text-base font-semibold text-on-surface">
                {tables.length === 0
                  ? 'Belum ada meja terdaftar'
                  : 'Tidak ada meja yang cocok'}
              </p>
              <p className="text-xs text-on-surface-variant max-w-xs">
                {tables.length === 0
                  ? 'Gunakan panel Buat QR Meja Baru di sebelah kiri untuk membuat titik pindai QR pertama Anda.'
                  : 'Ubah kata kunci pencarian atau filter status untuk melihat daftar meja, atau buat QR baru di panel kiri.'}
              </p>
              {tables.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('semua');
                    setAreaFilter('semua');
                  }}
                  className="mt-2 px-4 py-2 rounded-[10px] bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-high"
                >
                  Reset Filter
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
              {filteredTables.map((t) => {
                const statusText = !t.active
                  ? 'QR Nonaktif'
                  : t.occupied
                  ? `Terisi${t.orderId ? ` · ${t.orderId}` : ''}`
                  : 'Kosong';

                const statusClass = !t.active
                  ? 'text-error'
                  : t.occupied
                  ? 'text-warning'
                  : 'text-secondary';

                return (
                  <article
                    key={t.id}
                    className={`h-full border border-outline-variant rounded-2xl p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                      t.active ? 'bg-surface-lowest' : 'bg-surface-low'
                    }`}
                  >
                    <header className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-semibold text-on-surface">
                          {t.name}
                        </h3>
                        <p className="text-xs text-on-surface-variant">
                          {t.area} · {t.seats} Kursi
                        </p>
                      </div>
                      <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${statusClass}`}>
                        {statusText}
                      </span>
                    </header>

                    <div className="flex items-center gap-3 bg-surface-low rounded-[12px] p-2.5 border border-outline-variant/80">
                      <div className="bg-white p-1.5 rounded-[8px] border border-outline-variant/60 shrink-0">
                        <QrCodeSvg
                          value={getTableQrUrl(t.code, t.mode)}
                          size={72}
                          label={`QR Code ${t.name}`}
                        />
                      </div>
                      <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                        <span className="font-mono text-xs font-medium text-on-surface truncate tabular-nums">
                          ?meja={t.code}&amp;mode={t.mode}
                        </span>
                        <span className="text-xs text-on-surface-variant tabular-nums">
                          {t.scans} scan hari ini
                        </span>
                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          <button
                            type="button"
                            onClick={() => onToggleTableActive(t.id)}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                              t.active
                                ? 'bg-secondary text-on-secondary hover:opacity-90'
                                : 'bg-primary text-on-primary hover:bg-primary-container'
                            }`}
                          >
                            {t.active ? 'QR Aktif' : 'Aktifkan QR'}
                          </button>
                          {t.occupied && (
                            <button
                              type="button"
                              onClick={() => onClearTableOccupancy(t.id)}
                              className="text-xs font-semibold text-on-surface-variant hover:text-primary underline underline-offset-2 whitespace-nowrap"
                            >
                              Kosongkan
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <footer className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCopied(false);
                          setModalTableId(t.id);
                        }}
                        className="flex-1 px-3 py-2 rounded-[10px] bg-surface-container border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-high transition-colors whitespace-nowrap"
                      >
                        Pratinjau QR
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCustomerForTable(t.code, t.mode)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors whitespace-nowrap"
                      >
                        <span>Buka Menu</span>
                        <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* QR Tent Card Preview Modal */}
      {modalTable && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          onClick={() => setModalTableId(null)}
        >
          <div
            className="bg-surface-lowest border border-outline-variant rounded-[20px] max-w-md w-full p-6 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-primary">Pratinjau Kartu QR Meja</p>
                <h3
                  id="qr-modal-title"
                  className="font-display text-[22px] font-bold text-on-surface"
                >
                  {modalTable.name}
                </h3>
                <p className="text-xs text-on-surface-variant">
                  {modalTable.area} · {modalTable.seats} Kursi ·{' '}
                  {modalTable.mode === 'dinein' ? 'Dine-in' : 'Takeaway'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalTableId(null)}
                aria-label="Tutup pratinjau"
                className="w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-high shrink-0"
              >
                <X size={18} />
              </button>
            </header>

            <div className="bg-surface-low border border-outline-variant rounded-2xl p-6 flex flex-col items-center gap-3.5 text-center">
              <span className="text-xs font-semibold text-primary">{outletName}</span>
              <div className="bg-white p-3 rounded-[12px] border border-outline-variant">
                <QrCodeSvg
                  value={getTableQrUrl(modalTable.code, modalTable.mode)}
                  size={188}
                  label={`Kartu QR ${modalTable.name}`}
                />
              </div>
              <p className="font-display text-xl font-bold text-on-surface uppercase tracking-wide tabular-nums">
                {modalTable.name}
              </p>
              <p className="text-xs text-on-surface-variant max-w-[260px]">
                Scan QR dengan kamera HP untuk langsung melihat menu &amp; memesan dari meja ini.
              </p>
              <p className="font-mono text-[10px] text-on-surface-variant break-all max-w-[280px] opacity-80">
                {getTableQrUrl(modalTable.code, modalTable.mode)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleCopyLink(modalTable)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-[10px] bg-surface-container border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-high whitespace-nowrap"
              >
                {copied ? <Check size={15} className="text-secondary" /> : <Copy size={15} />}
                <span>{copied ? 'Tautan Tersalin' : 'Salin Tautan QR'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalTableId(null);
                  onOpenCustomerForTable(modalTable.code, modalTable.mode);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container whitespace-nowrap"
              >
                <span>Uji Scan Menu</span>
                <ExternalLink size={14} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/60 flex-wrap">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    downloadQrPng(
                      getTableQrUrl(modalTable.code, modalTable.mode),
                      `QR-${modalTable.name.replace(/\s+/g, '-')}.png`
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  <Download size={14} />
                  <span>Unduh PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintCard}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  <Printer size={14} />
                  <span>Cetak</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onDeleteTable(modalTable.id);
                  setModalTableId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-error hover:opacity-80"
              >
                <Trash2 size={14} />
                <span>Hapus Meja</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
