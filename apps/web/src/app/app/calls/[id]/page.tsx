'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Camera,
  CameraOff,
  Gift,
  Languages,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  Star,
} from 'lucide-react';
import { ReportModal } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { GiftItem, VideoCallSession, WalletSummary } from '@vybeme/types';

export default function VideoCallRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const updateWallet = useAppStore((s) => s.updateWallet);
  const pushToast = useAppStore((s) => s.pushToast);
  const triggerGiftBurst = useAppStore((s) => s.triggerGiftBurst);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [call, setCall] = useState<VideoCallSession | null>(null);
  const [mediaMode, setMediaMode] = useState<'livekit' | 'webrtc-dev-preview'>('webrtc-dev-preview');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [showChat, setShowChat] = useState(true);
  const [showGifts, setShowGifts] = useState(false);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [messages, setMessages] = useState<{ id: string; sender: string; text: string; translated?: string }[]>([]);
  const [draft, setDraft] = useState('');
  const [translateOn, setTranslateOn] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [camReady, setCamReady] = useState(false);

  // Fetch call + gift catalog
  useEffect(() => {
    apiFetch<{ call: VideoCallSession; mediaMode: 'livekit' | 'webrtc-dev-preview' }>(`/calls/${params.id}`)
      .then(async (res) => {
        setCall(res.call);
        setMediaMode(res.mediaMode);
        if (res.call.status === 'RINGING') {
          const accepted = await apiFetch<VideoCallSession>(`/calls/${params.id}/accept`, { method: 'POST' });
          setCall(accepted);
        }
      })
      .catch((err) => {
        pushToast({ title: 'Call error', description: (err as Error).message, tone: 'error' });
        router.push('/app/calls');
      });

    apiFetch<GiftItem[]>('/gifts').then(setGifts).catch(() => {});
  }, [params.id, pushToast, router]);

  // Attach local camera & microphone gracefully
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((s) => {
        streamRef.current = s;
        if (localVideoRef.current) localVideoRef.current.srcObject = s;
        setCamReady(true);
      })
      .catch(() => {
        setCamReady(false);
      });
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Call timer + authoritative server billing tick every 15s
  useEffect(() => {
    if (!call || call.status !== 'CONNECTED') return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    const bill = setInterval(() => {
      apiFetch<{ call: VideoCallSession; callerCoins: number }>(`/calls/${call.id}/tick`, { method: 'POST' })
        .then((res) => {
          setCall(res.call);
          if (res.call.status === 'INSUFFICIENT_BALANCE') {
            pushToast({ title: 'Insufficient balance', description: 'Recharge coins to continue calling.', tone: 'error' });
          }
        })
        .catch(() => {});
    }, 15_000);
    return () => {
      clearInterval(t);
      clearInterval(bill);
    };
  }, [call?.id, call?.status, pushToast]);

  function toggleCam() {
    const next = !camOn;
    setCamOn(next);
    streamRef.current?.getVideoTracks().forEach((t) => (t.enabled = next));
  }

  function toggleMic() {
    const next = !micOn;
    setMicOn(next);
    streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = next));
  }

  async function sendInCallMsg(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    let translated: string | undefined;
    if (translateOn) {
      const tr = await apiFetch<{ translatedText: string }>('/ai/translate', {
        method: 'POST',
        body: JSON.stringify({ text, targetLanguage: 'Italian' }),
      }).catch(() => null);
      translated = tr?.translatedText;
    }
    setMessages((prev) => [...prev, { id: String(Date.now()), sender: user?.displayName || 'You', text, translated }]);
  }

  async function loadIcebreaker() {
    const res = await apiFetch<{ suggestions: string[] }>('/ai/icebreakers', {
      method: 'POST',
      body: JSON.stringify({ targetName: call?.callee.displayName || 'there' }),
    }).catch(() => null);
    if (res?.suggestions?.[0]) setDraft(res.suggestions[0]);
  }

  async function sendGift(gift: GiftItem) {
    if (!call) return;
    const recipientId = call.callerId === user?.id ? call.calleeId : call.callerId;
    try {
      const res = await apiFetch<{ wallet: WalletSummary }>('/gifts/send', {
        method: 'POST',
        body: JSON.stringify({
          giftId: gift.id,
          recipientId,
          contextType: 'CALL',
          contextId: call.id,
          idempotencyKey: `call-${call.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        }),
      });
      updateWallet(res.wallet);
      triggerGiftBurst({ icon: gift.icon, name: gift.name, senderName: user?.displayName || 'You' });
      setShowGifts(false);
    } catch (err) {
      pushToast({ title: 'Gift failed', description: (err as Error).message, tone: 'error' });
    }
  }

  async function endCall() {
    if (!call) return;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    const ended = await apiFetch<VideoCallSession>(`/calls/${call.id}/end`, {
      method: 'POST',
      body: JSON.stringify({ rating, feedback }),
    }).catch(() => null);
    if (ended) setCall(ended);
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');
  const peer = call ? (call.callerId === user?.id ? call.callee : call.caller) : null;

  if (!call || !peer) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (call.status === 'ENDED' || call.status === 'INSUFFICIENT_BALANCE') {
    return (
      <div className="mx-auto max-w-md py-12">
        <div className="surface-card rounded-[2rem] p-8 text-center">
          <img src={peer.avatarUrl} alt={peer.displayName} className="mx-auto h-20 w-20 rounded-full object-cover ring-2 ring-primary/40" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            {call.status === 'INSUFFICIENT_BALANCE' ? 'Balance Reached' : 'Call Ended'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {call.billedMinutes} min billed · {call.totalCoinsCharged} coins total
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onClick={() => setRating(s)} aria-label={`Rate ${s} stars`}>
                <Star className={`h-7 w-7 ${s <= rating ? 'fill-warning text-warning' : 'text-muted'}`} />
              </button>
            ))}
          </div>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={2}
            placeholder="Share optional feedback..."
            className="mt-4 w-full rounded-xl border border-white/10 bg-surface-2 p-3 text-sm text-white outline-none"
          />
          <button onClick={() => router.push('/app/calls')} className="btn-primary mt-5 w-full rounded-full py-3 text-sm font-semibold">
            Back to Video Calls
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {/* Main Remote Stage */}
      <div className="on-photo relative h-[62svh] min-h-[400px] overflow-hidden rounded-[2rem] border border-white/10 bg-surface lg:h-[76vh] lg:min-h-[520px]">
        <img src={peer.avatarUrl} alt={peer.displayName} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/45" />

        {/* Top Bar */}
        <div className="absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
          <div className="glass flex items-center gap-3 rounded-full px-4 py-2">
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-success" />
            <div>
              <p className="text-xs font-semibold text-white">{peer.displayName}</p>
              <p className="text-[10px] text-white/75">
                {mm}:{ss} · {call.ratePerMinuteCoins} coins/min · {call.totalCoinsCharged} billed
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="glass rounded-full px-3 py-1.5 text-[10px] font-medium text-warning">
              {mediaMode === 'livekit' ? 'LiveKit HD' : 'WebRTC Dev Preview'}
            </span>
            <button
              onClick={() => setReportOpen(true)}
              className="flex items-center gap-1 rounded-full bg-accent/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent"
            >
              <ShieldAlert className="h-3.5 w-3.5" /> Report
            </button>
          </div>
        </div>

        {/* Local PiP Camera */}
        <div className="absolute bottom-24 right-4 h-40 w-28 overflow-hidden rounded-2xl border border-white/25 bg-black/80 shadow-2xl sm:h-48 sm:w-36">
          <video ref={localVideoRef} autoPlay muted playsInline className={`h-full w-full object-cover ${camOn && camReady ? '' : 'hidden'}`} />
          {(!camOn || !camReady) && (
            <div className="flex h-full w-full flex-col items-center justify-center text-center text-[10px] text-muted">
              <CameraOff className="mb-1 h-5 w-5" />
              {camOn ? 'Preview Off' : 'Cam Muted'}
            </div>
          )}
        </div>

        {/* Gift Picker Popover */}
        {showGifts && (
          <div className="glass-strong absolute bottom-24 left-4 right-4 rounded-3xl p-4 sm:right-auto sm:w-80">
            <p className="mb-2.5 text-xs font-semibold text-white">Send a Virtual Gift</p>
            <div className="grid grid-cols-4 gap-2">
              {gifts.slice(0, 8).map((g) => (
                <button
                  key={g.id}
                  onClick={() => sendGift(g)}
                  className="flex flex-col items-center rounded-xl bg-white/5 p-2 transition hover:bg-primary/25"
                >
                  <span className="text-2xl">{g.icon}</span>
                  <span className="mt-1 text-[10px] text-warning">{g.priceCoins}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Floating Call Controls */}
        <div className="glass-strong absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-full px-5 py-3 shadow-2xl">
          <button onClick={toggleMic} aria-label="Toggle microphone" className={`rounded-full p-3 transition ${micOn ? 'bg-white/10 text-white' : 'bg-accent text-white'}`}>
            {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>
          <button onClick={toggleCam} aria-label="Toggle camera" className={`rounded-full p-3 transition ${camOn ? 'bg-white/10 text-white' : 'bg-accent text-white'}`}>
            {camOn ? <Camera className="h-5 w-5" /> : <CameraOff className="h-5 w-5" />}
          </button>
          <button onClick={() => setSpeakerOn((v) => !v)} aria-label="Toggle speaker" className="rounded-full bg-white/10 p-3 text-white">
            {speakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
          <button onClick={() => setShowGifts((v) => !v)} aria-label="Send gift" className="rounded-full bg-secondary/80 p-3 text-white hover:bg-secondary">
            <Gift className="h-5 w-5" />
          </button>
          <button onClick={() => setShowChat((v) => !v)} aria-label="Toggle chat" className="rounded-full bg-white/10 p-3 text-white">
            <MessageSquare className="h-5 w-5" />
          </button>
          <button onClick={endCall} aria-label="End call" className="rounded-full bg-rose-600 px-5 py-3 text-white hover:bg-rose-500">
            <PhoneOff className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* In-Call Chat & Live Translation Side Panel */}
      {showChat && (
        <div className="surface-card flex h-[400px] flex-col rounded-[2rem] p-4 lg:h-[76vh] lg:min-h-[520px]">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-sm font-semibold text-white">In-Call Chat</h2>
            <button
              onClick={() => setTranslateOn((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                translateOn ? 'bg-primary/25 text-primary' : 'bg-white/5 text-muted'
              }`}
            >
              <Languages className="h-3 w-3" /> Translate
            </button>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto py-3">
            {messages.length === 0 ? (
              <p className="text-center text-xs text-muted">Say hello or tap ✨ for an AI icebreaker.</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="rounded-2xl bg-white/5 p-3">
                  <p className="text-[10px] font-semibold text-primary">{m.sender}</p>
                  <p className="mt-0.5 text-xs text-white">{m.text}</p>
                  {m.translated && <p className="mt-1 text-[10px] italic text-muted">{m.translated}</p>}
                </div>
              ))
            )}
          </div>
          <form onSubmit={sendInCallMsg} className="flex items-center gap-2 border-t border-white/10 pt-3">
            <button type="button" onClick={loadIcebreaker} aria-label="AI Icebreaker" className="rounded-xl bg-primary/20 p-2 text-primary">
              <Sparkles className="h-4 w-4" />
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-xs text-white outline-none"
            />
            <button type="submit" aria-label="Send" className="rounded-xl bg-primary p-2 text-white">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetUserId={peer.id}
        targetName={peer.displayName}
        targetContentType="CALL"
        targetContentId={call.id}
        onBlocked={endCall}
      />
    </div>
  );
}
