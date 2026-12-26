import React, { useMemo, useState } from 'react';
import { Plus, Search, Tag, Trash2 } from 'lucide-react';
import { CategoryItem, MenuCategory, MenuItem } from '../../types';
import { formatRp } from '../../utils/format';
import { FoodImage } from '../FoodImage';
import { CategoryManagerModal } from './CategoryManagerModal';

interface MenuStockViewProps {
  menu: MenuItem[];
  categories: CategoryItem[];
  onToggleAvailability: (id: string) => void;
  onDeleteMenu: (id: string) => void;
  onUpdatePrice: (id: string, price: number) => void;
  onOpenAddMenu: () => void;
  onAddCategory: (category: CategoryItem) => Promise<void> | void;
  onDeleteCategory: (id: string) => Promise<void> | void;
}

export const MenuStockView: React.FC<MenuStockViewProps> = ({
  menu,
  categories,
  onToggleAvailability,
  onDeleteMenu,
  onUpdatePrice,
  onOpenAddMenu,
  onAddCategory,
  onDeleteCategory,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'semua' | MenuCategory>('semua');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [catManagerOpen, setCatManagerOpen] = useState(false);

  const catLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.label));
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return menu.filter((item) => {
      const matchCat = category === 'semua' || item.category === category;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [menu, query, category]);

  const availableCount = menu.filter((m) => m.available).length;
  const soldOutCount = menu.length - availableCount;

  const commitPrice = (id: string) => {
    const parsed = parseInt(priceDraft.replace(/\D/g, ''), 10);
    if (parsed && parsed >= 1000) {
      onUpdatePrice(id, parsed);
    }
    setEditingId(null);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="bg-surface-lowest border border-outline-variant rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="flex-1 min-w-[200px] max-w-sm flex items-center bg-surface border border-outline-variant rounded-[10px] px-3 py-2 focus-within:ring-2 focus-within:ring-primary/35">
            <Search size={17} className="text-on-surface-variant mr-2 shrink-0" />
            <input
              type="search"
              placeholder="Cari nama menu..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[{ id: 'semua', label: 'Semua' }, ...categories.map((c) => ({ id: c.id, label: c.label }))].map(
              (opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    category === opt.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface-variant hover:bg-surface-high'
                  }`}
                >
                  {opt.label}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setCatManagerOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-dashed border-outline-variant bg-surface-lowest text-xs font-semibold text-primary hover:border-primary/70 whitespace-nowrap"
            >
              <Tag size={12} />
              <span>+ Kategori</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3">
          <span className="text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
            {availableCount} tersedia · {soldOutCount} habis
          </span>
          <button
            type="button"
            onClick={onOpenAddMenu}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container whitespace-nowrap"
          >
            <Plus size={15} />
            <span>Tambah Menu</span>
          </button>
        </div>
      </div>

      {/* Menu Table */}
      <div className="bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-low text-xs font-semibold text-on-surface-variant">
                <th className="py-3 px-4">Hidangan</th>
                <th className="py-3 px-4 whitespace-nowrap">Kategori</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Harga Dasar</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Terjual</th>
                <th className="py-3 px-4 whitespace-nowrap">Status Stok</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 text-sm">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-low/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3 min-w-[220px]">
                      <FoodImage
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 rounded-[10px] object-cover shrink-0"
                        iconSize={18}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-on-surface truncate">{item.name}</p>
                        <p className="text-xs text-on-surface-variant truncate max-w-xs">
                          {item.shortMeta}
                          {item.tags.length > 0 ? ` · ${item.tags.join(', ')}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-on-surface-variant whitespace-nowrap">
                    {catLabelMap.get(item.category) ?? item.category}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {editingId === item.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          value={priceDraft}
                          onChange={(e) => setPriceDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitPrice(item.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="w-24 rounded-[6px] border border-primary bg-surface px-2 py-1 text-right font-mono text-xs tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitPrice(item.id)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Simpan
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setPriceDraft(String(item.price));
                        }}
                        title="Klik untuk ubah harga"
                        className="font-mono text-sm font-semibold text-on-surface tabular-nums hover:text-primary hover:underline"
                      >
                        {formatRp(item.price)}
                      </button>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                    {item.soldToday}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleAvailability(item.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        item.available
                          ? 'bg-secondary-container text-on-secondary-container hover:opacity-85'
                          : 'bg-error-container text-on-error-container hover:opacity-85'
                      }`}
                    >
                      {item.available ? 'Tersedia' : 'Stok Habis'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDeleteMenu(item.id)}
                      aria-label={`Hapus ${item.name}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-on-surface-variant">
                    <div className="flex flex-col items-center gap-2.5">
                      <p className="font-semibold text-on-surface">
                        {menu.length === 0
                          ? 'Belum ada menu terdaftar'
                          : 'Tidak ada menu yang sesuai dengan filter'}
                      </p>
                      <p className="text-xs text-on-surface-variant max-w-xs">
                        {menu.length === 0
                          ? 'Mulai tambahkan hidangan pertama Anda agar tampil di Portal Customer.'
                          : 'Coba ubah kata kunci pencarian atau pilih kategori lain.'}
                      </p>
                      {menu.length === 0 && (
                        <button
                          type="button"
                          onClick={onOpenAddMenu}
                          className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
                        >
                          <Plus size={14} />
                          <span>Tambah Menu Pertama</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CategoryManagerModal
        open={catManagerOpen}
        categories={categories}
        onClose={() => setCatManagerOpen(false)}
        onAddCategory={onAddCategory}
        onDeleteCategory={onDeleteCategory}
      />
    </div>
  );
};
