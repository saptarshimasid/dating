'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  MessageCircle,
  Search,
  ShieldAlert,
  UserPlus,
  UserCheck,
  Video,
} from 'lucide-react';
import { INTERESTS_CATALOG, LANGUAGES_CATALOG } from '@vybeme/config';
import { ReportModal, SkeletonCard, VerifiedBadge } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { SafeUserProfile } from '@vybeme/types';

type DiscoverUser = SafeUserProfile & {
  compatibilityScore?: number;
  matchReason?: string;
  isFollowing?: boolean;
};

const TABS = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'online', label: 'Online' },
  { key: 'verified', label: 'Verified' },
  { key: 'creators', label: 'Creators' },
  { key: 'new', label: 'New' },
  { key: 'popular', label: 'Popular' },
];

export default function DiscoverPage() {
  const router = useRouter();
  const pushToast = useAppStore((s) => s.pushToast);

  const [tab, setTab] = useState('recommended');
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('All');
  const [interest, setInterest] = useState('All');
  const [profiles, setProfiles] = useState<DiscoverUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportTarget, setReportTarget] = useState<DiscoverUser | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ filter: tab });
      if (search.trim()) qs.set('search', search.trim());
      if (language !== 'All') qs.set('language', language);
      if (interest !== 'All') qs.set('interest', interest);
      const data = await apiFetch<DiscoverUser[]>(`/discovery/profiles?${qs.toString()}`);
      setProfiles(data);
    } catch (err) {
      pushToast({ title: 'Discovery error', description: (err as Error).message, tone: 'error' });
    } finally {
      setLoading(false);
    }
  }, [tab, search, language, interest, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleFollow(id: string) {
    try {
      const res = await apiFetch<{ following: boolean }>(`/users/${id}/follow`, { method: 'POST' });
      setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, isFollowing: res.following } : p)));
    } catch (err) {
      pushToast({ title: 'Error', description: (err as Error).message, tone: 'error' });
    }
  }

  async function startCall(peer: DiscoverUser) {
    try {
      const res = await apiFetch<{ call: { id: string } }>('/calls/initiate', {
        method: 'POST',
        body: JSON.stringify({ calleeId: peer.id }),
      });
      router.push(`/app/calls/${res.call.id}`);
    } catch (err) {
      pushToast({ title: 'Cannot start call', description: (err as Error).message, tone: 'error' });
    }
  }

  async function openChat(peerId: string) {
    try {
      const res = await apiFetch<{ id: string }>(`/conversations/with/${peerId}`, { method: 'POST' });
      router.push(`/app/messages?conv=${res.id}`);
    } catch (err) {
      pushToast({ title: 'Cannot open chat', description: (err as Error).message, tone: 'error' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Discover</h1>
          <p className="mt-1 text-sm text-muted">
            Compatibility-ranked adults worldwide. Coarse city labels only — exact location stays private.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, vibe, interest..."
            className="w-full rounded-xl border border-white/10 bg-surface py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              tab === t.key ? 'bg-primary text-white' : 'border border-white/10 bg-surface text-muted hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="ml-auto rounded-full border border-white/10 bg-surface px-3.5 py-1.5 text-xs text-white outline-none"
        >
          <option value="All">All Languages</option>
          {LANGUAGES_CATALOG.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>

        <select
          value={interest}
          onChange={(e) => setInterest(e.target.value)}
          className="rounded-full border border-white/10 bg-surface px-3.5 py-1.5 text-xs text-white outline-none"
        >
          <option value="All">All Interests</option>
          {INTERESTS_CATALOG.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
      </div>

      {/* Profile Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center">
          <p className="font-display text-lg font-semibold text-white">No profiles match those filters</p>
          <p className="mt-1 text-sm text-muted">Try clearing your language or interest filter.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {profiles.map((p) => (
            <div key={p.id} className="surface-card surface-card-interactive on-photo group flex flex-col overflow-hidden rounded-3xl">
              <div className="relative h-64 overflow-hidden">
                <img
                  src={p.avatarUrl}
                  alt={p.displayName}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                {p.isOnline && (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-success backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" /> ONLINE
                  </span>
                )}
                {p.compatibilityScore && (
                  <span className="absolute right-3 top-3 rounded-full bg-primary/85 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                    {p.compatibilityScore}% Match
                  </span>
                )}
                <button
                  onClick={() => setReportTarget(p)}
                  aria-label={`Report ${p.displayName}`}
                  className="absolute right-3 top-12 rounded-full bg-black/50 p-1.5 text-white/70 opacity-0 backdrop-blur-md transition hover:text-accent group-hover:opacity-100"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                </button>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h3 className="flex items-center gap-1.5 font-display text-lg font-semibold text-white">
                    {p.displayName}, {p.age} {p.isVerified && <VerifiedBadge />}
                  </h3>
                  <p className="flex items-center gap-1 text-xs text-white/75">
                    <MapPin className="h-3 w-3" /> {p.cityLabel}
                    {p.isCreator && ` · ${p.creatorRatePerMin} coins/min`}
                  </p>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <p className="line-clamp-2 text-xs text-muted">{p.matchReason || p.bio}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.interests.slice(0, 3).map((tag) => (
                    <span key={tag} className="rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] text-white/80">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex gap-2 pt-4">
                  <button
                    onClick={() => startCall(p)}
                    className="btn-primary flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
                  >
                    <Video className="h-3.5 w-3.5" /> Video Call
                  </button>
                  <button
                    onClick={() => openChat(p.id)}
                    aria-label="Message"
                    className="rounded-xl border border-white/10 bg-white/5 p-2 text-white hover:bg-white/10"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => toggleFollow(p.id)}
                    aria-label={p.isFollowing ? 'Unfollow' : 'Follow'}
                    className={`rounded-xl border p-2 transition ${
                      p.isFollowing
                        ? 'border-success/40 bg-success/15 text-success'
                        : 'border-white/10 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    {p.isFollowing ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetUserId={reportTarget?.id}
        targetName={reportTarget?.displayName || ''}
        onBlocked={load}
      />
    </div>
  );
}
