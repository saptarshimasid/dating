'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';

type Theme = 'dark' | 'light';

interface ThemeCtx {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeCtx>({
  theme: 'dark',
  toggleTheme: () => {},
  setTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark');

  useEffect(() => {
    const current =
      (document.documentElement.getAttribute('data-theme') as Theme | null) ||
      (localStorage.getItem('vybeme_theme') as Theme | null) ||
      'dark';
    setThemeState(current);
    document.documentElement.setAttribute('data-theme', current);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    document.documentElement.setAttribute('data-theme', t);
    try {
      localStorage.setItem('vybeme_theme', t);
    } catch {
      // ignore storage quota
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Animated Sun / Moon glassmorphic theme toggler pill
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={!isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className={`glass relative inline-flex shrink-0 items-center rounded-full p-1 transition duration-300 hover:border-primary/50 ${
        compact ? 'h-8 w-[60px]' : 'h-9 w-[68px]'
      }`}
    >
      {/* Background icons */}
      <span className="pointer-events-none flex w-full items-center justify-between px-1.5 text-[10px]">
        <Moon
          className={`h-3.5 w-3.5 transition-opacity duration-300 ${
            isDark ? 'text-primary opacity-100' : 'text-muted opacity-40'
          }`}
        />
        <Sun
          className={`h-3.5 w-3.5 transition-opacity duration-300 ${
            isDark ? 'text-muted opacity-40' : 'text-amber-500 opacity-100'
          }`}
        />
      </span>

      {/* Sliding animated thumb */}
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
        className={`absolute flex items-center justify-center rounded-full shadow-lg ${
          compact ? 'h-6 w-6' : 'h-7 w-7'
        } ${
          isDark
            ? 'left-1 bg-gradient-to-br from-[#2B1F4D] to-[#A855F7] text-white'
            : 'left-[calc(100%-2rem)] bg-gradient-to-br from-amber-300 to-rose-400 text-[#1c1028]'
        }`}
        style={
          !isDark && compact ? { left: 'calc(100% - 1.75rem)' } : undefined
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.2 }}
          >
            {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}

/**
 * Branded cinematic preloader with progress ring + curtain wipe exit.
 */
export function VybemePreloader() {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setVisible(false);
      return;
    }

    let current = 12;
    const step = setInterval(() => {
      current = Math.min(100, current + Math.floor(14 + Math.random() * 18));
      setProgress(current);
      if (current >= 100) {
        clearInterval(step);
        setTimeout(() => setVisible(false), 260);
      }
    }, 105);

    const safety = setTimeout(() => setVisible(false), 1800);
    return () => {
      clearInterval(step);
      clearTimeout(safety);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="vybeme-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#090812]"
          aria-label="Loading VYBEME"
        >
          {/* Ambient glow orbs */}
          <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-primary/25 blur-[120px]" />
          <div className="pointer-events-none absolute translate-x-24 translate-y-16 h-60 w-60 rounded-full bg-secondary/20 blur-[110px]" />

          <div className="relative flex flex-col items-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-vybe-gradient shadow-[0_0_70px_-10px_rgba(168,85,247,0.85)]"
            >
              <motion.svg
                viewBox="0 0 64 64"
                className="h-12 w-12 text-white"
                fill="none"
              >
                <motion.path
                  d="M14 19L32 48L50 19"
                  stroke="#FFFFFF"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.75, ease: 'easeInOut' }}
                />
                <motion.circle
                  cx="32"
                  cy="21"
                  r="4.5"
                  fill="#FFFFFF"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.35, type: 'spring', stiffness: 400 }}
                />
              </motion.svg>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-7 font-display text-2xl font-bold tracking-[0.28em] text-white"
            >
              VYBE<span className="text-gradient">ME</span>
            </motion.p>
            <p className="mt-1.5 text-[11px] uppercase tracking-[0.24em] text-[#A5A1B5]">
              Meet Beyond the Moment
            </p>

            {/* Progress bar */}
            <div className="mt-7 h-1 w-48 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full bg-vybe-gradient"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.14 }}
              />
            </div>
            <span className="mt-2 font-mono text-[11px] text-[#A5A1B5]">
              {progress}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Auto-hiding scrollbar controller + top reading/scroll progress bar.
 * Scrollbar stays hidden by default and reveals smoothly ONLY while scrolling.
 */
export function ScrollEffects() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const showScrollbar = () => {
      document.documentElement.classList.add('is-scrolling');
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        document.documentElement.classList.remove('is-scrolling');
      }, 900);
    };

    // Listen in capture phase so inner scrollable panes also reveal their scrollbar
    window.addEventListener('scroll', showScrollbar, { passive: true, capture: true });
    window.addEventListener('wheel', showScrollbar, { passive: true });
    window.addEventListener('touchmove', showScrollbar, { passive: true });

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      window.removeEventListener('scroll', showScrollbar, true);
      window.removeEventListener('wheel', showScrollbar);
      window.removeEventListener('touchmove', showScrollbar);
      document.documentElement.classList.remove('is-scrolling');
    };
  }, []);

  return (
    <motion.div
      style={{ scaleX }}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[3px] origin-left bg-vybe-gradient"
    />
  );
}

/**
 * Cursor-tracking glass spotlight card for richer interactivity.
 */
export function GlowCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        if (!ref.current) return;
        const r = ref.current.getBoundingClientRect();
        ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
        ref.current.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
      className={`glow-card surface-card surface-card-interactive ${className}`}
    >
      {children}
    </div>
  );
}
