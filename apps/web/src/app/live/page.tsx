'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Heart, Radio } from 'lucide-react';
import { PublicNavbar, PublicFooter } from '@/components/public-shell';
import { VerifiedBadge, SkeletonCard } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import type { LiveStream } from '@vybeme/types';

export default function PublicLivePage() {
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<LiveStream[]>('/streams')
      .then((res) => setStreams(res || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-secondary">
              <Radio className="h-3.5 w-3.5 animate-pulse-soft" />
              Streaming Now
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">
              Explore <span className="font-serif italic font-normal text-gradient">Live</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm text-muted">
              Acoustic nights, rooftop conversations, and head-to-head creator PK battles. Sign in to comment, send animated gifts, and join Party Rooms.
            </p>
          </div>
          <Link href="/app/live" className="btn-primary rounded-full px-6 py-3 text-sm font-semibold">
            Open Live Hub
          </Link>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            : streams.map((s) => (
                <Link
                  key={s.id}
                  href={`/app/live/${s.id}`}
                  className="surface-card surface-card-interactive on-photo group overflow-hidden rounded-3xl transition hover:border-secondary/50"
                >
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={s.coverUrl}
                      alt={s.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[10px] font-bold tracking-wider text-white">
                      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-white" />
                      LIVE
                    </span>
                    <div className="absolute right-4 top-4 flex items-center gap-2 text-xs text-white">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 backdrop-blur-md">
                        <Eye className="h-3 w-3" /> {s.viewerCount.toLocaleString()}
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                        {s.category}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold text-white">{s.title}</h3>
                      <div className="mt-2 flex items-center justify-between text-xs text-white/80">
                        <span className="flex items-center gap-1.5">
                          {s.host.displayName} {s.host.isVerified && <VerifiedBadge />}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="h-3 w-3 text-accent" /> {s.likesCount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
