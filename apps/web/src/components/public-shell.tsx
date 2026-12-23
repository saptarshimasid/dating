'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { VybemeLogo } from './brand-ui';
import { ThemeToggle } from './theme-and-motion';
import { useAppStore } from '@/lib/store';

const NAV_LINKS = [
  { href: '/discover', label: 'Discover' },
  { href: '/live', label: 'Live' },
  { href: '/features', label: 'Features' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/become-creator', label: 'Creators' },
  { href: '/safety', label: 'Safety' },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const user = useAppStore((s) => s.user);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isHeroTop = pathname === '/' && !scrolled;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-0 transition-all duration-300 ${
        scrolled
          ? 'glass-strong !border-0 py-2.5 shadow-[0_12px_40px_-16px_rgba(9,8,18,0.65)] sm:py-3'
          : isHeroTop
            ? 'on-photo bg-gradient-to-b from-[#090812]/60 to-transparent py-4 sm:py-5'
            : 'glass !border-0 py-3'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <VybemeLogo className={isHeroTop ? '[&_span.text-ink]:text-white' : ''} />

        <nav className="hidden items-center gap-6 lg:flex xl:gap-7" aria-label="Primary navigation">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`relative text-sm font-medium transition ${
                pathname === l.href
                  ? isHeroTop
                    ? 'text-white'
                    : 'text-ink'
                  : isHeroTop
                    ? 'text-white/75 hover:text-white'
                    : 'text-muted hover:text-ink'
              }`}
            >
              {l.label}
              {pathname === l.href && (
                <motion.span
                  layoutId="nav-active-dot"
                  className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-vybe-gradient"
                />
              )}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          {user ? (
            <Link
              href="/app"
              className="btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-medium"
            >
              Open Dashboard
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  isHeroTop
                    ? 'text-white/90 hover:bg-white/10 hover:text-white'
                    : 'text-ink/85 hover:bg-white/5 hover:text-ink'
                }`}
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="btn-primary rounded-full px-5 py-2.5 text-sm font-medium"
              >
                Join 18+
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle compact />
          <button
            className={`rounded-xl p-2 ${isHeroTop ? 'text-white' : 'text-ink'}`}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="glass-strong mx-4 mt-3 rounded-3xl p-5 lg:hidden"
          >
            <div className="flex flex-col gap-2">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    pathname === l.href
                      ? 'bg-primary/15 text-primary'
                      : 'text-ink/90 hover:bg-white/5'
                  }`}
                >
                  {l.label}
                </Link>
              ))}
              <div className="mt-2 flex gap-2 border-t border-white/10 pt-4">
                {user ? (
                  <Link
                    href="/app"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary flex-1 rounded-full py-2.5 text-center text-sm font-medium"
                  >
                    Open Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-full border border-white/15 py-2.5 text-center text-sm text-ink"
                    >
                      Log in
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary flex-1 rounded-full py-2.5 text-center text-sm font-medium"
                    >
                      Join Free
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="site-footer border-t border-white/10">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid grid-cols-2 gap-8 sm:gap-10 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <VybemeLogo showTagline />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              Cinematic dating, 1-to-1 video calling, live streaming & social discovery built for adults aged 18+ around the world.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1.5 text-xs text-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              Strict 18+ Verified Community
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-ink">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><Link href="/discover" className="hover:text-primary">Discover</Link></li>
              <li><Link href="/live" className="hover:text-primary">Live Streams</Link></li>
              <li><Link href="/features" className="hover:text-primary">Features</Link></li>
              <li><Link href="/how-it-works" className="hover:text-primary">How It Works</Link></li>
              <li><Link href="/become-creator" className="hover:text-primary">Become a Creator</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-ink">Company & Support</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><Link href="/about" className="hover:text-primary">About Us</Link></li>
              <li><Link href="/help" className="hover:text-primary">Help Center</Link></li>
              <li><Link href="/contact" className="hover:text-primary">Contact</Link></li>
              <li><Link href="/agency" className="hover:text-primary">Agency Portal</Link></li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-1">
            <h4 className="font-display text-sm font-semibold text-ink">Trust & Legal</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><Link href="/safety" className="hover:text-primary">Safety Center</Link></li>
              <li><Link href="/guidelines" className="hover:text-primary">Community Guidelines</Link></li>
              <li><Link href="/privacy" className="hover:text-primary">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-primary">Terms and Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-8 text-center text-xs text-muted sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} VYBEME. All rights reserved.</p>
          <p>Designed for meaningful, safe & consensual adult connections (18+).</p>
        </div>
      </div>
    </footer>
  );
}
