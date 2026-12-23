'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { VybemeLogo } from '@/components/brand-ui';
import { ThemeToggle } from '@/components/theme-and-motion';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { AuthSession } from '@vybeme/types';

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAppStore((s) => s.setSession);
  const pushToast = useAppStore((s) => s.pushToast);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1998-06-15');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function requestOtp() {
    setError('');
    try {
      const res = await apiFetch<{ devOtpCode?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ identifier: phone || email }),
      });
      if (res.devOtpCode) {
        setDevOtpHint(res.devOtpCode);
        pushToast({ title: 'Dev OTP Generated', description: `Code: ${res.devOtpCode}` });
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function verifyOtp() {
    setError('');
    try {
      await apiFetch('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ identifier: phone || email, code: otpCode }),
      });
      setOtpVerified(true);
      pushToast({ title: 'Verification confirmed', tone: 'success' });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<AuthSession>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          displayName,
          email,
          phone,
          dateOfBirth,
          password,
          acceptedTerms,
        }),
      });
      setSession({
        user: res.user,
        permissions: res.permissions,
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        walletSummary: res.walletSummary,
      });
      pushToast({ title: 'Account created! Complete your profile.', tone: 'success' });
      router.push('/onboarding');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-bg px-4 py-12">
      <img
        src="/images/hero-bg.jpg"
        alt="VYBEME midnight ambiance"
        className="fixed inset-0 h-full w-full object-cover opacity-20"
      />
      <div className="fixed inset-0 bg-gradient-to-br from-bg via-bg/92 to-[#190F2D]/90" />
      <div className="fixed right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle compact />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong relative z-10 w-full max-w-lg rounded-[2rem] p-8 shadow-2xl"
      >
        <div className="flex justify-center">
          <VybemeLogo />
        </div>
        <h1 className="mt-5 text-center font-display text-2xl font-bold text-white">
          Create your 18+ account
        </h1>
        <p className="mt-1 text-center text-sm text-muted">
          Join verified adults discovering real conversations worldwide.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-xs text-accent">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-muted">Display Name</label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Maya Lin"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Date of Birth (18+ required)</label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maya@example.com"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-muted">Mobile (optional)</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Password (8+ chars, A-Z, 0-9)</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Vybeme@2026"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Optional OTP Dev Verification */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted">
                Optional OTP Verification {otpVerified ? '✓ Verified' : '(Dev adapter)'}
              </span>
              <button
                type="button"
                onClick={requestOtp}
                disabled={!email && !phone}
                className="text-xs font-semibold text-primary hover:underline disabled:opacity-40"
              >
                Send OTP
              </button>
            </div>
            {devOtpHint && !otpVerified && (
              <div className="mt-2.5 flex gap-2">
                <input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder={`Enter ${devOtpHint}`}
                  className="flex-1 rounded-lg border border-white/10 bg-surface-2 px-3 py-1.5 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={verifyOtp}
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Verify
                </button>
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 accent-primary"
            />
            <span>
              I confirm I am at least <strong className="text-white">18 years old</strong> and agree to the{' '}
              <Link href="/terms" className="text-primary hover:underline">Terms</Link>,{' '}
              <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>, and{' '}
              <Link href="/guidelines" className="text-primary hover:underline">Community Guidelines</Link>.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Create Account & Start Onboarding'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-success">
          <ShieldCheck className="h-3.5 w-3.5" />
          Server-verified age eligibility & encrypted session tokens
        </div>

        <p className="mt-4 text-center text-xs text-muted">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
