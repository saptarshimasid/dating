'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, Heart, Plus, Radio, Swords } from 'lucide-react';
import { VerifiedBadge } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { LiveStream } from '@vybeme/types';

export default function AppLiveHubPage() {
  const router = useRouter();
  const pushToast = useAppStore((s) => s.pushToast);
  const [streams, setStreams] = useState<(LiveStream & { activePkBattle?: { scoreA: number; scoreB: number } | null })[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Music');

  useEffect(() => {
    apiFetch<typeof streams>('/streams').then(setStreams).catch(() => {});
  }, []);

  async function goLive(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch<LiveStream>('/streams', {
        method: 'POST',
        body: JSON.stringify({ title, category, coverUrl: '/images/live-acoustic.jpg', tags: [category, 'Live'] }),
      });
      pushToast({ title: 'You are LIVE!', tone: 'success' });
      router.push(`/app/live/${created.id}`);
    } catch (err) {
      pushToast({ title: 'Could not start stream', description: (err as Error).message, tone: 'error' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Live Streams & PK Battles</h1>
          <p className="mt-1 text-sm text-muted">Watch live hosts, join real-time chat, send animated gifts, and cheer PK battles.</p>
        </div>
        <button onClick={() => setShowCreate((v) => !v)} className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Go Live
        </button>
      </div>

      {showCreate && (
        <form onSubmit={goLive} className="surface-card grid gap-3 rounded-3xl p-5 sm:grid-cols-[1fr_180px_auto]">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Stream title (e.g. Late-night vinyl & chat)" className="rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-sm text-white outline-none">
            {['Music', 'Lifestyle', 'Fashion', 'Gaming', 'Travel', 'Talk'].map((c) => <option key={c}>{c}</option>)}
          </select>
          <button type="submit" className="btn-primary rounded-xl px-6 py-2.5 text-sm font-semibold">Start Stream</button>
        </form>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {streams.map((s) => (
          <Link key={s.id} href={`/app/live/${s.id}`} className="surface-card surface-card-interactive on-photo group overflow-hidden rounded-3xl transition hover:border-secondary/50">
            <div className="relative h-64 overflow-hidden">
              <img src={s.coverUrl} alt={s.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
              <div className="absolute left-3 top-3 flex gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-white">
                  <Radio className="h-3 w-3" /> LIVE
                </span>
                {s.activePkBattle && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning px-2.5 py-1 text-[10px] font-bold text-black">
                    <Swords className="h-3 w-3" /> PK
                  </span>
                )}
              </div>
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-white backdrop-blur-md">
                <Eye className="h-3 w-3" /> {s.viewerCount.toLocaleString()}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="font-display text-lg font-semibold text-white">{s.title}</h3>
                <div className="mt-1.5 flex items-center justify-between text-xs text-white/80">
                  <span className="flex items-center gap-1.5">{s.host.displayName} {s.host.isVerified && <VerifiedBadge />}</span>
                  <span className="flex items-center gap-1"><Heart className="h-3 w-3 text-accent" /> {s.likesCount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
