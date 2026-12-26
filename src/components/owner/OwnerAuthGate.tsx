import React, { useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { CheckCircle2, Clock, LogOut, ScanLine, Send, Smartphone, UserPlus } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { AccessRequest } from '../../types';
import { submitAccessRequestInDb } from '../../services/firestoreService';

interface OwnerAuthGateProps {
  user: User | null;
  outletName: string;
  checkingAccess: boolean;
  existingRequest: AccessRequest | null;
  onOpenCustomerPortal: () => void;
}

export const OwnerAuthGate: React.FC<OwnerAuthGateProps> = ({
  user,
  outletName,
  checkingAccess,
  existingRequest,
  onOpenCustomerPortal,
}) => {
  const [loading, setLoading] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [requestDone, setRequestDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Login dibatalkan.');
      } else if (msg.includes('unauthorized-domain')) {
        setErrorMsg(
          'Domain ini belum ditambahkan ke Authorized Domains di Firebase Console (Authentication → Settings).'
        );
      } else {
        setErrorMsg('Gagal masuk dengan Google. Silakan coba kembali.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAccess = async () => {
    if (!user?.email) return;
    setRequesting(true);
    setErrorMsg(null);
    try {
      await submitAccessRequestInDb({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0],
      });
      setRequestDone(true);
    } catch {
      setErrorMsg('Gagal mengirim permintaan akses. Silakan coba lagi.');
    } finally {
      setRequesting(false);
    }
  };

  const hasPendingRequest = Boolean(existingRequest || requestDone);

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface-lowest border border-outline-variant rounded-[20px] p-7 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2.5">
          <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center">
            <ScanLine size={24} strokeWidth={2} />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-on-surface">
              Dashboard Pengelola
            </h1>
            <p className="text-xs text-on-surface-variant mt-0.5">{outletName}</p>
          </div>
        </div>

        {user ? (
          <div className="flex flex-col gap-3.5">
            {checkingAccess ? (
              <p className="text-xs text-on-surface-variant text-center py-3">
                Memeriksa hak akses akun...
              </p>
            ) : hasPendingRequest ? (
              <div className="bg-surface-low border border-outline-variant rounded-xl p-4 flex flex-col gap-2 text-center">
                <div className="flex items-center justify-center gap-1.5 text-primary text-xs font-semibold">
                  {requestDone ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                  <span>Menunggu Persetujuan Pemilik</span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Permintaan akses untuk <strong className="font-mono text-on-surface">{user.email}</strong> telah terkirim. Begitu disetujui pemilik di menu <strong>Pengaturan → Akun Tim</strong>, halaman ini otomatis terbuka.
                </p>
              </div>
            ) : (
              <div className="bg-surface-low border border-outline-variant rounded-xl p-4 flex flex-col gap-2.5 text-center">
                <div className="flex items-center justify-center gap-1.5 text-primary text-xs font-semibold">
                  <UserPlus size={15} />
                  <span>Akun Belum Terdaftar di Tim</span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Anda masuk sebagai <strong className="font-mono text-on-surface">{user.email}</strong>. Minta pemilik menambahkan email ini di <strong>Pengaturan → Akun Tim</strong>, atau ajukan akses langsung dari tombol di bawah.
                </p>
                <button
                  type="button"
                  disabled={requesting}
                  onClick={() => void handleRequestAccess()}
                  className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-60"
                >
                  <Send size={14} />
                  <span>{requesting ? 'Mengirim permintaan...' : 'Ajukan Akses Pengelola'}</span>
                </button>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs font-medium text-error text-center bg-error-container/50 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-high"
            >
              <LogOut size={14} />
              <span>Ganti Akun Google</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-on-surface-variant text-center leading-relaxed">
              Masuk dengan akun Google pemilik atau staf terdaftar untuk mengelola meja, menu, QR,
              dan menerima pesanan dari HP pelanggan secara real-time.
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleLogin()}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1H12v2.9h5.35c-.23 1.4-1.65 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.56-2.46C16.68 3.66 14.54 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c6.93 0 9.6-4.86 9.6-7.38 0-.5-.05-.88-.12-1.26-.04-.2-.09-.38-.13-.51Z"
                />
              </svg>
              <span>{loading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
            </button>

            {errorMsg && (
              <p className="text-xs font-medium text-error text-center bg-error-container/50 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}
          </div>
        )}

        <div className="pt-4 border-t border-outline-variant/60 flex flex-col gap-2 items-center">
          <p className="text-[11px] text-on-surface-variant text-center">
            Pelanggan tidak perlu login untuk scan QR dan memesan.
          </p>
          <button
            type="button"
            onClick={onOpenCustomerPortal}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <Smartphone size={14} />
            <span>Buka Portal Customer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
