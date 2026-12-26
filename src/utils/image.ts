const DEFAULT_MAX_DIMENSION = 520;
const DEFAULT_MAX_DATA_URL_LENGTH = 160000;

export async function compressImageFileToDataUrl(
  file: File,
  options?: { maxDimension?: number; maxDataUrlLength?: number; initialQuality?: number }
): Promise<{ dataUrl: string; sizeKb: number }> {
  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const maxDataUrlLength = options?.maxDataUrlLength ?? DEFAULT_MAX_DATA_URL_LENGTH;

  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran file terlalu besar (maksimal 12 MB).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('File gambar tidak dapat diproses.'));
    image.src = rawDataUrl;
  });

  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  let width = Math.max(1, Math.round(img.width * scale));
  let height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }

  let quality = options?.initialQuality ?? 0.8;
  let dataUrl = '';

  for (let attempt = 0; attempt < 6; attempt += 1) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= maxDataUrlLength) {
      break;
    }
    quality = Math.max(0.45, quality - 0.1);
    width = Math.max(240, Math.round(width * 0.84));
    height = Math.max(240, Math.round(height * 0.84));
  }

  if (dataUrl.length > 245000) {
    throw new Error('Gambar masih terlalu besar setelah dikompres. Coba file lain.');
  }

  const approxBytes = Math.round((dataUrl.length * 3) / 4);
  return {
    dataUrl,
    sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
  };
}

export function slugifyCategoryLabel(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 36);
}
