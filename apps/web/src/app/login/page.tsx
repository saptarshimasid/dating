'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { VybemeLogo } from '@/components/brand-ui';
import { ThemeToggle } from '@/components/theme-and-motion';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { AuthSession } from '@vybeme/types';

const DEMO_ACCOUNTS = [
  { label: 'Member (Marcus)', email: 'marcus@vybeme.app', role: 'USER', dest: '/app' },
  { label: 'Creator (Elena)', email: 'elena@vybeme.app', role: 'CREATOR', dest: '/creator' },
  { label: 'Agency Owner', email: 'agency@vybeme.app', role: 'AGENCY', dest: '/agency' },
  { label: 'Moderator', email: 'mod@vybeme.app', role: 'MOD', dest: '/admin' },
  { label: 'Finance Admin', email: 'finance@vybeme.app', role: 'FIN', dest: '/admin' },
  { label: 'Super Admin', email: 'admin@vybeme.app', role: 'ADMIN', dest: '/admin' },
];

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAppStore((s) => s.setSession);
  const pushToast = useAppStore((s) => s.pushToast);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  async function doLogin(loginEmail: string, loginPass: string, dest?: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<AuthSession>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      setSession({
        user: res.user,
        permissions: res.permissions,
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        walletSummary: res.walletSummary,
      });
      pushToast({ title: `Welcome back, ${res.user.displayName}`, tone: 'success' });
      const target =
        dest ||
        (!res.user.onboardingCompleted
          ? '/onboarding'
          : res.user.role === 'SUPER_ADMIN' || res.user.role === 'MODERATOR' || res.user.role === 'FINANCE_ADMIN'
            ? '/admin'
            : res.user.role === 'AGENCY_OWNER'
              ? '/agency'
              : res.user.isCreator
                ? '/creator'
                : '/app');
      router.push(target);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await doLogin(email, password);
  }

  async function handleForgot() {
    if (!email) {
      setError('Enter your email above to request a password reset.');
      return;
    }
    await apiFetch('/auth/password-reset/request', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }).catch(() => {});
    setResetSent(true);
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-bg px-4 py-12">
      <img
        src="/images/hero-bg.jpg"
        alt="Midnight ambiance"
        className="fixed inset-0 h-full w-full object-cover opacity-20"
      />
      <div className="fixed inset-0 bg-gradient-to-br from-bg via-bg/90 to-[#180F29]/90" />
      <div className="fixed right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle compact />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong relative z-10 w-full max-w-md rounded-[2rem] p-8 shadow-2xl"
      >
        <div className="flex justify-center">
          <VybemeLogo />
        </div>
        <h1 className="mt-6 text-center font-display text-2xl font-bold text-white">
          Welcome back
        </h1>
        <p className="mt-1.5 text-center text-sm text-muted">
          Sign in to continue your conversations and live sessions.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-xs text-accent">
            {error}
          </div>
        )}
        {resetSent && (
          <div className="mt-4 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-xs text-success">
            Reset link queued (development adapter). Check server logs in production.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-muted">Email address</label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-surface-2 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-muted">Password</label>
              <button
                type="button"
                onClick={handleForgot}
                className="text-xs text-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative mt-1.5">
              <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-muted" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-surface-2 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* OAuth Adapters (labeled honestly as needing env credentials) */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              pushToast({
                title: 'Google OAuth not configured',
                description: 'Add GOOGLE_CLIENT_ID in .env to enable live SSO.',
              })
            }
            className="rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-xs font-medium text-muted hover:bg-white/[0.07] hover:text-white"
          >
            Google (Config)
          </button>
          <button
            type="button"
            onClick={() =>
              pushToast({
                title: 'Apple SSO not configured',
                description: 'Add APPLE_CLIENT_ID in .env to enable live SSO.',
              })
            }
            className="rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-xs font-medium text-muted hover:bg-white/[0.07] hover:text-white"
          >
            Apple (Config)
          </button>
        </div>

        {/* Clearly labeled Development Seed Quick-Login */}
        <div className="mt-6 rounded-2xl border border-warning/25 bg-warning/[0.06] p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warning">
            <ShieldCheck className="h-3.5 w-3.5" />
            Development Quick-Sign-In (Seeded Roles)
          </p>
          <p className="mt-1 text-[11px] text-muted">
            Password: <code className="text-white/90">Vybeme@2026</code>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => doLogin(acc.email, 'Vybeme@2026', acc.dest)}
                className="rounded-lg border border-white/10 bg-surface-2 px-2.5 py-2 text-left text-[11px] font-medium text-white/90 transition hover:border-primary/60 hover:bg-primary/15"
              >
                <span className="block truncate">{acc.label}</span>
                <span className="text-[10px] text-muted">{acc.role}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          New to VYBEME?{' '}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Create an 18+ account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
