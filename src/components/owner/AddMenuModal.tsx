import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Plus, Trash2, Upload, X } from 'lucide-react';
import { DEFAULT_ADDONS, IMAGES } from '../../data/seed';
import { CategoryItem, MenuCategory, MenuItem } from '../../types';
import { compressImageFileToDataUrl, slugifyCategoryLabel } from '../../utils/image';
import { FoodImage } from '../FoodImage';

interface AddMenuModalProps {
  open: boolean;
  categories: CategoryItem[];
  onClose: () => void;
  onSave: (item: MenuItem) => void;
  onAddCategory: (category: CategoryItem) => Promise<void> | void;
}

const IMAGE_PRESETS = [
  { label: 'Rendang', value: IMAGES.rendang },
  { label: 'Ayam Pop', value: IMAGES.ayamPop },
  { label: 'Gulai', value: IMAGES.gulaiTunjang },
  { label: 'Teh Talua', value: IMAGES.tehTalua },
  { label: 'Es Jeruk', value: IMAGES.esJerukNipis },
];

export const AddMenuModal: React.FC<AddMenuModalProps> = ({
  open,
  categories,
  onClose,
  onSave,
  onAddCategory,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>(categories[0]?.id ?? 'lauk');
  const [price, setPrice] = useState('32000');
  const [description, setDescription] = useState('');
  const [allergen, setAllergen] = useState('');
  const [image, setImage] = useState<string>('');
  const [imageInfo, setImageInfo] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isSpicy, setIsSpicy] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [error, setError] = useState('');

  // Inline quick-add category state
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatIsDrink, setNewCatIsDrink] = useState(false);
  const [catError, setCatError] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  if (!open) return null;

  const selectedCategoryObj = categories.find((c) => c.id === category);
  const isDrinkCategory = Boolean(selectedCategoryObj?.isDrink || category === 'minuman');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    setError('');
    try {
      const { dataUrl, sizeKb } = await compressImageFileToDataUrl(file);
      setImage(dataUrl);
      setImageInfo(`${file.name} · ${sizeKb} KB (siap disimpan)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengolah foto.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreateCategory = async () => {
    const label = newCatLabel.trim();
    if (!label) {
      setCatError('Nama kategori wajib diisi.');
      return;
    }
    const slug = slugifyCategoryLabel(label);
    if (!slug) {
      setCatError('Gunakan huruf atau angka untuk nama kategori.');
      return;
    }
    if (categories.some((c) => c.id === slug)) {
      setCategory(slug);
      setShowAddCat(false);
      setNewCatLabel('');
      setCatError('');
      return;
    }
    setSavingCat(true);
    setCatError('');
    try {
      const nextOrder =
        categories.reduce((max, c) => Math.max(max, c.order), 0) + 1;
      await onAddCategory({
        id: slug,
        label: label.slice(0, 40),
        order: nextOrder,
        isDrink: newCatIsDrink,
      });
      setCategory(slug);
      setNewCatLabel('');
      setNewCatIsDrink(false);
      setShowAddCat(false);
    } catch {
      setCatError('Gagal menyimpan kategori baru.');
    } finally {
      setSavingCat(false);
    }
  };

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

    const safeCatId = category || categories[0]?.id || 'lauk';

    const newItem: MenuItem = {
      id: `menu-${Date.now()}`,
      name: trimmedName,
      shortName: trimmedName.split(' ').slice(0, 2).join(' '),
      category: safeCatId,
      price: parsedPrice,
      description:
        description.trim() ||
        'Sajian spesial dibuat segar setiap hari dengan bumbu pilihan.',
      shortMeta: isSpicy ? 'Pedas · Rempah asli' : 'Gurih · Tersedia hari ini',
      allergen: allergen.trim() || undefined,
      image: image || undefined,
      available: true,
      tags,
      featured: isFeatured,
      soldToday: 0,
      variants: isDrinkCategory
        ? [
            { id: 'reguler', label: 'Reguler (Dingin / Hangat)', priceAdd: 0 },
            { id: 'jumbo', label: 'Gelas Besar', priceAdd: 5000 },
          ]
        : [
            { id: 'reguler', label: 'Porsi Reguler', priceAdd: 0 },
            { id: 'paket-nasi', label: 'Paket Nasi Putih + Lalapan', priceAdd: 10000 },
          ],
      spiceLevels: isDrinkCategory ? [] : ['Tidak Pedas', 'Sedang', 'Pedas Mantap'],
      addons: isDrinkCategory ? [] : DEFAULT_ADDONS,
      quickNotes: isDrinkCategory
        ? ['Kurang manis', 'Sedikit es']
        : ['Pisah kuah', 'Tanpa bawang goreng'],
    };

    onSave(newItem);
    setName('');
    setPrice('32000');
    setDescription('');
    setAllergen('');
    setImage('');
    setImageInfo(null);
    setIsSpicy(false);
    setIsFeatured(false);
    setShowAddCat(false);
    setNewCatLabel('');
    setCatError('');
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
              placeholder="Contoh: Nasi Goreng Kampung"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="new-menu-category" className="text-xs font-semibold text-on-surface">
                  Kategori
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCat((s) => !s);
                    setCatError('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <Plus size={13} />
                  <span>{showAddCat ? 'Tutup' : 'Tambah Kategori'}</span>
                </button>
              </div>
              <select
                id="new-menu-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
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

          {/* Inline Add New Category Panel */}
          {showAddCat && (
            <div className="bg-surface-low border border-outline-variant rounded-xl p-3.5 flex flex-col gap-2.5">
              <p className="text-xs font-semibold text-on-surface">Buat Kategori Menu Baru</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Mis: Camilan, Nasi & Mie, Dessert"
                  value={newCatLabel}
                  onChange={(e) => {
                    setNewCatLabel(e.target.value);
                    if (catError) setCatError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleCreateCategory();
                    }
                  }}
                  maxLength={40}
                  className="flex-1 min-w-0 rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button
                  type="button"
                  disabled={savingCat}
                  onClick={() => void handleCreateCategory()}
                  className="px-3.5 py-2 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-60 whitespace-nowrap"
                >
                  {savingCat ? '...' : 'Simpan'}
                </button>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCatIsDrink}
                  onChange={(e) => setNewCatIsDrink(e.target.checked)}
                  className="rounded border-outline text-primary focus:ring-primary"
                />
                <span>Kategori minuman (tanpa pilihan level pedas)</span>
              </label>
              {catError && <p className="text-xs font-semibold text-error">{catError}</p>}
            </div>
          )}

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

          {/* Photo Upload */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-on-surface">Foto Hidangan</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            {image ? (
              <div className="flex items-center gap-3.5 p-3 rounded-xl border border-outline-variant bg-surface-low">
                <FoodImage
                  src={image}
                  alt="Pratinjau foto hidangan"
                  className="w-20 h-20 rounded-[12px] object-cover shrink-0 border border-outline-variant/60"
                  iconSize={24}
                />
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <p className="text-xs font-medium text-on-surface-variant truncate">
                    {imageInfo ?? 'Foto dipilih'}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-surface-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container"
                    >
                      <Upload size={13} />
                      <span>Ganti Foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImage('');
                        setImageInfo(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] text-xs font-semibold text-error hover:bg-error-container/50"
                    >
                      <Trash2 size={13} />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex flex-col items-center justify-center gap-2 px-4 py-5 rounded-xl border border-dashed border-outline-variant bg-surface-low hover:border-primary/70 hover:bg-surface-container/60 transition-colors cursor-pointer disabled:opacity-60"
              >
                {uploadingImage ? (
                  <Loader2 size={22} className="text-primary animate-spin" />
                ) : (
                  <ImagePlus size={22} className="text-primary" />
                )}
                <div className="text-center">
                  <p className="text-xs font-semibold text-on-surface">
                    {uploadingImage ? 'Mengompres foto...' : 'Upload Foto dari Perangkat'}
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    JPG, PNG, atau WebP · Otomatis diperkecil agar cepat dimuat di HP
                  </p>
                </div>
              </button>
            )}

            {/* Quick Sample Thumbnails */}
            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              <span className="text-[11px] text-on-surface-variant">Atau contoh cepat:</span>
              {IMAGE_PRESETS.map((preset) => {
                const selected = image === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setImage(preset.value);
                      setImageInfo(`Foto contoh: ${preset.label}`);
                    }}
                    className={`inline-flex items-center gap-1.5 pr-2 pl-0.5 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-primary bg-surface-container text-primary'
                        : 'border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-primary/50'
                    }`}
                  >
                    <img
                      src={preset.value}
                      alt=""
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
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

          <div className="flex items-center gap-5 pt-1 flex-wrap">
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
              disabled={uploadingImage}
              className="px-5 py-2.5 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-60"
            >
              Simpan Menu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
