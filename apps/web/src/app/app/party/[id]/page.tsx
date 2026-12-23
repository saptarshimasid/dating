'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Gamepad2, Mic, MicOff, Send, Users } from 'lucide-react';
import { useSocket } from '@/components/providers';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { PartyRoom } from '@vybeme/types';

type RoomDetail = PartyRoom & {
  messages: { id: string; userName: string; text: string; createdAt: string }[];
};

export default function PartyRoomDetailPage() {
  const params = useParams<{ id: string }>();
  const socket = useSocket();
  const user = useAppStore((s) => s.user);
  const pushToast = useAppStore((s) => s.pushToast);

  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    apiFetch<RoomDetail>(`/party-rooms/${params.id}/join`, { method: 'POST' })
      .then(setRoom)
      .catch(() => apiFetch<RoomDetail>(`/party-rooms/${params.id}`).then(setRoom).catch(() => {}));
  }, [params.id]);

  useEffect(() => {
    if (!socket || !params.id) return;
    socket.emit('room:join', { room: `party:${params.id}` });
    const onUpdate = (data: RoomDetail) => setRoom((prev) => ({ ...prev, ...data, messages: prev?.messages || [] }));
    const onChat = (m: { id: string; userName: string; text: string; createdAt: string }) => {
      setRoom((prev) => (prev ? { ...prev, messages: [...prev.messages, m] } : prev));
    };
    socket.on('party:update', onUpdate);
    socket.on('party:chat', onChat);
    return () => {
      socket.emit('room:leave', { room: `party:${params.id}` });
      socket.off('party:update', onUpdate);
      socket.off('party:chat', onChat);
    };
  }, [socket, params.id]);

  async function requestMic() {
    try {
      const updated = await apiFetch<RoomDetail>(`/party-rooms/${params.id}/mic-request`, { method: 'POST' });
      setRoom(updated);
      pushToast({ title: 'Mic seat updated!', tone: 'success' });
    } catch (err) {
      pushToast({ title: 'Cannot take seat', description: (err as Error).message, tone: 'error' });
    }
  }

  async function toggleMic() {
    const updated = await apiFetch<RoomDetail>(`/party-rooms/${params.id}/mic-toggle`, { method: 'POST' }).catch(() => null);
    if (updated) setRoom(updated);
  }

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    await apiFetch(`/party-rooms/${params.id}/chat`, { method: 'POST', body: JSON.stringify({ text }) }).catch(() => {});
  }

  if (!room) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const mySeat = room.seats.find((s) => s.userId === user?.id);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 p-6 sm:p-8">
          <img src={room.coverUrl} alt={room.title} className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-br from-surface/90 via-bg/85 to-[#1D1131]/90" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">{room.title}</h1>
                <p className="mt-1 text-sm text-muted">{room.description}</p>
              </div>
              <span className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-white">
                <Users className="h-3.5 w-3.5 text-primary" /> {room.participantCount}/{room.capacity}
              </span>
            </div>

            {room.activeGame && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-warning/35 bg-warning/10 px-3.5 py-1 text-xs text-warning">
                <Gamepad2 className="h-3.5 w-3.5" /> Room Game: {room.activeGame}
              </div>
            )}

            {/* 8 Microphone Seats */}
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {room.seats.map((seat) => (
                <div
                  key={seat.seatNumber}
                  className={`flex flex-col items-center rounded-2xl border p-4 text-center transition ${
                    seat.isSpeaking
                      ? 'border-success/60 bg-success/10 shadow-[0_0_24px_-6px_rgba(52,211,153,0.45)]'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  {seat.user ? (
                    <>
                      <div className="relative">
                        <img src={seat.user.avatarUrl} alt={seat.user.displayName} className="h-14 w-14 rounded-full object-cover" />
                        <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-bg ring-1 ring-white/15">
                          {seat.isMuted ? <MicOff className="h-3 w-3 text-accent" /> : <Mic className="h-3 w-3 text-success" />}
                        </span>
                      </div>
                      <p className="mt-2.5 w-full truncate text-xs font-semibold text-white">{seat.user.displayName.split(' ')[0]}</p>
                      <p className="text-[10px] text-muted">Seat {seat.seatNumber}</p>
                    </>
                  ) : (
                    <button onClick={requestMic} className="flex flex-col items-center py-2 text-muted hover:text-white">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-white/25">
                        <Mic className="h-5 w-5" />
                      </div>
                      <p className="mt-2 text-[11px] font-medium">Join Seat {seat.seatNumber}</p>
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {mySeat ? (
                <button onClick={toggleMic} className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold">
                  {mySeat.isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {mySeat.isMuted ? 'Unmute Mic' : 'Mute Mic'}
                </button>
              ) : (
                <button onClick={requestMic} className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold">
                  <Mic className="h-4 w-4" /> Request Microphone Seat
                </button>
              )}
              <span className="inline-flex items-center rounded-full border border-white/10 px-4 py-2 text-[11px] text-muted">
                SFU Mode: LiveKit adapter ready
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Group Chat */}
      <div className="surface-card flex h-[420px] flex-col rounded-[2rem] p-4 lg:h-[70vh] lg:min-h-[460px]">
        <h2 className="border-b border-white/10 pb-3 font-display text-sm font-semibold text-white">Room Chat</h2>
        <div className="flex-1 space-y-2.5 overflow-y-auto py-3">
          {room.messages.map((m) => (
            <div key={m.id} className="rounded-xl bg-white/[0.04] px-3 py-2">
              <span className="text-[11px] font-semibold text-primary">{m.userName}</span>
              <p className="mt-0.5 text-xs text-white/90">{m.text}</p>
            </div>
          ))}
        </div>
        <form onSubmit={sendChat} className="flex gap-2 border-t border-white/10 pt-3">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message room..." className="flex-1 rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-xs text-white outline-none" />
          <button type="submit" aria-label="Send" className="rounded-xl bg-primary p-2 text-white">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
