'use client';

import { useEffect, useState, useCallback } from 'react';
import { Heart, MessageCircle, Plus, Share2, Trash2, X } from 'lucide-react';
import { VerifiedBadge } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { FeedPost } from '@vybeme/types';

export default function FeedPage() {
  const user = useAppStore((s) => s.user);
  const pushToast = useAppStore((s) => s.pushToast);

  const [tab, setTab] = useState<'for_you' | 'following' | 'trending'>('for_you');
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('MidnightVibes, VYBEME');
  const [mediaUrl, setMediaUrl] = useState('/images/feed-nightlife.jpg');
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    apiFetch<FeedPost[]>(`/feed?tab=${tab}`).then(setPosts).catch(() => {});
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function createPost(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch<FeedPost>('/feed', {
        method: 'POST',
        body: JSON.stringify({
          caption,
          mediaUrl,
          mediaType: 'IMAGE',
          hashtags: hashtags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
        }),
      });
      setPosts((prev) => [created, ...prev]);
      setCaption('');
      setShowNew(false);
      pushToast({ title: 'Moment posted!', tone: 'success' });
    } catch (err) {
      pushToast({ title: 'Error', description: (err as Error).message, tone: 'error' });
    }
  }

  async function toggleLike(postId: string) {
    const res = await apiFetch<{ liked: boolean; likesCount: number }>(`/feed/${postId}/like`, { method: 'POST' }).catch(() => null);
    if (res) {
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p)));
    }
  }

  async function addComment(postId: string) {
    const content = (commentDrafts[postId] || '').trim();
    if (!content) return;
    const c = await apiFetch<FeedPost['comments'] extends (infer U)[] | undefined ? U : never>(`/feed/${postId}/comment`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }).catch(() => null);
    if (c) {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1, comments: [...(p.comments || []), c] } : p)),
      );
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    }
  }

  async function sharePost(postId: string) {
    const res = await apiFetch<{ sharesCount: number }>(`/feed/${postId}/share`, { method: 'POST' }).catch(() => null);
    if (res) {
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, sharesCount: res.sharesCount } : p)));
      pushToast({ title: 'Link shared!' });
    }
  }

  async function deletePost(postId: string) {
    await apiFetch(`/feed/${postId}`, { method: 'DELETE' }).catch(() => {});
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Feed & Moments</h1>
          <p className="text-sm text-muted">Share your late-night highlights with the community.</p>
        </div>
        <button onClick={() => setShowNew((v) => !v)} className="btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New Moment
        </button>
      </div>

      {showNew && (
        <form onSubmit={createPost} className="surface-card space-y-3 rounded-3xl p-5">
          <textarea required value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} placeholder="Share a moment or evening mood..." className="w-full rounded-xl border border-white/10 bg-surface-2 p-3 text-sm text-white outline-none focus:border-primary" />
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} className="rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-xs text-white outline-none">
              <option value="/images/feed-nightlife.jpg">Nightlife Terrace</option>
              <option value="/images/live-acoustic.jpg">Acoustic Lounge</option>
              <option value="/images/party-rooftop.jpg">Rooftop Skyline</option>
              <option value="/images/hero-bg.jpg">Midnight Bokeh</option>
            </select>
            <input value={hashtags} onChange={(e) => setHashtags(e.target.value)} placeholder="Hashtags (comma separated)" className="rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-xs text-white outline-none" />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary rounded-full px-6 py-2 text-xs font-semibold">Publish</button>
          </div>
        </form>
      )}

      <div className="flex gap-2">
        {[
          { k: 'for_you', l: 'For You' },
          { k: 'following', l: 'Following' },
          { k: 'trending', l: 'Trending' },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k as typeof tab)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium ${
              tab === t.k ? 'bg-primary text-white' : 'border border-white/10 bg-surface text-muted'
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {posts.map((post) => (
          <article key={post.id} className="surface-card overflow-hidden rounded-3xl">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <img src={post.author.avatarUrl} alt={post.author.displayName} className="h-10 w-10 rounded-full object-cover" />
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    {post.author.displayName} {post.author.isVerified && <VerifiedBadge />}
                  </p>
                  <p className="text-[11px] text-muted">{post.author.cityLabel} · {new Date(post.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              {post.authorId === user?.id && (
                <button onClick={() => deletePost(post.id)} aria-label="Delete post" className="text-muted hover:text-accent">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {post.mediaUrl && (
              <button onClick={() => setLightbox(post.mediaUrl!)} className="block w-full overflow-hidden">
                <img src={post.mediaUrl} alt="Moment" className="max-h-[420px] w-full object-cover transition duration-500 hover:scale-[1.02]" />
              </button>
            )}

            <div className="p-5">
              <p className="text-sm leading-relaxed text-white/90">{post.caption}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {post.hashtags.map((h) => (
                  <span key={h} className="text-xs font-medium text-primary">#{h}</span>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-5 border-t border-white/[0.07] pt-3.5 text-xs text-muted">
                <button onClick={() => toggleLike(post.id)} className={`inline-flex items-center gap-1.5 transition ${post.likedByMe ? 'text-accent' : 'hover:text-white'}`}>
                  <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-accent' : ''}`} /> {post.likesCount}
                </button>
                <span className="inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" /> {post.commentsCount}</span>
                <button onClick={() => sharePost(post.id)} className="inline-flex items-center gap-1.5 hover:text-white">
                  <Share2 className="h-4 w-4" /> {post.sharesCount}
                </button>
              </div>

              {/* Comments */}
              <div className="mt-3 space-y-2">
                {(post.comments || []).map((c) => (
                  <div key={c.id} className="rounded-xl bg-white/[0.03] px-3 py-2 text-xs">
                    <span className="font-semibold text-white">{c.authorName}</span>{' '}
                    <span className="text-muted">{c.content}</span>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    value={commentDrafts[post.id] || ''}
                    onChange={(e) => setCommentDrafts((p) => ({ ...p, [post.id]: e.target.value }))}
                    placeholder="Add a comment..."
                    className="flex-1 rounded-xl border border-white/10 bg-surface-2 px-3 py-1.5 text-xs text-white outline-none"
                  />
                  <button onClick={() => addComment(post.id)} className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary">
                    Post
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)} className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-6 backdrop-blur-md">
          <button aria-label="Close lightbox" className="absolute right-6 top-6 rounded-full bg-white/10 p-2 text-white">
            <X className="h-6 w-6" />
          </button>
          <img src={lightbox} alt="Expanded moment" className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain" />
        </div>
      )}
    </div>
  );
}
