'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  Check,
  IndianRupee,
  Radio,
  Shield,
  ShieldAlert,
  Users,
  X,
  FileText,
  Settings,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { SafeUserProfile } from '@vybeme/types';

interface AdminOverview {
  role: string;
  capabilities: { canModerate: boolean; canFinance: boolean; isSuperAdmin: boolean };
  kpis: {
    totalUsers: number;
    onlineUsers: number;
    verifiedUsers: number;
    activeCalls: number;
    activeStreams: number;
    activePartyRooms: number;
    openReports: number | null;
    pendingVerifications: number | null;
    rechargeRevenueInr: number | null;
    giftTransactions: number | null;
    pendingWithdrawals: number | null;
  };
  users: (SafeUserProfile & { email?: string })[];
  streams: { id: string; title: string; category: string; status: string; viewerCount: number; hostName: string }[];
  partyRooms: { id: string; title: string; participantCount: number; capacity: number; isPrivate: boolean }[];
  agencies: { id: string; name: string; verified: boolean; commissionRate: number; hostCount: number }[];
  reports: { id: string; reason: string; details: string; status: string; targetContentType: string; createdAt: string }[];
  withdrawals: { id: string; userName: string; amountInr: number; method: string; accountLabel: string; status: string }[];
  gifts: { id: string; name: string; icon: string; category: string; priceCoins: number }[];
  tickets: { id: string; name: string; email: string; topic: string; message: string; status: string }[];
  cmsPages: { slug: string; title: string; summary: string }[];
  platformConfig: {
    maintenanceMode: boolean;
    defaultCallCoinsPerMinute: number;
    platformCommissionRate: number;
    minWithdrawalInr: number;
    aiModerationEnabled: boolean;
    registrationOpen: boolean;
  };
  auditLogs: { id: string; domain: string; action: string; actorId: string; createdAt: string }[];
}

