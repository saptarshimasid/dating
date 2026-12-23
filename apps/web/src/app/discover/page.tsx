'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { PublicNavbar, PublicFooter } from '@/components/public-shell';
import { VerifiedBadge, SkeletonCard } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import type { SafeUserProfile } from '@vybeme/types';

export default function PublicDiscoverPage() {
  const [profiles, setProfiles] = useState<SafeUserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ profiles: SafeUserProfile[] }>('/public/featured')
      .then((res) => setProfiles(res.profiles || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Global Discovery</p>
            <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">
              Meet remarkable <span className="font-serif italic font-normal text-gradient">people</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm text-muted">
              A preview of verified members and creators active across 142 countries. Sign in to unlock AI matching, filters, video calling, and direct messaging.
            </p>
          </div>
          <Link href="/register" className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">
            Join to Connect <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : profiles.map((p) => (
                <Link
                  key={p.id}
                  href="/register"
                  className="surface-card surface-card-interactive on-photo group overflow-hidden rounded-3xl transition hover:border-primary/50"
                >
                  <div className="relative h-72 overflow-hidden">
                    <img
                      src={p.avatarUrl}
                      alt={p.displayName}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                    {p.isOnline && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-success backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-success" />
                        ONLINE
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <h3 className="flex items-center gap-1.5 font-display text-lg font-semibold text-white">
                        {p.displayName}, {p.age}
                        {p.isVerified && <VerifiedBadge />}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-white/75">
                        <MapPin className="h-3 w-3" /> {p.cityLabel}
                      </p>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {p.interests.slice(0, 3).map((tag) => (
                        <span key={tag} className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] text-muted">
                          {tag}
                        </span>
                      ))}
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
