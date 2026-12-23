'use client';

import { useEffect, useState, useCallback } from 'react';
import { Coins, Gem, IndianRupee, ShieldCheck, Sparkles, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { GiftItem, LedgerEntry, WalletSummary } from '@vybeme/types';

interface RechargePkg {
  id: string;
  name: string;
  coins: number;
  bonusCoins: number;
  priceInr: number;
  priceUsd: number;
  badge: string | null;
}

export default function WalletPage() {
  const updateWallet = useAppStore((s) => s.updateWallet);
  const pushToast = useAppStore((s) => s.pushToast);

  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [packages, setPackages] = useState<RechargePkg[]>([]);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [paymentMode, setPaymentMode] = useState('dev_sandbox');
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [wRes, pRes, gRes] = await Promise.all([
      apiFetch<{ wallet: WalletSummary; ledger: LedgerEntry[]; paymentMode: string }>('/wallet/me'),
      apiFetch<{ packages: RechargePkg[]; paymentMode: string }>('/payments/packages'),
      apiFetch<GiftItem[]>('/gifts'),
    ]);
    setWallet(wRes.wallet);
    setLedger(wRes.ledger);
    setPaymentMode(wRes.paymentMode);
    setPackages(pRes.packages);
    setGifts(gRes);
    updateWallet(wRes.wallet);
  }, [updateWallet]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function recharge(pkg: RechargePkg) {
    setBuyingId(pkg.id);
    try {
      const orderRes = await apiFetch<{ payment: { providerOrderId: string }; notice: string }>('/payments/orders', {
        method: 'POST',
        body: JSON.stringify({ packageId: pkg.id, provider: 'DEV_SANDBOX' }),
      });
      const verified = await apiFetch<{ wallet: WalletSummary }>('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ orderId: orderRes.payment.providerOrderId, simulateSuccess: true }),
      });
      updateWallet(verified.wallet);
      pushToast({
        title: `+${pkg.coins + pkg.bonusCoins} coins added (Dev Sandbox)`,
        description: 'Recorded via immutable server-side ledger.',
        tone: 'success',
      });
      load();
    } catch (err) {
      pushToast({ title: 'Recharge failed', description: (err as Error).message, tone: 'error' });
    } finally {
      setBuyingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Wallet & Virtual Gifts</h1>
          <p className="mt-1 text-sm text-muted">Authoritative server-side wallet with atomic, idempotent ledger accounting.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/35 bg-warning/10 px-3.5 py-1.5 text-xs font-medium text-warning">
          <ShieldCheck className="h-3.5 w-3.5" />
          Payment Mode: {paymentMode === 'dev_sandbox' ? 'DEV SANDBOX (No real charge)' : paymentMode}
        </span>
      </div>

      {/* Balances */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Coins Balance', value: (wallet?.coins ?? 0).toLocaleString(), icon: Coins, tone: 'text-warning' },
          { label: 'Diamonds Earned', value: (wallet?.diamonds ?? 0).toLocaleString(), icon: Gem, tone: 'text-primary' },
          { label: 'Withdrawable INR', value: `₹${(wallet?.withdrawableBalanceInr ?? 0).toLocaleString()}`, icon: IndianRupee, tone: 'text-success' },
          { label: 'Promo Credits', value: (wallet?.promotionalCredits ?? 0).toLocaleString(), icon: Sparkles, tone: 'text-accent' },
        ].map((card) => (
          <div key={card.label} className="surface-card rounded-3xl p-5">
            <card.icon className={`h-5 w-5 ${card.tone}`} />
            <p className="mt-3 text-xs text-muted">{card.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Recharge Packages */}
      <section>
        <h2 className="mb-4 font-display text-lg font-semibold text-white">Recharge Coins</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {packages.map((pkg) => (
            <div key={pkg.id} className="surface-card flex flex-col justify-between rounded-3xl p-5 transition hover:border-primary/50">
              <div>
                {pkg.badge && (
                  <span className="inline-block rounded-full bg-secondary/25 px-2.5 py-0.5 text-[10px] font-bold text-secondary">
                    {pkg.badge}
                  </span>
                )}
                <h3 className="mt-2 font-display text-base font-semibold text-white">{pkg.name}</h3>
                <p className="mt-2 flex items-baseline gap-1 font-display text-2xl font-bold text-warning">
                  {pkg.coins.toLocaleString()}
                  <span className="text-xs font-medium text-success">+{pkg.bonusCoins}</span>
                </p>
                <p className="text-[11px] text-muted">Coins (incl. bonus)</p>
              </div>
              <button
                disabled={buyingId === pkg.id}
                onClick={() => recharge(pkg)}
                className="btn-primary mt-5 w-full rounded-xl py-2 text-xs font-semibold disabled:opacity-50"
              >
                {buyingId === pkg.id ? 'Verifying...' : `₹${pkg.priceInr} / $${pkg.priceUsd}`}
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">
          Production adapters ready for Razorpay, Cashfree, Apple In-App Purchase, and Google Play Billing with HMAC webhook verification.
        </p>
      </section>

      {/* Gift Store */}
      <section className="surface-card rounded-3xl p-6">
        <h2 className="mb-4 font-display text-lg font-semibold text-white">Virtual Gift Catalogue</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {gifts.map((g) => (
            <div key={g.id} className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
              <span className="text-3xl">{g.icon}</span>
              <p className="mt-2 text-[11px] font-semibold text-white">{g.name}</p>
              <p className="text-[10px] text-muted">{g.category}</p>
              <p className="mt-1 text-xs font-bold text-warning">{g.priceCoins}c</p>
            </div>
          ))}
        </div>
      </section>

      {/* Immutable Ledger */}
      <section className="surface-card overflow-hidden rounded-3xl p-6">
        <h2 className="mb-4 font-display text-lg font-semibold text-white">Immutable Financial Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Description</th>
                <th className="py-2.5 pr-4">Amount</th>
                <th className="py-2.5 pr-4">Balance After</th>
                <th className="py-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {ledger.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 font-medium text-white">
                      {l.amount >= 0 ? (
                        <ArrowDownLeft className="h-3 w-3 text-success" />
                      ) : (
                        <ArrowUpRight className="h-3 w-3 text-accent" />
                      )}
                      {l.type}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-white/85">{l.description}</td>
                  <td className={`py-3 pr-4 font-semibold ${l.amount >= 0 ? 'text-success' : 'text-accent'}`}>
                    {l.amount >= 0 ? '+' : ''}
                    {l.amount} {l.currency}
                  </td>
                  <td className="py-3 pr-4 text-muted">{l.balanceAfter}</td>
                  <td className="py-3 text-muted">{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