function AdminBody() {
  const pushToast = useAppStore((s) => s.pushToast);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'overview' | 'users' | 'moderation' | 'finance' | 'ops' | 'audit'>('overview');

  const load = useCallback(() => {
    apiFetch<AdminOverview>('/admin/overview')
      .then(setData)
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function actionReport(id: string, actionType: 'DISMISS' | 'WARN' | 'SUSPEND') {
    await apiFetch(`/admin/moderation/reports/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ actionType, notes: `Actioned via Admin Console (${actionType})` }),
    });
    pushToast({ title: `Report ${actionType.toLowerCase()}ed`, tone: 'success' });
    load();
  }

  async function decideWithdrawal(id: string, decision: 'PAID' | 'REJECTED') {
    await apiFetch(`/admin/finance/withdrawals/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    pushToast({ title: `Withdrawal marked ${decision}`, tone: 'success' });
    load();
  }

  async function toggleVerification(id: string, decision: 'VERIFIED' | 'REJECTED') {
    await apiFetch(`/admin/moderation/verifications/${id}`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    pushToast({ title: `Verification ${decision}`, tone: 'success' });
    load();
  }

  async function toggleConfig(key: 'maintenanceMode' | 'aiModerationEnabled' | 'registrationOpen') {
    if (!data) return;
    await apiFetch('/admin/config', {
      method: 'PATCH',
      body: JSON.stringify({ [key]: !data.platformConfig[key] }),
    });
    pushToast({ title: 'Platform config updated', tone: 'success' });
    load();
  }

  if (error) {
    return (
      <div className="surface-card mx-auto max-w-lg rounded-3xl p-10 text-center">
        <Shield className="mx-auto h-10 w-10 text-accent" />
        <h1 className="mt-4 font-display text-xl font-bold text-white">Admin Authorization Required</h1>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <p className="mt-2 text-xs text-muted">
          Use <code className="text-white">admin@vybeme.app</code>, <code className="text-white">mod@vybeme.app</code>, or <code className="text-white">finance@vybeme.app</code> to inspect role-separated access.
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            <Shield className="h-3.5 w-3.5" /> Governance Console · {data.role}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Administration Dashboard</h1>
        </div>
        <div className="flex gap-2 text-[11px]">
          <span className={`rounded-full px-3 py-1 font-semibold ${data.capabilities.canModerate ? 'bg-success/15 text-success' : 'bg-white/5 text-muted'}`}>
            Moderation: {data.capabilities.canModerate ? 'Enabled' : 'Isolated'}
          </span>
          <span className={`rounded-full px-3 py-1 font-semibold ${data.capabilities.canFinance ? 'bg-warning/15 text-warning' : 'bg-white/5 text-muted'}`}>
            Finance: {data.capabilities.canFinance ? 'Enabled' : 'Isolated'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: 'overview', l: 'Overview' },
          { k: 'users', l: 'Users & Verifications' },
          ...(data.capabilities.canModerate ? [{ k: 'moderation', l: 'Moderation Queue' }] : []),
          ...(data.capabilities.canFinance ? [{ k: 'finance', l: 'Finance & Withdrawals' }] : []),
          { k: 'ops', l: 'Streams, Agencies & Config' },
          { k: 'audit', l: 'Audit Logs' },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k as typeof tab)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              tab === t.k ? 'bg-accent text-white' : 'border border-white/10 bg-surface text-muted hover:text-white'
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {/* Overview KPIs */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Users', value: data.kpis.totalUsers, icon: Users, tone: 'text-white' },
              { label: 'Online Right Now', value: data.kpis.onlineUsers, icon: Activity, tone: 'text-success' },
              { label: 'Active Streams', value: data.kpis.activeStreams, icon: Radio, tone: 'text-secondary' },
              { label: 'Party Rooms', value: data.kpis.activePartyRooms, icon: Users, tone: 'text-primary' },
              ...(data.capabilities.canModerate
                ? [{ label: 'Open Reports', value: data.kpis.openReports ?? 0, icon: ShieldAlert, tone: 'text-accent' }]
                : []),
              ...(data.capabilities.canFinance
                ? [
                    { label: 'Verified Revenue', value: `₹${(data.kpis.rechargeRevenueInr ?? 0).toLocaleString()}`, icon: IndianRupee, tone: 'text-warning' },
                    { label: 'Pending Withdrawals', value: data.kpis.pendingWithdrawals ?? 0, icon: IndianRupee, tone: 'text-accent' },
                    { label: 'Gift Transactions', value: data.kpis.giftTransactions ?? 0, icon: Activity, tone: 'text-primary' },
                  ]
                : []),
            ].map((k) => (
              <div key={k.label} className="surface-card rounded-3xl p-5">
                <k.icon className={`h-5 w-5 ${k.tone}`} />
                <p className="mt-3 text-xs text-muted">{k.label}</p>
                <p className="mt-1 font-display text-2xl font-bold text-white">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="surface-card rounded-3xl p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <FileText className="h-4 w-4 text-primary" /> Support Tickets ({data.tickets.length})
            </h2>
            <div className="mt-3 divide-y divide-white/[0.06]">
              {data.tickets.map((t) => (
                <div key={t.id} className="py-3 text-xs">
                  <p className="font-semibold text-white">{t.name} <span className="text-muted">({t.topic})</span></p>
                  <p className="mt-0.5 text-muted">{t.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="surface-card overflow-x-auto rounded-3xl p-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-muted">
                <th className="py-2 pr-4">User</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Verification</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-white">{u.displayName}</p>
                    <p className="text-[11px] text-muted">{u.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-white/80">{u.role}</td>
                  <td className="py-3 pr-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${u.accountStatus === 'ACTIVE' ? 'bg-success/15 text-success' : 'bg-accent/15 text-accent'}`}>
                      {u.accountStatus}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-muted">{u.verificationStatus}</td>
                  <td className="py-3">
                    {data.capabilities.canModerate && (
                      <div className="flex gap-1.5">
                        <button onClick={() => toggleVerification(u.id, 'VERIFIED')} className="rounded bg-success/15 px-2 py-1 text-[10px] text-success">Verify</button>
                        <button onClick={() => toggleVerification(u.id, 'REJECTED')} className="rounded bg-white/5 px-2 py-1 text-[10px] text-muted">Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Moderation Queue */}
      {tab === 'moderation' && (
        <div className="surface-card space-y-3 rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-white">Safety & Moderation Queue</h2>
          {data.reports.length === 0 ? (
            <p className="text-sm text-muted">Queue is clear.</p>
          ) : (
            data.reports.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/[0.03] p-4">
                <div>
                  <p className="text-sm font-semibold text-white">{r.reason} <span className="text-xs text-muted">({r.targetContentType})</span></p>
                  <p className="mt-1 text-xs text-muted">{r.details}</p>
                </div>
                {r.status === 'OPEN' ? (
                  <div className="flex gap-2">
                    <button onClick={() => actionReport(r.id, 'DISMISS')} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-muted">Dismiss</button>
                    <button onClick={() => actionReport(r.id, 'WARN')} className="rounded-lg bg-warning/20 px-3 py-1.5 text-xs text-warning">Warn</button>
                    <button onClick={() => actionReport(r.id, 'SUSPEND')} className="rounded-lg bg-accent/20 px-3 py-1.5 text-xs text-accent">Suspend</button>
                  </div>
                ) : (
                  <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-muted">{r.status}</span>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Finance & Withdrawals */}
      {tab === 'finance' && (
        <div className="surface-card space-y-4 rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-white">Creator Withdrawals & Payouts</h2>
          {data.withdrawals.map((w) => (
            <div key={w.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/[0.03] p-4">
              <div>
                <p className="text-sm font-semibold text-white">{w.userName} · ₹{w.amountInr.toLocaleString()}</p>
                <p className="text-xs text-muted">{w.method} · {w.accountLabel}</p>
              </div>
              {w.status === 'PENDING' ? (
                <div className="flex gap-2">
                  <button onClick={() => decideWithdrawal(w.id, 'PAID')} className="inline-flex items-center gap-1 rounded-lg bg-success/20 px-3 py-1.5 text-xs font-semibold text-success">
                    <Check className="h-3.5 w-3.5" /> Mark Paid
                  </button>
                  <button onClick={() => decideWithdrawal(w.id, 'REJECTED')} className="inline-flex items-center gap-1 rounded-lg bg-accent/20 px-3 py-1.5 text-xs font-semibold text-accent">
                    <X className="h-3.5 w-3.5" /> Reject & Refund
                  </button>
                </div>
              ) : (
                <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-muted">{w.status}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Ops, Streams, Agencies & Platform Config */}
      {tab === 'ops' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="surface-card rounded-3xl p-6">
            <h2 className="font-display text-base font-semibold text-white">Live Streams & Agencies</h2>
            <div className="mt-3 space-y-2 text-xs">
              {data.streams.map((s) => (
                <div key={s.id} className="flex justify-between rounded-xl bg-white/[0.03] p-3">
                  <span className="text-white">{s.title}</span>
                  <span className="text-secondary">{s.viewerCount} viewers</span>
                </div>
              ))}
              {data.agencies.map((a) => (
                <div key={a.id} className="flex justify-between rounded-xl bg-primary/10 p-3">
                  <span className="text-white">{a.name}</span>
                  <span className="text-primary">{a.hostCount} hosts · {Math.round(a.commissionRate * 100)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Settings className="h-4 w-4 text-primary" /> Platform Configuration
            </h2>
            <div className="mt-4 space-y-3 text-xs">
              {(['registrationOpen', 'aiModerationEnabled', 'maintenanceMode'] as const).map((key) => (
                <div key={key} className="flex items-center justify-between rounded-xl bg-white/[0.03] p-3">
                  <span className="font-medium text-white">{key}</span>
                  <button
                    disabled={!data.capabilities.isSuperAdmin}
                    onClick={() => toggleConfig(key)}
                    className={`rounded-full px-3 py-1 font-semibold ${
                      data.platformConfig[key] ? 'bg-success/20 text-success' : 'bg-white/10 text-muted'
                    } disabled:opacity-50`}
                  >
                    {data.platformConfig[key] ? 'ON' : 'OFF'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {tab === 'audit' && (
        <div className="surface-card rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-white">Immutable Audit Logs</h2>
          <div className="mt-4 divide-y divide-white/[0.05] text-xs">
            {data.auditLogs.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="rounded bg-white/10 px-2 py-0.5 font-semibold text-primary">{l.domain}</span>{' '}
                  <span className="text-white">{l.action}</span>
                </div>
                <span className="text-muted">{new Date(l.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <AppShell>
      <AdminBody />
    </AppShell>
  );
}
