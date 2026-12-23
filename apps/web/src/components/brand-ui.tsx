'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { BadgeCheck, ShieldAlert, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';

export function VybemeLogo({ className = '', showTagline = false }: { className?: string; showTagline?: boolean }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-vybe-gradient shadow-[0_8px_24px_-6px_rgba(168,85,247,0.75)] transition-transform duration-300 group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 6.5 12 18.5l7.5-12" />
          <circle cx="12" cy="7.5" r="2" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold tracking-[0.14em] text-ink">
          VYBE<span className="text-gradient">ME</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[10px] tracking-[0.18em] text-muted uppercase">
            Meet Beyond the Moment
          </span>
        )}
      </span>
    </Link>
  );
}

export function MagneticButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={(e) => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const x = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
        const y = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
        setPos({ x, y });
      }}
      onMouseLeave={() => setPos({ x: 0, y: 0 })}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}

export function VerifiedBadge({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  return (
    <BadgeCheck
      className={`${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} inline-block shrink-0 text-sky-400`}
      aria-label="Verified profile"
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="surface-card overflow-hidden rounded-3xl p-4">
      <div className="h-52 w-full animate-pulse rounded-2xl bg-white/5" />
      <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-white/5" />
      <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-white/5" />
    </div>
  );
}

export function ReportModal({
  open,
  onClose,
  targetUserId,
  targetName,
  targetContentType = 'USER',
  targetContentId,
  onBlocked,
}: {
  open: boolean;
  onClose: () => void;
  targetUserId?: string;
  targetName: string;
  targetContentType?: 'USER' | 'STREAM' | 'POST' | 'MESSAGE' | 'PARTY_ROOM' | 'CALL';
  targetContentId?: string;
  onBlocked?: () => void;
}) {
  const pushToast = useAppStore((s) => s.pushToast);
  const [reason, setReason] = useState('Harassment or Bullying');
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (details.trim().length < 5) {
      pushToast({ title: 'Add brief details', description: 'Please describe the issue (min 5 chars).', tone: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/reports', {
        method: 'POST',
        body: JSON.stringify({ targetUserId, targetContentType, targetContentId, reason, details }),
      });
      if (alsoBlock && targetUserId) {
        await apiFetch(`/users/${targetUserId}/block`, { method: 'POST' });
        onBlocked?.();
      }
      pushToast({
        title: 'Safety report submitted',
        description: 'Our Trust & Safety team will review this promptly.',
        tone: 'success',
      });
      setDetails('');
      onClose();
    } catch (err) {
      pushToast({ title: 'Could not submit report', description: (err as Error).message, tone: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-strong w-full max-w-md rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-accent">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="font-display text-lg font-semibold text-white">Report {targetName}</h3>
          </div>
          <button onClick={onClose} aria-label="Close report dialog" className="text-muted hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-muted">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-sm text-white outline-none focus:border-primary"
            >
              {[
                'Harassment or Bullying',
                'Scam or Financial Fraud',
                'Inappropriate / Adult Content',
                'Impersonation or Catfishing',
                'Underage Safety Concern',
                'Spam or Advertising',
                'Other',
              ].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted">Details</label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              placeholder="Share what happened so moderators can act fast..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-sm text-white placeholder:text-muted/60 outline-none focus:border-primary"
            />
          </div>
          {targetUserId && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(e) => setAlsoBlock(e.target.checked)}
                className="accent-primary"
              />
              Also block {targetName} immediately
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-muted hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
