'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface Notif {
  id: string;
  category: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<Notif[]>([]);

  useEffect(() => {
    apiFetch<Notif[]>('/notifications').then(setItems).catch(() => {});
  }, []);

  async function markAll() {
    await apiFetch('/notifications/read-all', { method: 'POST' }).catch(() => {});
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Notifications</h1>
          <p className="text-sm text-muted">Live matches, messages, gifts & stream alerts.</p>
        </div>
        <button onClick={markAll} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs text-white hover:bg-white/5">
          <CheckCheck className="h-4 w-4 text-success" /> Mark all read
        </button>
      </div>

      <div className="surface-card divide-y divide-white/[0.06] rounded-3xl p-2">
        {items.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted">You&apos;re all caught up!</div>
        ) : (
          items.map((n) => (
            <div key={n.id} className={`flex items-start gap-3 rounded-2xl p-4 ${n.isRead ? 'opacity-70' : 'bg-primary/[0.06]'}`}>
              <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.isRead ? 'text-muted' : 'text-primary'}`} />
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">{n.title}</p>
                <p className="mt-0.5 text-xs text-muted">{n.body}</p>
                <p className="mt-1 text-[10px] text-muted/70">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
