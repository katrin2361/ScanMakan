import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'Terjadi kesalahan tidak terduga.';
    let friendly = raw;
    let isQuotaError = raw.includes('Quota exceeded');

    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        isQuotaError = parsed.error.includes('Quota exceeded');
        if (parsed.error.includes('Missing or insufficient permissions')) {
          friendly = `Akses database ditolak (${parsed.operationType ?? 'operasi'} pada ${parsed.path ?? 'data'}). Pastikan akun pemilik sudah masuk.`;
        } else {
          friendly = parsed.error;
        }
      }
    } catch {
      // Plain error message
    }

    return { hasError: true, message: friendly, isQuotaError };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      const quotaUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-surface-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-error-container text-error flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-on-surface">
                Terjadi Gangguan Koneksi Data
              </h1>
              <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
                {this.state.message}
              </p>
              {this.state.isQuotaError && (
                <p className="text-xs text-on-surface-variant mt-2">
                  Kuota harian gratis Firestore akan direset besok (tengah malam waktu Pasifik).{' '}
                  <a
                    href={quotaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary font-semibold underline"
                  >
                    Lihat status kuota
                  </a>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              <RotateCcw size={15} />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
