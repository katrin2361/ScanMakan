export function formatRp(num: number): string {
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  return 'Rp ' + safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatTimeId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function padTableCode(n: number): string {
  return String(Math.max(1, n)).padStart(2, '0');
}

export function getTableQrUrl(code: string, mode: string): string {
  if (typeof window === 'undefined') {
    return `https://scanmakan.id/m/rasa-minang?meja=${encodeURIComponent(code)}&mode=${mode}`;
  }
  const url = new URL(window.location.href);
  url.searchParams.set('view', 'customer');
  url.searchParams.set('meja', code);
  url.searchParams.set('mode', mode);
  return url.toString();
}

export interface QrCell {
  r: number;
  c: number;
}

export function buildQrMatrix(seed: number): { grid: number; modules: QrCell[] } {
  const grid = 21;
  const modules: QrCell[] = [];

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= grid - 7) || (r >= grid - 7 && c < 7);

  let hash = Math.abs(seed) * 97 + 13;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      if (isFinder(r, c)) continue;
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) modules.push({ r, c });
        continue;
      }
      hash = (hash * 1103515245 + 12345) & 0x7fffffff;
      if ((hash >> 16) % 2 === 0) {
        modules.push({ r, c });
      }
    }
  }
  return { grid, modules };
}
