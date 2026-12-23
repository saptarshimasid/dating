'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Award, Crown, Gem, IndianRupee, Radio, TrendingUp, ArrowUpRight } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { WalletSummary } from '@vybeme/types';

interface CreatorData {
  wallet: WalletSummary;
  level: { level: number; name: string; minDiamonds: number; badgeColor: string };
  nextLevel: { level: number; name: string; minDiamonds: number } | null;
  earningsSeries: { label: string; inr: number }[];
  summary: {
    dailyEarningsInr: number;
    weeklyEarningsInr: number;
    monthlyEarningsInr: number;
    totalGiftsReceived: number;
    totalStreamHours: number;
    totalCallsCompleted: number;
  };
  withdrawals: { id: string; amountInr: number; method: string; accountLabel: string; status: string; createdAt: string }[];
}

function CreatorBody() {
  const pushToast = useAppStore((s) => s.pushToast);
  const updateWallet = useAppStore((s) => s.updateWallet);

  const [data, setData] = useState<CreatorData | null>(null);
  const [amount, setAmount] = useState('1000');
  const [method, setMethod] = useState<'UPI' | 'BANK_TRANSFER'>('UPI');
  const [accountLabel, setAccountLabel] = useState('creator@okaxis');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    apiFetch<CreatorData>('/creator/dashboard')
      .then((res) => {
        setData(res);
        updateWallet(res.wallet);
      })
      .catch(() => {});
  }, [updateWallet]);

  useEffect(() => {
    load();
  }, [load]);

  async function requestWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ wallet: WalletSummary }>('/creator/withdrawals', {
        method: 'POST',
        body: JSON.stringify({ amountInr: Number(amount), method, accountLabel }),
      });
      updateWallet(res.wallet);
      pushToast({ title: 'Withdrawal requested', description: 'Held on ledger awaiting Finance Admin approval.', tone: 'success' });
      load();
    } catch (err) {
      pushToast({ title: 'Request failed', description: (err as Error).message, tone: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  if (!data) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-warning border-t-transparent" />
      </div>
    );
  }

  const maxBar = Math.max(...data.earningsSeries.map((d) => d.inr), 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-warning">
            <Crown className="h-3.5 w-3.5" /> Creator Studio
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Level {data.level.level} · {data.level.name}
          </h1>
        </div>
        <Link href="/app/live" className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold">
          <Radio className="h-4 w-4" /> Go Live Now
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Today Earnings', value: `₹${data.summary.dailyEarningsInr.toLocaleString()}`, icon: TrendingUp, tone: 'text-success' },
          { label: 'Weekly Earnings', value: `₹${data.summary.weeklyEarningsInr.toLocaleString()}`, icon: IndianRupee, tone: 'text-primary' },
          { label: 'Diamonds', value: data.wallet.diamonds.toLocaleString(), icon: Gem, tone: 'text-secondary' },
          { label: 'Withdrawable', value: `₹${data.wallet.withdrawableBalanceInr.toLocaleString()}`, icon: Award, tone: 'text-warning' },
        ].map((k) => (
          <div key={k.label} className="surface-card rounded-3xl p-5">
            <k.icon className={`h-5 w-5 ${k.tone}`} />
            <p className="mt-3 text-xs text-muted">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Weekly Earnings Chart + Withdrawal Form */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="surface-card rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-white">Weekly Earnings (INR)</h2>
          <div className="mt-6 flex h-56 items-end justify-between gap-3">
            {data.earningsSeries.map((pt) => (
              <div key={pt.label} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[10px] text-muted">₹{pt.inr}</span>
                <div className="relative flex w-full items-end overflow-hidden rounded-t-xl bg-white/5" style={{ height: '160px' }}>
                  <div
                    className="w-full rounded-t-xl bg-vybe-gradient transition-all duration-700"
                    style={{ height: `${Math.round((pt.inr / maxBar) * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-white">{pt.label}</span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={requestWithdraw} className="surface-card space-y-4 rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-white">Request Payout</h2>
          <p className="text-xs text-muted">Available: ₹{data.wallet.withdrawableBalanceInr.toLocaleString()} (Min ₹500)</p>
          <div>
            <label className="text-xs text-muted">Amount (INR)</label>
            <input type="number" min={500} value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label className="text-xs text-muted">Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value as 'UPI' | 'BANK_TRANSFER')} className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none">
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer (IMPS/NEFT)</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted">Account Label</label>
            <input value={accountLabel} onChange={(e) => setAccountLabel(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold">
            Submit Withdrawal <ArrowUpRight className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Withdrawal History */}
      <div className="surface-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-white">Withdrawal History</h2>
        <div className="mt-4 divide-y divide-white/[0.06]">
          {data.withdrawals.length === 0 ? (
            <p className="py-4 text-sm text-muted">No withdrawal requests yet.</p>
          ) : (
            data.withdrawals.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold text-white">₹{w.amountInr.toLocaleString()} · {w.method}</p>
                  <p className="text-xs text-muted">{w.accountLabel} · {new Date(w.createdAt).toLocaleString()}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${w.status === 'PAID' ? 'bg-success/15 text-success' : w.status === 'REJECTED' ? 'bg-accent/15 text-accent' : 'bg-warning/15 text-warning'}`}>
                  {w.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function CreatorPage() {
  return (
    <AppShell>
      <CreatorBody />
    </AppShell>
  );
}
