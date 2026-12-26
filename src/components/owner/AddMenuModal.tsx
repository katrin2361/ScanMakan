import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_ADDONS, IMAGES } from '../../data/seed';
import { MenuCategory, MenuItem } from '../../types';

interface AddMenuModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (item: MenuItem) => void;
}

const IMAGE_PRESETS = [
  { label: 'Rendang Sapi', value: IMAGES.rendang },
  { label: 'Ayam Pop', value: IMAGES.ayamPop },
  { label: 'Gulai Tunjang', value: IMAGES.gulaiTunjang },
  { label: 'Teh Talua', value: IMAGES.tehTalua },
  { label: 'Es Jeruk Nipis', value: IMAGES.esJerukNipis },
];

export const AddMenuModal: React.FC<AddMenuModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('lauk');
  const [price, setPrice] = useState('32000');
  const [description, setDescription] = useState('');
  const [allergen, setAllergen] = useState('');
  const [image, setImage] = useState<string>(IMAGES.rendang);
  const [isSpicy, setIsSpicy] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedPrice = parseInt(price.replace(/\D/g, ''), 10);
    if (!trimmedName) {
      setError('Nama menu wajib diisi.');
      return;
    }
    if (!parsedPrice || parsedPrice < 1000) {
      setError('Masukkan harga yang valid (minimal Rp 1.000).');
      return;
    }

    const tags: MenuItem['tags'] = [];
    if (isFeatured) tags.push('Favorit');
    if (isSpicy) tags.push('Pedas');

    const newItem: MenuItem = {
      id: `menu-${Date.now()}`,
      name: trimmedName,
      shortName: trimmedName.split(' ').slice(0, 2).join(' '),
      category,
      price: parsedPrice,
      description:
        description.trim() ||
        'Sajian khas Minang dibuat segar setiap hari dengan bumbu rempah pilihan.',
      shortMeta: isSpicy ? 'Pedas · Rempah asli' : 'Gurih · Tersedia hari ini',
      allergen: allergen.trim() || undefined,
      image,
      available: true,
      tags,
      featured: isFeatured,
      soldToday: 0,
      variants:
        category === 'minuman'
          ? [
              { id: 'reguler', label: 'Reguler (Dingin / Hangat)', priceAdd: 0 },
              { id: 'jumbo', label: 'Gelas Besar', priceAdd: 5000 },
            ]
          : [
              { id: 'reguler', label: 'Porsi Reguler', priceAdd: 0 },
              { id: 'paket-nasi', label: 'Paket Nasi Putih + Lalapan', priceAdd: 10000 },
            ],
      spiceLevels: category === 'minuman' ? [] : ['Tidak Pedas', 'Sedang', 'Pedas Mantap'],
      addons: category === 'minuman' ? [] : DEFAULT_ADDONS,
      quickNotes:
        category === 'minuman'
          ? ['Kurang manis', 'Sedikit es']
          : ['Pisah kuah', 'Tanpa bawang goreng'],
    };

    onSave(newItem);
    setName('');
    setPrice('32000');
    setDescription('');
    setAllergen('');
    setIsSpicy(false);
    setIsFeatured(false);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-menu-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-surface-lowest border border-outline-variant rounded-[20px] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-primary">Katalog Menu</p>
            <h2
              id="add-menu-modal-title"
              className="font-display text-xl font-bold text-on-surface"
            >
              Tambah Menu Baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form tambah menu"
            className="w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-high"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-menu-name" className="text-xs font-semibold text-on-surface">
              Nama Menu
            </label>
            <input
              id="new-menu-name"
              type="text"
              placeholder="Contoh: Dendeng Balado Batokok"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-menu-category" className="text-xs font-semibold text-on-surface">
                Kategori
              </label>
              <select
                id="new-menu-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as MenuCategory)}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="lauk">Lauk Utama</option>
                <option value="minuman">Minuman</option>
                <option value="sayur">Sayur &amp; Sambal</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-menu-price" className="text-xs font-semibold text-on-surface">
                Harga Dasar (Rp)
              </label>
              <input
                id="new-menu-price"
                type="number"
                min={1000}
                step={1000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 font-mono text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-menu-desc" className="text-xs font-semibold text-on-surface">
              Deskripsi Singkat
            </label>
            <textarea
              id="new-menu-desc"
              rows={2}
              placeholder="Jelaskan bahan utama dan cita rasa sajian..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-menu-image" className="text-xs font-semibold text-on-surface">
                Foto Hidangan
              </label>
              <select
                id="new-menu-image"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {IMAGE_PRESETS.map((preset) => (
                  <option key={preset.label} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-menu-allergen" className="text-xs font-semibold text-on-surface">
                Catatan Alergen (Opsional)
              </label>
              <input
                id="new-menu-allergen"
                type="text"
                placeholder="Mis: Mengandung kacang"
                value={allergen}
                onChange={(e) => setAllergen(e.target.value)}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          <div className="flex items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isSpicy}
                onChange={(e) => setIsSpicy(e.target.checked)}
                className="rounded border-outline text-primary focus:ring-primary"
              />
              <span>Cita rasa pedas</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded border-outline text-primary focus:ring-primary"
              />
              <span>Tampilkan di Paling Laris</span>
            </label>
          </div>

          {error && <p className="text-xs font-semibold text-error">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline-variant/60">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-[10px] bg-surface-container border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-high"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              Simpan Menu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
