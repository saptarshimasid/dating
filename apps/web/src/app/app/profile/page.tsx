'use client';

import { useState } from 'react';
import { CheckCircle2, Save, ShieldCheck } from 'lucide-react';
import { VerifiedBadge } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { SafeUserProfile } from '@vybeme/types';

export default function MyProfilePage() {
  const user = useAppStore((s) => s.user);
  const updateUser = useAppStore((s) => s.updateUser);
  const pushToast = useAppStore((s) => s.pushToast);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [cityLabel, setCityLabel] = useState(user?.cityLabel || '');
  const [country, setCountry] = useState(user?.country || '');
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiFetch<SafeUserProfile & { email?: string }>('/profile/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName, bio, cityLabel, country }),
      });
      updateUser(updated);
      pushToast({ title: 'Profile saved!', tone: 'success' });
    } catch (err) {
      pushToast({ title: 'Error', description: (err as Error).message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function requestVerification() {
    const res = await apiFetch<{ status: string }>('/profile/verification-request', { method: 'POST' }).catch(() => null);
    if (res && user) {
      updateUser({ ...user, verificationStatus: res.status as typeof user.verificationStatus });
      pushToast({ title: 'Verification requested', description: 'Moderators will review your profile shortly.', tone: 'success' });
    }
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="surface-card flex flex-col items-center gap-5 rounded-[2rem] p-7 sm:flex-row">
        <img src={user.avatarUrl} alt={user.displayName} className="h-24 w-24 rounded-full object-cover ring-2 ring-primary/50" />
        <div className="flex-1 text-center sm:text-left">
          <h1 className="flex items-center justify-center gap-2 font-display text-2xl font-bold text-white sm:justify-start">
            {user.displayName} {user.isVerified && <VerifiedBadge size="md" />}
          </h1>
          <p className="text-sm text-muted">@{user.handle} · {user.cityLabel} · Role: {user.role}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs text-white/80 sm:justify-start">
            <span><strong>{user.followersCount}</strong> Followers</span>
            <span><strong>{user.followingCount}</strong> Following</span>
            <span><strong>{user.profileCompleteness}%</strong> Complete</span>
          </div>
        </div>
        {!user.isVerified && (
          <button onClick={requestVerification} className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-400/10 px-4 py-2 text-xs font-medium text-sky-300">
            <ShieldCheck className="h-4 w-4" />
            {user.verificationStatus === 'PENDING' ? 'Review Pending' : 'Verify Profile'}
          </button>
        )}
      </div>

      <form onSubmit={save} className="surface-card space-y-4 rounded-[2rem] p-7">
        <h2 className="font-display text-lg font-semibold text-white">Edit Profile Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs text-muted">Display Name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary" />
          </div>
          <div>
            <label className="text-xs text-muted">City Label (Coarse only)</label>
            <input value={cityLabel} onChange={(e) => setCityLabel(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary" />
          </div>
        </div>
        <div>
          <label className="text-xs text-muted">Country</label>
          <input value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary" />
        </div>
        <div>
          <label className="text-xs text-muted">Bio</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 p-3.5 text-sm text-white outline-none focus:border-primary" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-success">
            <CheckCircle2 className="h-4 w-4" /> Exact GPS never shared
          </span>
          <button type="submit" disabled={saving} className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
