'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Plus, Users } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { PartyRoom } from '@vybeme/types';

export default function PartyRoomsPage() {
  const router = useRouter();
  const pushToast = useAppStore((s) => s.pushToast);
  const [rooms, setRooms] = useState<PartyRoom[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    apiFetch<PartyRoom[]>('/party-rooms').then(setRooms).catch(() => {});
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await apiFetch<PartyRoom>('/party-rooms', {
        method: 'POST',
        body: JSON.stringify({ title, description, category: 'Social Lounge', isPrivate, capacity: 24 }),
      });
      pushToast({ title: 'Party Room Created!', tone: 'success' });
      router.push(`/app/party/${r.id}`);
    } catch (err) {
      pushToast({ title: 'Error', description: (err as Error).message, tone: 'error' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Party Rooms</h1>
          <p className="mt-1 text-sm text-muted">Multi-user voice & video stages with 8 mic seats, live chat, gifts, and room games.</p>
        </div>
        <button onClick={() => setShowCreate((v) => !v)} className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Create Room
        </button>
      </div>

      {showCreate && (
        <form onSubmit={create} className="surface-card space-y-3 rounded-3xl p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Room title" className="rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none" />
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short vibe description" className="rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none" />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="accent-primary" />
              Private room (host approves mic requests)
            </label>
            <button type="submit" className="btn-primary rounded-xl px-6 py-2 text-xs font-semibold">Launch Room</button>
          </div>
        </form>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {rooms.map((r) => (
          <Link key={r.id} href={`/app/party/${r.id}`} className="surface-card surface-card-interactive on-photo group overflow-hidden rounded-3xl transition hover:border-primary/50">
            <div className="relative h-52 overflow-hidden">
              <img src={r.coverUrl} alt={r.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <div className="absolute left-4 top-4 flex gap-2">
                <span className="rounded-full bg-primary/85 px-3 py-1 text-[10px] font-bold text-white">{r.category}</span>
                {r.isPrivate && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] text-warning">
                    <Lock className="h-3 w-3" /> Private
                  </span>
                )}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="font-display text-xl font-bold text-white">{r.title}</h3>
                <p className="mt-1 line-clamp-1 text-xs text-white/75">{r.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="flex -space-x-2">
                {r.seats.filter((s) => s.user).slice(0, 5).map((s) => (
                  <img key={s.seatNumber} src={s.user!.avatarUrl} alt={s.user!.displayName} className="h-8 w-8 rounded-full border-2 border-surface object-cover" />
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                <Users className="h-3.5 w-3.5" /> {r.participantCount}/{r.capacity} inside
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
