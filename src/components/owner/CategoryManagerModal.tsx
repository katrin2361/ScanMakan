import React, { useState } from 'react';
import { Plus, Tag, Trash2, X } from 'lucide-react';
import { CategoryItem } from '../../types';
import { slugifyCategoryLabel } from '../../utils/image';

interface CategoryManagerModalProps {
  open: boolean;
  categories: CategoryItem[];
  onClose: () => void;
  onAddCategory: (category: CategoryItem) => Promise<void> | void;
  onDeleteCategory: (id: string) => Promise<void> | void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  open,
  categories,
  onClose,
  onAddCategory,
  onDeleteCategory,
}) => {
  const [label, setLabel] = useState('');
  const [isDrink, setIsDrink] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Nama kategori wajib diisi.');
      return;
    }
    const slug = slugifyCategoryLabel(trimmed);
    if (!slug) {
      setError('Gunakan huruf atau angka untuk nama kategori.');
      return;
    }
    if (categories.some((c) => c.id === slug)) {
      setError('Kategori tersebut sudah ada.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const nextOrder = categories.reduce((max, c) => Math.max(max, c.order), 0) + 1;
      await onAddCategory({
        id: slug,
        label: trimmed.slice(0, 40),
        order: nextOrder,
        isDrink,
      });
      setLabel('');
      setIsDrink(false);
    } catch {
      setError('Gagal menambah kategori.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-manager-title"
      onClick={onClose}
    >
      <div
        className="bg-surface-lowest border border-outline-variant rounded-[20px] max-w-md w-full p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-primary">Katalog Menu</p>
            <h2
              id="cat-manager-title"
              className="font-display text-xl font-bold text-on-surface"
            >
              Kelola Kategori Menu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kelola kategori"
            className="w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-high"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Contoh: Camilan, Nasi & Mie, Dessert"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (error) setError('');
              }}
              maxLength={40}
              className="flex-1 min-w-0 rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-60 whitespace-nowrap"
            >
              <Plus size={15} />
              <span>{saving ? '...' : 'Tambah'}</span>
            </button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer">
            <input
              type="checkbox"
              checked={isDrink}
              onChange={(e) => setIsDrink(e.target.checked)}
              className="rounded border-outline text-primary focus:ring-primary"
            />
            <span>Kategori minuman (tanpa pilihan level pedas)</span>
          </label>
          {error && <p className="text-xs font-semibold text-error">{error}</p>}
        </form>

        <div className="border-t border-outline-variant/60 pt-4 flex flex-col gap-2 max-h-60 overflow-y-auto">
          <p className="text-xs font-semibold text-on-surface-variant">
            Daftar Kategori Aktif ({categories.length})
          </p>
          <ul className="flex flex-col gap-1.5">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-surface-low border border-outline-variant/70"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Tag size={14} className="text-primary shrink-0" />
                  <span className="text-sm font-medium text-on-surface truncate">
                    {cat.label}
                  </span>
                  {cat.isDrink && (
                    <span className="text-[11px] text-on-surface-variant shrink-0">
                      · Minuman
                    </span>
                  )}
                </div>
                {cat.isDefault ? (
                  <span className="text-[11px] text-on-surface-variant shrink-0">Bawaan</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onDeleteCategory(cat.id)}
                    aria-label={`Hapus kategori ${cat.label}`}
                    className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50 shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
