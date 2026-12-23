'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Eye, Gift, Heart, Send, ShieldAlert, Swords, Users } from 'lucide-react';
import { ReportModal, VerifiedBadge } from '@/components/brand-ui';
import { useSocket } from '@/components/providers';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { GiftItem, LiveStream, PkBattle, WalletSummary } from '@vybeme/types';

type StreamDetail = LiveStream & {
  comments: { id: string; userName: string; text: string; createdAt: string }[];
  activePkBattle: PkBattle | null;
};

export default function LiveWatchPage() {
  const params = useParams<{ id: string }>();
  const socket = useSocket();
  const user = useAppStore((s) => s.user);
  const updateWallet = useAppStore((s) => s.updateWallet);
  const pushToast = useAppStore((s) => s.pushToast);
  const triggerGiftBurst = useAppStore((s) => s.triggerGiftBurst);

  const [stream, setStream] = useState<StreamDetail | null>(null);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [comment, setComment] = useState('');
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    apiFetch<StreamDetail>(`/streams/${params.id}`).then(setStream).catch(() => {});
    apiFetch<GiftItem[]>('/gifts').then(setGifts).catch(() => {});
  }, [params.id]);

  useEffect(() => {
    if (!socket || !params.id) return;
    socket.emit('room:join', { room: `stream:${params.id}` });
    const onComment = (c: { id: string; userName: string; text: string; createdAt: string }) => {
      setStream((prev) => (prev ? { ...prev, comments: [...prev.comments, c] } : prev));
    };
    const onLike = (evt: { likesCount: number }) => {
      setStream((prev) => (prev ? { ...prev, likesCount: evt.likesCount } : prev));
    };
    const onPk = (battle: PkBattle) => {
      setStream((prev) =>
        prev
          ? {
              ...prev,
              activePkBattle: prev.activePkBattle
                ? { ...prev.activePkBattle, scoreA: battle.scoreA, scoreB: battle.scoreB }
                : battle,
            }
          : prev,
      );
    };
    socket.on('live:comment', onComment);
    socket.on('live:like', onLike);
    socket.on('live:pk_update', onPk);
    return () => {
      socket.emit('room:leave', { room: `stream:${params.id}` });
      socket.off('live:comment', onComment);
      socket.off('live:like', onLike);
      socket.off('live:pk_update', onPk);
    };
  }, [socket, params.id]);

  async function sendLike() {
    const res = await apiFetch<{ likesCount: number }>(`/streams/${params.id}/like`, { method: 'POST' }).catch(() => null);
    if (res) setStream((prev) => (prev ? { ...prev, likesCount: res.likesCount } : prev));
  }

  async function sendComment(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    const text = comment.trim();
    setComment('');
    await apiFetch(`/streams/${params.id}/comment`, { method: 'POST', body: JSON.stringify({ text }) }).catch(() => {});
  }

  async function sendGift(gift: GiftItem) {
    if (!stream) return;
    try {
      const res = await apiFetch<{ wallet: WalletSummary }>('/gifts/send', {
        method: 'POST',
        body: JSON.stringify({
          giftId: gift.id,
          recipientId: stream.hostId,
          contextType: 'STREAM',
          contextId: stream.id,
          idempotencyKey: `str-${stream.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        }),
      });
      updateWallet(res.wallet);
      triggerGiftBurst({ icon: gift.icon, name: gift.name, senderName: user?.displayName || 'You' });
    } catch (err) {
      pushToast({ title: 'Gift failed', description: (err as Error).message, tone: 'error' });
    }
  }

  if (!stream) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-secondary border-t-transparent" />
      </div>
    );
  }

  const pk = stream.activePkBattle;
  const totalPk = pk ? Math.max(1, pk.scoreA + pk.scoreB) : 1;
  const pctA = pk ? Math.round((pk.scoreA / totalPk) * 100) : 50;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {/* PK Battle Bar */}
        {pk && (
          <div className="surface-card rounded-2xl p-4">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span className="text-primary">{pk.hostA?.displayName}: {pk.scoreA.toLocaleString()}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-warning/20 px-2.5 py-0.5 text-[10px] text-warning">
                <Swords className="h-3 w-3" /> PK BATTLE LIVE
              </span>
              <span className="text-secondary">{pk.hostB?.displayName}: {pk.scoreB.toLocaleString()}</span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/10">
              <div className="bg-primary transition-all duration-500" style={{ width: `${pctA}%` }} />
              <div className="bg-secondary transition-all duration-500" style={{ width: `${100 - pctA}%` }} />
            </div>
          </div>
        )}

        {/* Video Stage */}
        <div className="on-photo relative h-[52svh] min-h-[340px] overflow-hidden rounded-[2rem] border border-white/10 bg-surface lg:h-[62vh] lg:min-h-[420px]">
          <img src={stream.coverUrl} alt={stream.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/40" />

          <div className="absolute inset-x-4 top-4 flex items-center justify-between">
            <div className="glass flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4">
              <img src={stream.host.avatarUrl} alt={stream.host.displayName} className="h-8 w-8 rounded-full object-cover" />
              <div>
                <p className="flex items-center gap-1 text-xs font-semibold text-white">
                  {stream.host.displayName} {stream.host.isVerified && <VerifiedBadge />}
                </p>
                <p className="text-[10px] text-white/75">{stream.category} · Media Preview</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-white">
                <Eye className="h-3.5 w-3.5" /> {stream.viewerCount.toLocaleString()}
              </span>
              <button onClick={() => setReportOpen(true)} className="rounded-full bg-black/50 p-2 text-accent hover:bg-black/80" aria-label="Report stream">
                <ShieldAlert className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold text-white sm:text-2xl">{stream.title}</h1>
              <p className="mt-1 flex items-center gap-2 text-xs text-white/75">
                <Users className="h-3.5 w-3.5" /> Send a gift to boost the host&apos;s PK score!
              </p>
            </div>
            <button onClick={sendLike} className="inline-flex items-center gap-2 rounded-full bg-secondary/90 px-5 py-2.5 text-sm font-semibold text-white transition hover:scale-105">
              <Heart className="h-4 w-4 fill-white" /> {stream.likesCount.toLocaleString()}
            </button>
          </div>
        </div>

        {/* Quick Gift Strip */}
        <div className="surface-card rounded-2xl p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-white">
            <Gift className="h-4 w-4 text-warning" /> Send Gift (Atomic Wallet Debit)
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {gifts.map((g) => (
              <button
                key={g.id}
                onClick={() => sendGift(g)}
                className="flex min-w-[76px] flex-col items-center rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 transition hover:border-primary/60 hover:bg-primary/15"
              >
                <span className="text-2xl">{g.icon}</span>
                <span className="mt-1 truncate text-[10px] text-white">{g.name}</span>
                <span className="text-[10px] font-semibold text-warning">{g.priceCoins}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Comments */}
      <div className="surface-card flex h-[400px] flex-col rounded-[2rem] p-4 lg:h-[72vh] lg:min-h-[480px]">
        <h2 className="border-b border-white/10 pb-3 font-display text-sm font-semibold text-white">
          Live Comments ({stream.comments.length})
        </h2>
        <div className="flex-1 space-y-2.5 overflow-y-auto py-3">
          {stream.comments.map((c) => (
            <div key={c.id} className="rounded-xl bg-white/[0.04] px-3 py-2">
              <span className="text-[11px] font-semibold text-primary">{c.userName}</span>
              <p className="mt-0.5 text-xs text-white/90">{c.text}</p>
            </div>
          ))}
        </div>
        <form onSubmit={sendComment} className="flex gap-2 border-t border-white/10 pt-3">
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Say something nice..." className="flex-1 rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-xs text-white outline-none" />
          <button type="submit" aria-label="Send comment" className="rounded-xl bg-secondary p-2 text-white">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} targetUserId={stream.hostId} targetName={stream.title} targetContentType="STREAM" targetContentId={stream.id} />
    </div>
  );
}
