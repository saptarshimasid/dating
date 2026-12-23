'use client';

import { useEffect, useState, useCallback } from 'react';
import { Building2, Check, IndianRupee, Users, X, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { SafeUserProfile } from '@vybeme/types';

interface AgencyData {
  agency: { id: string; name: string; description: string; verified: boolean; commissionRate: number };
  hosts: { hostUserId: string; status: string; totalDiamonds: number; earningsInr: number; host: SafeUserProfile }[];
  commissions: { id: string; hostUserId: string; sourceId: string; amountInr: number; createdAt: string }[];
  stats: { approvedHosts: number; pendingHosts: number; totalCommissionInr: number; commissionRatePercent: number };
}

function AgencyBody() {
  const pushToast = useAppStore((s) => s.pushToast);
  const [data, setData] = useState<AgencyData | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    apiFetch<AgencyData>('/agency/dashboard')
      .then(setData)
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(hostUserId: string, status: 'APPROVED' | 'REJECTED') {
    try {
      await apiFetch(`/agency/hosts/${hostUserId}/decision`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      pushToast({ title: `Host ${status.toLowerCase()}`, tone: 'success' });
      load();
    } catch (err) {
      pushToast({ title: 'Error', description: (err as Error).message, tone: 'error' });
    }
  }

  if (error) {
    return (
      <div className="surface-card mx-auto max-w-lg rounded-3xl p-10 text-center">
        <Building2 className="mx-auto h-10 w-10 text-accent" />
        <h1 className="mt-4 font-display text-xl font-bold text-white">Agency Access Restricted</h1>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <p className="mt-2 text-xs text-muted">Sign in with <code className="text-white">agency@vybeme.app</code> to preview the isolated Agency Portal.</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <Building2 className="h-3.5 w-3.5" /> Isolated Agency Portal
        </p>
        <h1 className="mt-1 flex items-center gap-2 font-display text-3xl font-bold text-white">
          {data.agency.name}
          {data.agency.verified && <ShieldCheck className="h-6 w-6 text-success" />}
        </h1>
        <p className="mt-1 text-sm text-muted">{data.agency.description}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Approved Hosts', value: data.stats.approvedHosts, icon: Users, tone: 'text-success' },
          { label: 'Pending Approvals', value: data.stats.pendingHosts, icon: Users, tone: 'text-warning' },
          { label: 'Commission Earned', value: `₹${data.stats.totalCommissionInr.toLocaleString()}`, icon: IndianRupee, tone: 'text-primary' },
          { label: 'Agency Rate', value: `${data.stats.commissionRatePercent}%`, icon: Building2, tone: 'text-secondary' },
        ].map((k) => (
          <div key={k.label} className="surface-card rounded-3xl p-5">
            <k.icon className={`h-5 w-5 ${k.tone}`} />
            <p className="mt-3 text-xs text-muted">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Host Roster & Approvals */}
      <div className="surface-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-white">Host Roster & Applications</h2>
        <div className="mt-4 divide-y divide-white/[0.06]">
          {data.hosts.map((h) => (
            <div key={h.hostUserId} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                <img src={h.host.avatarUrl} alt={h.host.displayName} className="h-11 w-11 rounded-full object-cover" />
                <div>
                  <p className="text-sm font-semibold text-white">{h.host.displayName}</p>
                  <p className="text-xs text-muted">{h.host.cityLabel} · {h.totalDiamonds.toLocaleString()} diamonds · ₹{h.earningsInr.toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {h.status === 'PENDING' ? (
                  <>
                    <button onClick={() => decide(h.hostUserId, 'APPROVED')} className="inline-flex items-center gap-1 rounded-full bg-success/20 px-3 py-1.5 text-xs font-semibold text-success">
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button onClick={() => decide(h.hostUserId, 'REJECTED')} className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-3 py-1.5 text-xs font-semibold text-accent">
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                ) : (
                  <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-muted">{h.status}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Commission History */}
      <div className="surface-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-white">Commission Records</h2>
        <div className="mt-4 divide-y divide-white/[0.06]">
          {data.commissions.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium text-white">Source: {c.sourceId}</p>
                <p className="text-xs text-muted">{new Date(c.createdAt).toLocaleString()}</p>
              </div>
              <span className="font-semibold text-success">+₹{c.amountInr.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AgencyPage() {
  return (
    <AppShell>
      <AgencyBody />
    </AppShell>
  );
}
