'use client';

import { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import { PublicNavbar, PublicFooter } from '@/components/public-shell';
import { apiFetch } from '@/lib/api';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, topic, message }),
      });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg">
      <PublicNavbar />
      <main className="mx-auto max-w-2xl px-5 pb-24 pt-32 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Contact & Support</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-white">We&apos;re here to help.</h1>
        <p className="mt-3 text-sm text-muted">
          Questions about safety, billing, creator verification, or agency partnerships? Send a ticket straight to our team.
        </p>

        {done ? (
          <div className="surface-card mt-10 rounded-3xl p-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
            <h2 className="mt-4 font-display text-xl font-semibold text-white">Ticket Received</h2>
            <p className="mt-2 text-sm text-muted">
              Our team has logged your inquiry in the admin support queue and will reply via email.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="surface-card mt-10 space-y-5 rounded-3xl p-8">
            {error && (
              <div className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-xs text-accent">
                {error}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-muted">Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Topic</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
              >
                {['General', 'Safety & Trust', 'Creator Support', 'Agency Partnership', 'Billing'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Message</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
