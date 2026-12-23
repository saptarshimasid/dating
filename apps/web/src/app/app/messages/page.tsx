'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCheck, Gift, Languages, Search, Send, Sparkles, Trash2 } from 'lucide-react';
import { VerifiedBadge } from '@/components/brand-ui';
import { useSocket } from '@/components/providers';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { ChatMessage, ConversationSummary, GiftItem, SafeUserProfile, WalletSummary } from '@vybeme/types';

function MessagesContent() {
  const searchParams = useSearchParams();
  const initialConv = searchParams.get('conv');
  const socket = useSocket();
  const user = useAppStore((s) => s.user);
  const updateWallet = useAppStore((s) => s.updateWallet);
  const pushToast = useAppStore((s) => s.pushToast);

  const [convos, setConvos] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConv);
  const [peer, setPeer] = useState<SafeUserProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [showGifts, setShowGifts] = useState(false);

  useEffect(() => {
    apiFetch<ConversationSummary[]>(`/conversations${search ? `?search=${encodeURIComponent(search)}` : ''}`)
      .then((list) => {
        setConvos(list);
        if (!activeId && list[0]) setActiveId(list[0].id);
      })
      .catch(() => {});
  }, [search, activeId]);

  useEffect(() => {
    apiFetch<GiftItem[]>('/gifts').then(setGifts).catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeId) return;
    apiFetch<{ id: string; peer: SafeUserProfile; messages: ChatMessage[] }>(`/conversations/${activeId}`)
      .then((res) => {
        setPeer(res.peer);
        setMessages(res.messages);
      })
      .catch(() => {});
  }, [activeId]);

  useEffect(() => {
    if (!socket) return;
    const onMsg = (msg: ChatMessage) => {
      if (msg.conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    };
    socket.on('chat:message', onMsg);
    return () => {
      socket.off('chat:message', onMsg);
    };
  }, [socket, activeId]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    const content = draft.trim();
    setDraft('');
    const msg = await apiFetch<ChatMessage>(`/conversations/${activeId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, type: 'TEXT' }),
    }).catch((err) => {
      pushToast({ title: 'Message failed', description: (err as Error).message, tone: 'error' });
      return null;
    });
    if (msg) setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }

  async function sendGift(gift: GiftItem) {
    if (!activeId || !peer) return;
    try {
      const res = await apiFetch<{ wallet: WalletSummary }>('/gifts/send', {
        method: 'POST',
        body: JSON.stringify({
          giftId: gift.id,
          recipientId: peer.id,
          contextType: 'CHAT',
          contextId: activeId,
          idempotencyKey: `chat-${activeId}-${Date.now()}`,
        }),
      });
      updateWallet(res.wallet);
      setShowGifts(false);
    } catch (err) {
      pushToast({ title: 'Gift failed', description: (err as Error).message, tone: 'error' });
    }
  }

  async function translateMsg(m: ChatMessage) {
    const res = await apiFetch<{ translatedText: string }>('/ai/translate', {
      method: 'POST',
      body: JSON.stringify({ text: m.content, targetLanguage: 'Spanish' }),
    }).catch(() => null);
    if (res) {
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, translatedText: res.translatedText } : x)));
    }
  }

  async function icebreaker() {
    const res = await apiFetch<{ suggestions: string[] }>('/ai/icebreakers', {
      method: 'POST',
      body: JSON.stringify({ targetName: peer?.displayName || 'there', sharedInterests: peer?.interests }),
    }).catch(() => null);
    if (res?.suggestions?.[0]) setDraft(res.suggestions[0]);
  }

  async function deleteMsg(id: string) {
    if (!activeId) return;
    await apiFetch(`/conversations/${activeId}/messages/${id}`, { method: 'DELETE' }).catch(() => {});
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="grid min-h-[70vh] gap-4 lg:h-[78vh] lg:min-h-[540px] lg:grid-cols-[300px_1fr]">
      {/* Conversation List */}
      <div className="surface-card flex flex-col overflow-hidden rounded-[2rem] p-4">
        <h1 className="font-display text-lg font-bold text-white">Messages</h1>
        <div className="relative mt-3">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chats..." className="w-full rounded-xl border border-white/10 bg-surface-2 py-2 pl-9 pr-3 text-xs text-white outline-none" />
        </div>
        <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto">
          {convos.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                activeId === c.id ? 'bg-primary/20 ring-1 ring-primary/40' : 'hover:bg-white/[0.04]'
              }`}
            >
              <div className="relative shrink-0">
                <img src={c.peer.avatarUrl} alt={c.peer.displayName} className="h-11 w-11 rounded-full object-cover" />
                {c.peer.isOnline && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-success" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{c.peer.displayName}</p>
                <p className="truncate text-[11px] text-muted">{c.lastMessage?.content || 'Start chatting'}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Thread */}
      <div className="surface-card relative flex flex-col overflow-hidden rounded-[2rem]">
        {peer ? (
          <>
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <img src={peer.avatarUrl} alt={peer.displayName} className="h-10 w-10 rounded-full object-cover" />
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    {peer.displayName} {peer.isVerified && <VerifiedBadge />}
                  </p>
                  <p className="text-[11px] text-success">{peer.isOnline ? 'Online now' : 'Recently active'}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {messages.map((m) => {
                const mine = m.senderId === user?.id;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`group relative max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                        m.type === 'GIFT'
                          ? 'border border-warning/40 bg-warning/15 text-white'
                          : mine
                            ? 'bg-vybe-gradient text-white'
                            : 'bg-surface-2 text-white/95'
                      }`}
                    >
                      <p>{m.content}</p>
                      {m.translatedText && <p className="mt-1 border-t border-white/15 pt-1 text-[11px] italic text-white/80">{m.translatedText}</p>}
                      <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-white/70">
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {mine && <CheckCheck className="h-3 w-3" />}
                        <button onClick={() => translateMsg(m)} aria-label="Translate" className="opacity-0 group-hover:opacity-100"><Languages className="h-3 w-3" /></button>
                        {mine && <button onClick={() => deleteMsg(m.id)} aria-label="Delete" className="opacity-0 group-hover:opacity-100"><Trash2 className="h-3 w-3" /></button>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {showGifts && (
              <div className="border-t border-white/10 bg-surface-2/90 p-3">
                <div className="flex gap-2 overflow-x-auto">
                  {gifts.slice(0, 6).map((g) => (
                    <button key={g.id} onClick={() => sendGift(g)} className="flex shrink-0 flex-col items-center rounded-xl bg-white/5 px-3 py-2 hover:bg-primary/20">
                      <span className="text-xl">{g.icon}</span>
                      <span className="text-[10px] text-warning">{g.priceCoins}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={send} className="flex items-center gap-2 border-t border-white/10 p-3.5">
              <button type="button" onClick={icebreaker} aria-label="AI icebreaker" className="rounded-xl bg-primary/15 p-2.5 text-primary hover:bg-primary/25">
                <Sparkles className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setShowGifts((v) => !v)} aria-label="Send gift" className="rounded-xl bg-secondary/15 p-2.5 text-secondary hover:bg-secondary/25">
                <Gift className="h-4 w-4" />
              </button>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a message..." className="flex-1 rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary" />
              <button type="submit" aria-label="Send message" className="btn-primary rounded-xl p-2.5">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-muted">Select a conversation to start chatting.</div>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted">Loading messages...</div>}>
      <MessagesContent />
    </Suspense>
  );
}
