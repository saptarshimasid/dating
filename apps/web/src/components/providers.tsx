'use client';

import { useEffect, useState, createContext, useContext } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import Lenis from 'lenis';
import { io, type Socket } from 'socket.io-client';
import { X, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { WS_BASE, apiFetch } from '@/lib/api';
import { ScrollEffects, ThemeProvider, VybemePreloader } from '@/components/theme-and-motion';
import type { WalletSummary } from '@vybeme/types';

const SocketContext = createContext<Socket | null>(null);
export const useSocket = () => useContext(SocketContext);

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15_000 },
        },
      }),
  );
  const [socket, setSocket] = useState<Socket | null>(null);

  const hydrate = useAppStore((s) => s.hydrate);
  const accessToken = useAppStore((s) => s.accessToken);
  const updateWallet = useAppStore((s) => s.updateWallet);
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);
  const giftBurst = useAppStore((s) => s.giftBurst);
  const pushToast = useAppStore((s) => s.pushToast);
  const triggerGiftBurst = useAppStore((s) => s.triggerGiftBurst);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Smooth scrolling via Lenis (respects prefers-reduced-motion)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  // Refresh authoritative wallet balance & attach Socket.IO
  useEffect(() => {
    if (!accessToken) {
      setSocket((prev) => {
        prev?.disconnect();
        return null;
      });
      return;
    }

    apiFetch<{ wallet: WalletSummary }>('/wallet/me')
      .then((res) => updateWallet(res.wallet))
      .catch(() => {});

    // Only open Socket.IO when a dedicated WebSocket backend URL is configured
    if (!WS_BASE) {
      return;
    }

    const s = io(WS_BASE, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    s.on('notification:new', (n: { title: string; body: string }) => {
      pushToast({ title: n.title, description: n.body, tone: 'default' });
    });

    s.on('gift:received', (evt: { senderName: string; gift: { icon: string; name: string } }) => {
      triggerGiftBurst({
        icon: evt.gift.icon,
        name: evt.gift.name,
        senderName: evt.senderName,
      });
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [accessToken, updateWallet, pushToast, triggerGiftBurst]);

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>
          <SocketContext.Provider value={socket}>
            <VybemePreloader />
            <ScrollEffects />
            {children}

            {/* Global Virtual Gift Burst Overlay */}
            <AnimatePresence>
              {giftBurst && (
                <motion.div
                  key={giftBurst.id}
                  initial={{ opacity: 0, scale: 0.6, y: 40 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.25, y: -60 }}
                  className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center p-4"
                >
                  <div className="glass-strong flex flex-col items-center gap-3 rounded-3xl border border-primary/40 px-10 py-7 shadow-[0_0_80px_-10px_rgba(236,72,153,0.75)]">
                    <motion.div
                      animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.25, 1] }}
                      transition={{ duration: 0.9, repeat: 1 }}
                      className="text-7xl"
                    >
                      {giftBurst.icon}
                    </motion.div>
                    <p className="font-display text-xl font-semibold text-ink">{giftBurst.name}</p>
                    <p className="text-xs uppercase tracking-widest text-accent">
                      Sent by {giftBurst.senderName}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Global Toast Stack */}
            <div className="fixed bottom-4 right-4 z-[100] flex max-w-[calc(100vw-2rem)] flex-col gap-2.5 sm:bottom-5 sm:right-5 sm:max-w-sm">
              <AnimatePresence>
                {toasts.map((t) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, x: 40, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 40, scale: 0.95 }}
                    className="glass-strong flex items-start gap-3 rounded-2xl p-4 shadow-2xl"
                  >
                    {t.tone === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    ) : t.tone === 'error' ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    ) : (
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{t.title}</p>
                      {t.description && (
                        <p className="mt-0.5 text-xs text-muted">{t.description}</p>
                      )}
                    </div>
                    <button
                      onClick={() => dismissToast(t.id)}
                      aria-label="Dismiss notification"
                      className="text-muted transition hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </SocketContext.Provider>
        </QueryClientProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
