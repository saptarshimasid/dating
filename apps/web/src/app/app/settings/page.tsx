'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Laptop, Shield, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { SafeUserProfile } from '@vybeme/types';

export default function SettingsPage() {
  const router = useRouter();
  const clearSession = useAppStore((s) => s.clearSession);
  const pushToast = useAppStore((s) => s.pushToast);

  const [sessions, setSessions] = useState<{ id: string; userAgent: string; ipAddress: string; createdAt: string }[]>([]);
  const [blocks, setBlocks] = useState<SafeUserProfile[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    apiFetch<typeof sessions>('/auth/sessions').then(setSessions).catch(() => {});
    apiFetch<SafeUserProfile[]>('/blocks/me').then(setBlocks).catch(() => {});
  }, []);

  async function revoke(id: string) {
    await apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' }).catch(() => {});
    setSessions((prev) => prev.filter((s) => s.id !== id));
    pushToast({ title: 'Device session revoked', tone: 'success' });
  }

  async function unblock(id: string) {
    await apiFetch(`/users/${id}/block`, { method: 'DELETE' }).catch(() => {});
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    pushToast({ title: 'User unblocked', tone: 'success' });
  }

  async function deleteAccount() {
    await apiFetch('/auth/account', { method: 'DELETE' }).catch(() => {});
    clearSession();
    router.push('/');
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Settings & Privacy</h1>
        <p className="text-sm text-muted">Manage active devices, blocked accounts, and account lifecycle.</p>
      </div>

      {/* Active Sessions */}
      <section className="surface-card rounded-3xl p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
          <Laptop className="h-5 w-5 text-primary" /> Active Devices & Sessions
        </h2>
        <div className="mt-4 divide-y divide-white/[0.06]">
          {sessions.length === 0 ? (
            <p className="py-3 text-xs text-muted">Current session active.</p>
          ) : (
            sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-white">{s.userAgent}</p>
                  <p className="text-[11px] text-muted">{s.ipAddress} · {new Date(s.createdAt).toLocaleString()}</p>
                </div>
                <button onClick={() => revoke(s.id)} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-accent hover:bg-accent/10">
                  Revoke
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Blocked Users */}
      <section className="surface-card rounded-3xl p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
          <Shield className="h-5 w-5 text-success" /> Blocked Users
        </h2>
        <div className="mt-4 space-y-2.5">
          {blocks.length === 0 ? (
            <p className="text-xs text-muted">You haven&apos;t blocked anyone.</p>
          ) : (
            blocks.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-4 py-2.5">
                <span className="text-sm text-white">{b.displayName}</span>
                <button onClick={() => unblock(b.id)} className="text-xs font-medium text-primary hover:underline">
                  Unblock
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Account Deletion */}
      <section className="rounded-3xl border border-accent/35 bg-accent/[0.06] p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-accent">
          <Trash2 className="h-5 w-5" /> Delete Account
        </h2>
        <p className="mt-1 text-xs text-muted">
          This permanently anonymizes your profile, revokes all active refresh tokens, and ends your sessions.
        </p>
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} className="mt-4 rounded-xl border border-accent/50 px-4 py-2 text-xs font-semibold text-accent hover:bg-accent/15">
            Request Account Deletion
          </button>
        ) : (
          <div className="mt-4 flex gap-3">
            <button onClick={deleteAccount} className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white">
              Confirm Permanent Deletion
            </button>
            <button onClick={() => setConfirmDelete(false)} className="rounded-xl border border-white/15 px-4 py-2 text-xs text-muted">
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
