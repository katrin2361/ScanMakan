import React, { useState } from 'react';
import { Check, Shield, Trash2, UserPlus, Users, X } from 'lucide-react';
import { OWNER_EMAIL } from '../../firebase';
import { AccessRequest, TeamMember, TeamRole } from '../../types';

interface TeamAccessCardProps {
  teamMembers: TeamMember[];
  accessRequests: AccessRequest[];
  isSuperOwner: boolean;
  onAddMember: (member: TeamMember) => Promise<void>;
  onRemoveMember: (email: string) => Promise<void>;
  onApproveRequest: (request: AccessRequest, role: TeamRole) => Promise<void>;
  onRejectRequest: (uid: string) => Promise<void>;
}

const ROLE_LABEL: Record<TeamRole, string> = {
  owner: 'Co-Owner',
  manajer: 'Manajer',
  kasir: 'Kasir / Dapur',
};

export const TeamAccessCard: React.FC<TeamAccessCardProps> = ({
  teamMembers,
  accessRequests,
  isSuperOwner,
  onAddMember,
  onRemoveMember,
  onApproveRequest,
  onRejectRequest,
}) => {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<TeamRole>('kasir');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isSuperOwner) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^/]+@[^/]+\.[^/]+$/.test(cleanEmail)) {
      setError('Masukkan alamat email Google yang valid.');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await onAddMember({
        email: cleanEmail,
        name: name.trim() || cleanEmail.split('@')[0],
        role,
      });
      setEmail('');
      setName('');
      setNotice(`Akses diberikan ke ${cleanEmail}.`);
      window.setTimeout(() => setNotice(null), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambahkan akun.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-surface-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-on-surface flex items-center gap-2">
            <Users size={18} className="text-primary" />
            <span>Akun Tim &amp; Pengelola</span>
          </h2>
          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
            Tambahkan akun Google lain (staf, kasir, atau rekan pemilik) agar bisa masuk ke
            Dashboard tanpa memakai email utama.
          </p>
        </div>
      </div>

      {/* Pending Access Requests */}
      {accessRequests.length > 0 && (
        <div className="bg-surface-low border border-primary/30 rounded-xl p-4 flex flex-col gap-3">
          <p className="text-xs font-semibold text-primary">
            Permintaan Akses Masuk ({accessRequests.length})
          </p>
          <ul className="flex flex-col gap-2">
            {accessRequests.map((req) => (
              <li
                key={req.uid}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface-lowest border border-outline-variant rounded-lg p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {req.displayName}
                  </p>
                  <p className="text-xs font-mono text-on-surface-variant truncate">{req.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => void onApproveRequest(req, 'kasir')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-secondary text-on-secondary text-xs font-semibold hover:opacity-90"
                  >
                    <Check size={13} />
                    <span>Setujui Kasir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onApproveRequest(req, 'owner')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
                  >
                    <Shield size={13} />
                    <span>Co-Owner</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onRejectRequest(req.uid)}
                    aria-label={`Tolak permintaan ${req.email}`}
                    className="p-1.5 rounded-[8px] text-on-surface-variant hover:text-error hover:bg-error-container/50"
                  >
                    <X size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Add Account Form */}
      <form onSubmit={(e) => void handleAdd(e)} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="team-email" className="text-xs font-semibold text-on-surface">
              Email Google
            </label>
            <input
              id="team-email"
              type="email"
              placeholder="Contoh: elizapranawati@gmail.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="team-name" className="text-xs font-semibold text-on-surface">
              Nama Panggilan (Opsional)
            </label>
            <input
              id="team-name"
              type="text"
              placeholder="Contoh: Eliza (Kasir)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5 sm:w-48">
            <label htmlFor="team-role" className="text-xs font-semibold text-on-surface">
              Peran
            </label>
            <select
              id="team-role"
              value={role}
              onChange={(e) => setRole(e.target.value as TeamRole)}
              className="rounded-[10px] border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="kasir">Kasir / Dapur</option>
              <option value="manajer">Manajer</option>
              <option value="owner">Co-Owner</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-60 whitespace-nowrap"
          >
            <UserPlus size={15} />
            <span>{saving ? 'Menyimpan...' : 'Tambah Akun'}</span>
          </button>
        </div>

        {error && <p className="text-xs font-semibold text-error">{error}</p>}
        {notice && (
          <p className="text-xs font-semibold text-on-secondary-container bg-secondary-container/70 rounded-[10px] px-3 py-2">
            {notice}
          </p>
        )}
      </form>

      {/* Active Accounts List */}
      <div className="border-t border-outline-variant/60 pt-4 flex flex-col gap-2">
        <p className="text-xs font-semibold text-on-surface-variant">
          Daftar Akun Terdaftar ({teamMembers.length + 1})
        </p>
        <ul className="flex flex-col gap-1.5">
          <li className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] bg-surface-low border border-outline-variant/70">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface truncate">Pemilik Utama</p>
              <p className="text-xs font-mono text-on-surface-variant truncate">{OWNER_EMAIL}</p>
            </div>
            <span className="text-xs font-semibold text-primary shrink-0">Owner Utama</span>
          </li>

          {teamMembers.map((member) => (
            <li
              key={member.email}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] bg-surface-low border border-outline-variant/70"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-surface truncate">{member.name}</p>
                <p className="text-xs font-mono text-on-surface-variant truncate">
                  {member.email}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {ROLE_LABEL[member.role]}
                </span>
                <button
                  type="button"
                  onClick={() => void onRemoveMember(member.email)}
                  aria-label={`Hapus akses ${member.email}`}
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
