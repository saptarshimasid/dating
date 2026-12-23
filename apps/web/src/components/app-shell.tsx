'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Compass,
  Shuffle,
  Video,
  Radio,
  Users,
  MessageCircle,
  Sparkles,
  Bell,
  Wallet,
  User,
  Settings,
  LogOut,
  Crown,
  Building2,
  Shield,
  Coins,
} from 'lucide-react';
import { VybemeLogo } from './brand-ui';
import { ThemeToggle } from './theme-and-motion';
import { useAppStore } from '@/lib/store';

const MAIN_NAV = [
  { href: '/app', label: 'Home', icon: Home },
  { href: '/app/discover', label: 'Discover', icon: Compass },
  { href: '/app/match', label: 'Random Match', icon: Shuffle },
  { href: '/app/calls', label: 'Video Calls', icon: Video },
  { href: '/app/live', label: 'Live', icon: Radio },
  { href: '/app/party', label: 'Party Rooms', icon: Users },
  { href: '/app/messages', label: 'Messages', icon: MessageCircle },
  { href: '/app/feed', label: 'Feed', icon: Sparkles },
  { href: '/app/notifications', label: 'Notifications', icon: Bell },
  { href: '/app/wallet', label: 'Wallet', icon: Wallet },
  { href: '/app/profile', label: 'My Profile', icon: User },
  { href: '/app/settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV = [
  { href: '/app', label: 'Home', icon: Home },
  { href: '/app/discover', label: 'Discover', icon: Compass },
  { href: '/app/match', label: 'Match', icon: Shuffle },
  { href: '/app/live', label: 'Live', icon: Radio },
  { href: '/app/messages', label: 'Chat', icon: MessageCircle },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const wallet = useAppStore((s) => s.wallet);
  const hydrated = useAppStore((s) => s.hydrated);
  const clearSession = useAppStore((s) => s.clearSession);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace('/login');
    }
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs text-muted">Loading VYBEME...</p>
        </div>
      </div>
    );
  }

  const showCreator = user.isCreator || user.role === 'CREATOR' || user.role === 'SUPER_ADMIN';
  const showAgency = user.role === 'AGENCY_OWNER' || user.role === 'AGENCY_MANAGER' || user.role === 'SUPER_ADMIN';
  const showAdmin = ['MODERATOR', 'FINANCE_ADMIN', 'SUPER_ADMIN'].includes(user.role);

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Desktop Sidebar */}
      <aside className="app-sidebar sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/[0.07] p-4 lg:flex">
        <div className="flex items-center justify-between px-1 py-2">
          <VybemeLogo />
        </div>

        <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto pr-1" aria-label="Dashboard navigation">
          {MAIN_NAV.map((item) => {
            const active = pathname === item.href || (item.href !== '/app' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-primary/20 text-ink shadow-[inset_0_0_0_1px_rgba(168,85,247,0.35)]'
                    : 'text-muted hover:bg-white/[0.04] hover:text-ink'
                }`}
              >
                <item.icon className={`h-4 w-4 shrink-0 ${active ? 'text-primary' : ''}`} />
                {item.label}
              </Link>
            );
          })}

          {(showCreator || showAgency || showAdmin) && (
            <div className="mt-4 border-t border-white/[0.07] pt-3">
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/70">
                Portals
              </p>
              {showCreator && (
                <Link
                  href="/creator"
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    pathname.startsWith('/creator') ? 'bg-secondary/20 text-ink' : 'text-muted hover:bg-white/[0.04] hover:text-ink'
                  }`}
                >
                  <Crown className="h-4 w-4 text-warning" /> Creator Studio
                </Link>
              )}
              {showAgency && (
                <Link
                  href="/agency"
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    pathname.startsWith('/agency') ? 'bg-primary/20 text-ink' : 'text-muted hover:bg-white/[0.04] hover:text-ink'
                  }`}
                >
                  <Building2 className="h-4 w-4 text-primary" /> Agency Portal
                </Link>
              )}
              {showAdmin && (
                <Link
                  href="/admin"
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    pathname.startsWith('/admin') ? 'bg-accent/20 text-ink' : 'text-muted hover:bg-white/[0.04] hover:text-ink'
                  }`}
                >
                  <Shield className="h-4 w-4 text-accent" /> Admin Console
                </Link>
              )}
            </div>
          )}
        </nav>

        {/* Bottom Theme Toggle, Wallet & User Card */}
        <div className="mt-3 space-y-2.5 border-t border-white/[0.07] pt-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-medium text-muted">Appearance</span>
            <ThemeToggle compact />
          </div>

          <Link
            href="/app/wallet"
            className="flex items-center justify-between rounded-xl border border-warning/25 bg-warning/[0.07] px-3.5 py-2 text-xs transition hover:bg-warning/[0.12]"
          >
            <span className="flex items-center gap-1.5 font-medium text-warning">
              <Coins className="h-3.5 w-3.5" /> Balance
            </span>
            <span className="font-display font-semibold text-ink">
              {(wallet?.coins ?? 0).toLocaleString()} coins
            </span>
          </Link>

          <div className="flex items-center gap-2.5 px-1">
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              className="h-9 w-9 rounded-full object-cover ring-1 ring-white/15"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">{user.displayName}</p>
              <p className="truncate text-[10px] text-muted">{user.role}</p>
            </div>
            <button
              onClick={() => {
                clearSession();
                router.push('/');
              }}
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-accent"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Topbar */}
        <header className="glass-strong !border-0 sticky top-0 z-30 flex items-center justify-between gap-2 px-3.5 py-2.5 shadow-[0_8px_24px_-12px_rgba(9,8,18,0.5)] lg:hidden">
          <VybemeLogo />
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/app/wallet"
              className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-[11px] font-semibold text-warning"
            >
              <Coins className="h-3.5 w-3.5" /> {(wallet?.coins ?? 0).toLocaleString()}
            </Link>
            <Link href="/app/notifications" className="rounded-full p-1.5 text-muted hover:text-ink" aria-label="Notifications">
              <Bell className="h-5 w-5" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="glass-strong fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-white/10 px-1 py-2 lg:hidden"
        aria-label="Mobile navigation"
      >
        {MOBILE_NAV.map((item) => {
          const active = pathname === item.href || (item.href !== '/app' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-w-[56px] flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-medium transition ${
                active ? 'text-primary' : 'text-muted'
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
