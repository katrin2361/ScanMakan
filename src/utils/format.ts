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
    return `https://scanmakan.id/m/rasa-minang?view=customer&meja=${encodeURIComponent(code)}&mode=${encodeURIComponent(mode)}`;
  }
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('view', 'customer');
  url.searchParams.set('meja', code);
  url.searchParams.set('mode', mode);
  return url.toString();
}
