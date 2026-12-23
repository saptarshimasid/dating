'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Clock, Star, Video } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { SafeUserProfile, VideoCallSession } from '@vybeme/types';

export default function VideoCallsPage() {
  const router = useRouter();
  const pushToast = useAppStore((s) => s.pushToast);
  const [calls, setCalls] = useState<VideoCallSession[]>([]);
  const [profiles, setProfiles] = useState<SafeUserProfile[]>([]);

  useEffect(() => {
    apiFetch<VideoCallSession[]>('/calls').then(setCalls).catch(() => {});
    apiFetch<SafeUserProfile[]>('/discovery/profiles?filter=online').then(setProfiles).catch(() => {});
  }, []);

  async function initiate(calleeId: string) {
    try {
      const res = await apiFetch<{ call: { id: string } }>('/calls/initiate', {
        method: 'POST',
        body: JSON.stringify({ calleeId }),
      });
      router.push(`/app/calls/${res.call.id}`);
    } catch (err) {
      pushToast({ title: 'Unable to call', description: (err as Error).message, tone: 'error' });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Video Calls</h1>
        <p className="mt-1 text-sm text-muted">
          1-to-1 private video calling with server-side billing, LiveKit token adapter, in-call gifts & live translation.
        </p>
      </div>

      <section>
        <h2 className="mb-4 font-display text-lg font-semibold text-white">Available Right Now</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {profiles.slice(0, 4).map((p) => (
            <div key={p.id} className="surface-card flex flex-col items-center rounded-3xl p-5 text-center">
              <div className="relative h-20 w-20">
                <img src={p.avatarUrl} alt={p.displayName} className="h-full w-full rounded-full object-cover ring-2 ring-primary/40" />
                <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-surface bg-success" />
              </div>
              <p className="mt-3 font-display text-base font-semibold text-white">{p.displayName}</p>
              <p className="text-xs text-muted">{p.isCreator ? `${p.creatorRatePerMin} coins/min` : '40 coins/min'}</p>
              <button
                onClick={() => initiate(p.id)}
                className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
              >
                <Video className="h-3.5 w-3.5" /> Start Video Call
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="surface-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-white">Call History</h2>
        <div className="mt-4 divide-y divide-white/[0.06]">
          {calls.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No calls yet.</p>
          ) : (
            calls.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-3">
                  <img src={c.callee.avatarUrl} alt={c.callee.displayName} className="h-11 w-11 rounded-full object-cover" />
                  <div>
                    <p className="text-sm font-semibold text-white">{c.callee.displayName}</p>
                    <p className="flex items-center gap-2 text-xs text-muted">
                      <Clock className="h-3 w-3" /> {c.billedMinutes} min · {c.totalCoinsCharged} coins · {c.status}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {c.status === 'CONNECTED' || c.status === 'RINGING' ? (
                    <Link href={`/app/calls/${c.id}`} className="btn-primary rounded-full px-4 py-1.5 text-xs font-semibold">
                      Rejoin
                    </Link>
                  ) : (
                    <button onClick={() => initiate(c.calleeId)} className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-white hover:bg-white/5">
                      Call Again
                    </button>
                  )}
                  <span className="flex items-center gap-1 text-xs text-warning">
                    <Star className="h-3 w-3 fill-warning" /> {c.billedMinutes > 0 ? 'Rated' : '—'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
