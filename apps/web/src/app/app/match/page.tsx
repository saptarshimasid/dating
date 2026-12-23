'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MapPin,
  ShieldAlert,
  Shuffle,
  SkipForward,
  Sparkles,
  Video,
  X,
  History,
} from 'lucide-react';
import { ReportModal, VerifiedBadge } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { MatchCandidate } from '@vybeme/types';

export default function RandomMatchPage() {
  const router = useRouter();
  const pushToast = useAppStore((s) => s.pushToast);

  const [matching, setMatching] = useState(false);
  const [candidate, setCandidate] = useState<MatchCandidate | null>(null);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [history, setHistory] = useState<
    { id: string; status: string; peer: { displayName: string; avatarUrl: string } | null; createdAt: string }[]
  >([]);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    apiFetch<typeof history>('/matching/history').then(setHistory).catch(() => {});
  }, []);

  async function findMatch(exclude: string[]) {
    setMatching(true);
    setCandidate(null);
    try {
      await new Promise((r) => setTimeout(r, 850));
      const res = await apiFetch<{ status: string; candidate: MatchCandidate | null }>('/matching/start', {
        method: 'POST',
        body: JSON.stringify({ excludeIds: exclude }),
      });
      if (!res.candidate) {
        pushToast({ title: 'You viewed everyone online!', description: 'Resetting match queue so you can explore again.' });
        setSeenIds([]);
      } else {
        setCandidate(res.candidate);
        setSeenIds((prev) => [...prev, res.candidate!.user.id]);
      }
    } catch (err) {
      pushToast({ title: 'Matching error', description: (err as Error).message, tone: 'error' });
    } finally {
      setMatching(false);
    }
  }

  async function cancelMatch() {
    setMatching(false);
    setCandidate(null);
    await apiFetch('/matching/cancel', { method: 'POST' }).catch(() => {});
  }

  async function acceptMatch() {
    if (!candidate) return;
    try {
      const res = await apiFetch<{ call: { id: string } }>('/calls/initiate', {
        method: 'POST',
        body: JSON.stringify({ calleeId: candidate.user.id }),
      });
      router.push(`/app/calls/${res.call.id}`);
    } catch (err) {
      pushToast({ title: 'Could not start call', description: (err as Error).message, tone: 'error' });
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-secondary">AI Matching Engine</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Random 1-to-1 Video Match
        </h1>
        <p className="mt-2 text-sm text-muted">
          Ranked by shared interests, languages & availability. Blocked users are automatically excluded.
        </p>
      </div>

      {/* Match Stage */}
      <div className="surface-card relative flex min-h-[460px] flex-col items-center justify-center overflow-hidden rounded-[2rem] p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_55%_at_50%_40%,rgba(168,85,247,0.18),transparent_70%)]" />

        <AnimatePresence mode="wait">
          {matching ? (
            <motion.div
              key="searching"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative flex flex-col items-center text-center"
            >
              <div className="relative flex h-28 w-28 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-primary/25" />
                <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-vybe-gradient shadow-2xl">
                  <Shuffle className="h-8 w-8 text-white" />
                </span>
              </div>
              <h2 className="mt-6 font-display text-xl font-semibold text-white">Finding your best match...</h2>
              <p className="mt-1 text-sm text-muted">Scoring shared interests & live availability</p>
              <button
                onClick={cancelMatch}
                className="mt-6 rounded-full border border-white/15 px-5 py-2 text-xs font-medium text-muted hover:text-white"
              >
                Cancel Matching
              </button>
            </motion.div>
          ) : candidate ? (
            <motion.div
              key={candidate.user.id}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="relative grid w-full max-w-2xl items-center gap-6 md:grid-cols-2"
            >
              <div className="relative h-80 overflow-hidden rounded-3xl border border-white/15">
                <img
                  src={candidate.user.avatarUrl}
                  alt={candidate.user.displayName}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-primary/90 px-3 py-1 text-xs font-bold text-white">
                  {candidate.compatibilityScore}% Match
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
                    {candidate.user.displayName}, {candidate.user.age}
                    {candidate.user.isVerified && <VerifiedBadge size="md" />}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5" /> {candidate.user.cityLabel}
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-white/85">{candidate.user.bio}</p>
                <div className="rounded-2xl border border-primary/30 bg-primary/10 p-3 text-xs text-primary">
                  <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
                  {candidate.matchReason}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {candidate.sharedInterests.map((i) => (
                    <span key={i} className="rounded-full bg-secondary/20 px-2.5 py-0.5 text-[11px] text-white">
                      {i}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    onClick={acceptMatch}
                    className="btn-primary flex flex-1 items-center justify-center gap-1.5 rounded-full py-3 text-sm font-semibold"
                  >
                    <Video className="h-4 w-4" /> Accept & Call
                  </button>
                  <button
                    onClick={() => findMatch(seenIds)}
                    className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm text-white hover:bg-white/10"
                  >
                    <SkipForward className="h-4 w-4" /> Next
                  </button>
                  <button
                    onClick={cancelMatch}
                    aria-label="Reject match"
                    className="rounded-full border border-white/15 p-3 text-muted hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setReportOpen(true)}
                    aria-label="Report match"
                    className="rounded-full border border-accent/30 p-3 text-accent hover:bg-accent/10"
                  >
                    <ShieldAlert className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative flex flex-col items-center text-center"
            >
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-primary/40 bg-primary/15">
                <Sparkles className="h-10 w-10 text-primary" />
              </div>
              <h2 className="mt-6 font-display text-2xl font-bold text-white">Ready for someone new?</h2>
              <p className="mt-2 max-w-md text-sm text-muted">
                Tap start to meet your highest-compatibility online member face-to-face.
              </p>
              <button
                onClick={() => findMatch(seenIds)}
                className="btn-primary mt-8 inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-semibold"
              >
                <Shuffle className="h-4 w-4" /> Start Matching
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* History */}
      <div className="surface-card rounded-3xl p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white">
          <History className="h-4 w-4 text-muted" /> Recent Connection History
        </h3>
        <div className="mt-4 divide-y divide-white/[0.06]">
          {history.length === 0 ? (
            <p className="py-4 text-sm text-muted">No call connections yet.</p>
          ) : (
            history.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  {h.peer && <img src={h.peer.avatarUrl} alt={h.peer.displayName} className="h-10 w-10 rounded-full object-cover" />}
                  <div>
                    <p className="text-sm font-medium text-white">{h.peer?.displayName || 'Member'}</p>
                    <p className="text-xs text-muted">{new Date(h.createdAt).toLocaleString()}</p>
                  </div>
                </div>
                <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] text-muted">{h.status}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetUserId={candidate?.user.id}
        targetName={candidate?.user.displayName || ''}
        onBlocked={() => findMatch(seenIds)}
      />
    </div>
  );
}
