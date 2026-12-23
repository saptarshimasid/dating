'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Coins,
  Eye,
  Radio,
  Shuffle,
  Sparkles,
  Users,
  Video,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';
import { VerifiedBadge, SkeletonCard } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { ConversationSummary, LiveStream, PartyRoom, SafeUserProfile } from '@vybeme/types';

export default function DashboardHomePage() {
  const user = useAppStore((s) => s.user);
  const wallet = useAppStore((s) => s.wallet);
  const pushToast = useAppStore((s) => s.pushToast);

  const [profiles, setProfiles] = useState<(SafeUserProfile & { compatibilityScore?: number })[]>([]);
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [rooms, setRooms] = useState<PartyRoom[]>([]);
  const [convos, setConvos] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkedIn, setCheckedIn] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch<(SafeUserProfile & { compatibilityScore?: number })[]>('/discovery/profiles?filter=recommended'),
      apiFetch<LiveStream[]>('/streams'),
      apiFetch<PartyRoom[]>('/party-rooms'),
      apiFetch<ConversationSummary[]>('/conversations'),
    ])
      .then(([p, s, r, c]) => {
        setProfiles(p);
        setStreams(s);
        setRooms(r);
        setConvos(c);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="on-photo relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#1C1232] via-[#141321] to-[#201122] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-primary/25 blur-[90px]" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Good evening
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
              Welcome back, {user?.displayName?.split(' ')[0]}
            </h1>
            <p className="mt-1.5 max-w-lg text-sm text-muted">
              {profiles.filter((p) => p.isOnline).length} matched profiles are online and {streams.length} live streams are happening right now.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/app/match" className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
                <Shuffle className="h-4 w-4" /> Random Video Match
              </Link>
              <Link href="/app/live" className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10">
                Explore Live
              </Link>
            </div>
          </div>

          {/* Wallet + Daily Engagement Widget */}
          <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
            <Link href="/app/wallet" className="glass flex items-center gap-3 rounded-2xl px-5 py-3.5 hover:border-warning/40">
              <Coins className="h-5 w-5 text-warning" />
              <div>
                <p className="text-[11px] text-muted">Wallet Balance</p>
                <p className="font-display text-lg font-bold text-white">
                  {(wallet?.coins ?? 0).toLocaleString()} coins
                </p>
              </div>
            </Link>
            <button
              onClick={() => {
                setCheckedIn(true);
                pushToast({ title: 'Daily streak logged!', description: 'Come back tomorrow to grow your discovery boost.', tone: 'success' });
              }}
              disabled={checkedIn}
              className="flex items-center justify-center gap-2 rounded-2xl border border-success/30 bg-success/10 px-4 py-2 text-xs font-medium text-success disabled:opacity-70"
            >
              {checkedIn ? <CheckCircle2 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              {checkedIn ? 'Checked in today' : 'Daily Engagement Check-in'}
            </button>
          </div>
        </div>
      </section>

      {/* Online People Carousel */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">Online Now</h2>
          <Link href="/app/discover" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {profiles.map((p) => (
            <Link key={p.id} href={`/app/discover`} className="group flex w-24 shrink-0 flex-col items-center gap-2 text-center">
              <div className="relative h-16 w-16 rounded-full bg-vybe-gradient p-0.5 transition group-hover:scale-105">
                <img src={p.avatarUrl} alt={p.displayName} className="h-full w-full rounded-full object-cover ring-2 ring-bg" />
                {p.isOnline && <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-bg bg-success" />}
              </div>
              <span className="w-full truncate text-xs font-medium text-white">{p.displayName.split(' ')[0]}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recommended Profiles */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">Recommended For You</h2>
          <Link href="/app/discover" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
            Filter discovery <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : profiles.slice(0, 4).map((p) => (
                <div key={p.id} className="surface-card surface-card-interactive on-photo group overflow-hidden rounded-3xl">
                  <div className="relative h-56 overflow-hidden">
                    <img src={p.avatarUrl} alt={p.displayName} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                    {p.compatibilityScore && (
                      <span className="absolute right-3 top-3 rounded-full bg-primary/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                        {p.compatibilityScore}% match
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <p className="flex items-center gap-1.5 font-display text-base font-semibold text-white">
                        {p.displayName}, {p.age} {p.isVerified && <VerifiedBadge />}
                      </p>
                      <p className="text-[11px] text-white/75">{p.cityLabel}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 p-3">
                    <Link href="/app/calls" className="btn-primary flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold">
                      <Video className="h-3.5 w-3.5" /> Call
                    </Link>
                    <Link href="/app/messages" className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-medium text-white hover:bg-white/10">
                      <MessageCircle className="h-3.5 w-3.5" /> Chat
                    </Link>
                  </div>
                </div>
              ))}
        </div>
      </section>

      {/* Trending Live Streams + Party Rooms + Recent Chats */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card rounded-3xl p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Radio className="h-4 w-4 text-secondary" /> Trending Live Streams
            </h2>
            <Link href="/app/live" className="text-xs text-primary hover:underline">See all</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {streams.slice(0, 2).map((s) => (
              <Link key={s.id} href={`/app/live/${s.id}`} className="group relative h-44 overflow-hidden rounded-2xl">
                <img src={s.coverUrl} alt={s.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-white">LIVE</span>
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">
                  <Eye className="h-3 w-3" /> {s.viewerCount}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-3.5">
                  <p className="truncate text-sm font-semibold text-white">{s.title}</p>
                  <p className="text-[11px] text-white/75">{s.host.displayName}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface-card rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
                <Users className="h-4 w-4 text-primary" /> Party Rooms
              </h2>
              <Link href="/app/party" className="text-xs text-primary hover:underline">All</Link>
            </div>
            <div className="space-y-2.5">
              {rooms.slice(0, 2).map((r) => (
                <Link key={r.id} href={`/app/party/${r.id}`} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-2.5 transition hover:bg-white/[0.07]">
                  <img src={r.coverUrl} alt={r.title} className="h-11 w-11 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">{r.title}</p>
                    <p className="text-[10px] text-muted">{r.participantCount}/{r.capacity} joined</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="surface-card rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">Recent Chats</h2>
              <Link href="/app/messages" className="text-xs text-primary hover:underline">Open</Link>
            </div>
            {convos.length === 0 ? (
              <p className="text-xs text-muted">No conversations yet. Say hi from Discover!</p>
            ) : (
              convos.slice(0, 2).map((c) => (
                <Link key={c.id} href={`/app/messages?conv=${c.id}`} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-2.5 hover:bg-white/[0.07]">
                  <img src={c.peer.avatarUrl} alt={c.peer.displayName} className="h-10 w-10 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">{c.peer.displayName}</p>
                    <p className="truncate text-[11px] text-muted">{c.lastMessage?.content || 'Start chatting'}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
