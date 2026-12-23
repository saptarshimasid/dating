'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Globe2,
  Heart,
  Radio,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  Languages,
  Gift,
  Play,
  CheckCircle2,
  Swords,
  Mic,
  Send,
  Zap,
  ChevronDown,
  HelpCircle,
} from 'lucide-react';
import { PublicNavbar, PublicFooter } from '@/components/public-shell';
import { MagneticButton, VerifiedBadge } from '@/components/brand-ui';
import { GlowCard } from '@/components/theme-and-motion';
import { JsonLd } from '@/components/json-ld';
import { HOMEPAGE_FAQS, buildFaqSchema } from '@/lib/seo';

const FLOATING_PROFILES = [
  {
    name: 'Elena, 27',
    city: 'Milan · Live',
    img: '/images/portrait-elena.jpg',
    vibe: 'Vinyl & Rooftops',
    className: 'left-[2%] top-[16%] -rotate-6 animate-float-slow hidden lg:block w-36 xl:w-44 h-48 xl:h-56',
  },
  {
    name: 'Marcus, 29',
    city: 'London · Online',
    img: '/images/portrait-marcus.jpg',
    vibe: 'Architecture & Jazz',
    className: 'left-[10%] top-[44%] rotate-3 animate-float-delay hidden xl:block w-32 2xl:w-36 h-40 2xl:h-44',
  },
  {
    name: 'Julian, 29',
    city: 'Paris · Acoustic',
    img: '/images/portrait-julian.jpg',
    vibe: 'Live Songwriter',
    className: 'left-[3%] bottom-[8%] -rotate-2 animate-float-delay hidden lg:block w-36 xl:w-40 h-44 xl:h-48',
  },
  {
    name: 'Aria, 26',
    city: 'Mumbai · Online',
    img: '/images/portrait-aria.jpg',
    vibe: 'Fashion & Travel',
    className: 'right-[2%] top-[16%] rotate-6 animate-float-delay hidden lg:block w-36 xl:w-44 h-48 xl:h-56',
  },
  {
    name: 'Rooftop Room',
    city: '24 inside · Party',
    img: '/images/party-rooftop.jpg',
    vibe: 'Open Mic Stage',
    className: 'right-[10%] top-[44%] -rotate-3 animate-float-slow hidden xl:block w-36 2xl:w-40 h-28 2xl:h-32',
  },
  {
    name: 'Sora, 28',
    city: 'Tokyo · Active',
    img: '/images/portrait-sora.jpg',
    vibe: 'Film Photography',
    className: 'right-[3%] bottom-[8%] rotate-2 animate-float-slow hidden lg:block w-36 xl:w-40 h-44 xl:h-48',
  },
  {
    name: 'Acoustic Live',
    city: '1,284 watching',
    img: '/images/live-acoustic.jpg',
    vibe: 'PK Battle On',
    className: 'left-[18%] bottom-[5%] rotate-2 animate-float-slow hidden 2xl:block w-40 h-28',
  },
  {
    name: 'Milan Nights',
    city: 'Trending Moment',
    img: '/images/feed-nightlife.jpg',
    vibe: 'Late-Night Feed',
    className: 'right-[18%] bottom-[5%] -rotate-2 animate-float-delay hidden 2xl:block w-40 h-28',
  },
];

const FEATURE_PILLARS = [
  {
    icon: Video,
    title: '1-to-1 Video Calling',
    desc: 'Ultra-low latency WebRTC & LiveKit calls with floating controls, picture-in-picture, gifts, and instant safety actions.',
  },
  {
    icon: Sparkles,
    title: 'AI Discovery & Matching',
    desc: 'Compatibility scoring across shared interests, languages, and preferences — never revealing exact location.',
  },
  {
    icon: Radio,
    title: 'Live Streaming & PK Battles',
    desc: 'Go live to global audiences, receive animated virtual gifts, and challenge hosts in real-time gift-scored PK battles.',
  },
  {
    icon: Users,
    title: 'Multi-Guest Party Rooms',
    desc: 'Velvet voice & video stages with mic queues, host moderation, group chat, and interactive midnight games.',
  },
  {
    icon: Languages,
    title: 'Live AI Translation',
    desc: 'Meet beyond borders with real-time chat translation and subtitle preferences across 12+ languages.',
  },
  {
    icon: Gift,
    title: 'Creator Economy & Gifts',
    desc: 'Immutable atomic wallet ledger, animated gift bursts, transparent earnings analytics, and agency management.',
  },
];

const STUDIO_MODES = [
  {
    key: 'match',
    label: '1-to-1 Video Match',
    icon: Video,
    badge: 'COMPATIBILITY 94%',
    title: 'Private conversations without the awkward swipe loop.',
    desc: 'Preview shared interests, toggle live AI subtitles, and send sparkling gifts directly inside encrypted video rooms.',
    img: '/images/portrait-elena.jpg',
    cta: 'Try Random Match',
    href: '/app/match',
  },
  {
    key: 'pk',
    label: 'Live PK Battles',
    icon: Swords,
    badge: 'REAL-TIME SCOREBOARD',
    title: 'Two creators. Five thrilling minutes. One live crowd.',
    desc: 'Every virtual rose, heart, or comet gift immediately updates the split live scoreboard across both audiences via WebSockets.',
    img: '/images/live-acoustic.jpg',
    cta: 'Watch Live Battles',
    href: '/live',
  },
  {
    key: 'party',
    label: 'Party Rooms',
    icon: Mic,
    badge: '8-SEAT VOICE STAGE',
    title: 'Pull up a velvet seat with global night owls.',
    desc: 'Join open mic stages, play Would You Rather, drop reactions in group chat, and discover authentic friendships worldwide.',
    img: '/images/party-rooftop.jpg',
    cta: 'Explore Party Rooms',
    href: '/app/party',
  },
  {
    key: 'translate',
    label: 'AI Live Translation',
    icon: Languages,
    badge: '12+ LANGUAGES',
    title: 'Chemistry shouldn’t stop at a language barrier.',
    desc: 'Seamless translation overlays inside chats and video calls let Milan, Tokyo, Mumbai, and Paris speak effortlessly.',
    img: '/images/portrait-sora.jpg',
    cta: 'Start Discovering',
    href: '/register',
  },
] as const;

const TRANSLATE_SAMPLES: Record<string, { lang: string; line: string }> = {
  IT: { lang: 'Italian', line: 'Ciao! Adoro questa terrazza al tramonto ✨' },
  EN: { lang: 'English', line: 'Hey! I love this sunset terrace so much ✨' },
  JP: { lang: 'Japanese', line: 'やあ！この夕暮れのテラスが本当に大好き ✨' },
  HI: { lang: 'Hindi', line: 'नमस्ते! मुझे शाम की यह छत बहुत पसंद है ✨' },
};

export default function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [studioTab, setStudioTab] = useState<(typeof STUDIO_MODES)[number]['key']>('match');
  const [previewLikes, setPreviewLikes] = useState(1284);
  const [pkA, setPkA] = useState(4250);
  const [pkB, setPkB] = useState(3890);
  const [trLang, setTrLang] = useState<'EN' | 'IT' | 'JP' | 'HI'>('EN');
  const [activeSeat, setActiveSeat] = useState(1);

  const activeStudio = STUDIO_MODES.find((m) => m.key === studioTab) || STUDIO_MODES[0];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // Hero background parallax
      gsap.to('.hero-parallax-bg', {
        yPercent: 20,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Floating hero cards depth parallax
      gsap.to('.hero-float-depth', {
        y: -48,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      });

      // Reveal EVERY section smoothly on scroll
      gsap.utils.toArray<HTMLElement>('.gsap-section').forEach((sec) => {
        const heading = sec.querySelectorAll('.gsap-head');
        const items = sec.querySelectorAll('.gsap-item');

        if (heading.length) {
          gsap.from(heading, {
            y: 30,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sec,
              start: 'top 84%',
              once: true,
            },
          });
        }
        if (items.length) {
          gsap.from(items, {
            y: 42,
            opacity: 0,
            scale: 0.96,
            duration: 0.72,
            stagger: 0.09,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sec,
              start: 'top 78%',
              once: true,
            },
          });
        }
      });

      // Animated counters for Global Pulse band
      gsap.utils.toArray<HTMLElement>('.gsap-counter').forEach((el) => {
        const target = Number(el.dataset.target || 0);
        const suffix = el.dataset.suffix || '';
        const counter = { val: 0 };
        gsap.to(counter, {
          val: target,
          duration: 1.5,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${Math.round(counter.val).toLocaleString()}${suffix}`;
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const pkTotal = Math.max(1, pkA + pkB);
  const pkPctA = Math.round((pkA / pkTotal) * 100);

  return (
    <div ref={rootRef} className="relative min-h-screen bg-bg">
      <PublicNavbar />

      {/* ================================================================= */}
      {/* 1. FULL-SCREEN CINEMATIC HERO                                     */}
      {/* ================================================================= */}
      <section className="hero-section on-photo relative flex min-h-[100svh] items-center justify-center overflow-hidden pt-20 pb-14">
        <div className="hero-parallax-bg absolute inset-0 scale-105">
          <img
            src="/images/hero-bg.jpg"
            alt="Atmospheric midnight rooftop lounge"
            className="h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090812]/80 via-[#090812]/50 to-[#090812]" />
          <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_30%,rgba(168,85,247,0.32),rgba(236,72,153,0.14)_45%,transparent_75%)]" />
        </div>

        {/* Soft ambient floating light orbs */}
        <div className="pointer-events-none absolute left-1/4 top-1/3 h-72 w-72 rounded-full bg-primary/25 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-secondary/20 blur-[120px]" />

        {/* Interactive Floating Profile & Scene Gallery (Desktop) */}
        {FLOATING_PROFILES.map((p) => (
          <Link
            href="/discover"
            key={p.name}
            className={`hero-float-depth group absolute z-20 overflow-hidden rounded-2xl border border-white/20 bg-[#141321]/65 p-1.5 shadow-[0_24px_50px_-16px_rgba(9,8,18,0.85)] backdrop-blur-xl transition-all duration-300 hover:z-30 hover:scale-105 hover:border-primary/60 ${p.className}`}
          >
            <div className="relative h-full w-full overflow-hidden rounded-xl">
              <img src={p.img} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 shrink-0 animate-pulse-soft rounded-full bg-success" />
                  <p className="truncate text-[11px] font-semibold text-white">{p.name}</p>
                </div>
                <p className="mt-0.5 truncate text-[10px] text-white/75">{p.city}</p>
                <p className="mt-0.5 hidden truncate text-[10px] font-medium text-accent opacity-0 transition group-hover:block group-hover:opacity-100">
                  {p.vibe} →
                </p>
              </div>
            </div>
          </Link>
        ))}

        {/* Hero Copy */}
        <div className="relative z-10 mx-auto max-w-4xl px-5 text-center sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.08] px-4 py-1.5 text-[11px] font-medium text-white backdrop-blur-md sm:text-xs"
          >
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-success" />
            <span>14,820+ verified adults active worldwide right now</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.1 }}
            className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-[4.65rem]"
          >
            Your Next Connection{' '}
            <span className="font-serif italic font-normal text-gradient">
              Starts Here.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.2 }}
            className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/75 sm:mt-6 sm:text-lg"
          >
            Discover meaningful connections, meet incredible people and experience conversations beyond boundaries.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.3 }}
            className="mt-9 flex w-full flex-col items-stretch justify-center gap-3.5 sm:mt-10 sm:w-auto sm:flex-row sm:items-center sm:gap-4"
          >
            <Link href="/register" className="sm:w-auto">
              <MagneticButton className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-8 py-4 text-sm font-semibold sm:w-auto">
                Start Discovering
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </Link>
            <Link
              href="/live"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-8 py-4 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <Play className="h-4 w-4 text-secondary" />
              Explore Live
            </Link>
          </motion.div>

          {/* Compact avatar strip */}
          <div className="mt-10 flex flex-col items-center justify-center gap-2.5 sm:mt-12 sm:flex-row">
            <div className="flex -space-x-3">
              {[
                '/images/portrait-elena.jpg',
                '/images/portrait-marcus.jpg',
                '/images/portrait-aria.jpg',
                '/images/portrait-julian.jpg',
                '/images/portrait-sora.jpg',
              ].map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={`Featured member ${i + 1}`}
                  className="h-10 w-10 rounded-full border-2 border-[#090812] object-cover transition hover:z-10 hover:scale-110"
                />
              ))}
            </div>
            <span className="text-xs text-white/70 sm:pl-3">
              Meet creators & members in 142 countries
            </span>
          </div>

          {/* Mobile/Tablet Hero Photo Gallery Strip */}
          <div className="mt-8 grid grid-cols-3 gap-2.5 sm:grid-cols-6 lg:hidden">
            {[
              { img: '/images/portrait-elena.jpg', label: 'Elena' },
              { img: '/images/portrait-aria.jpg', label: 'Aria' },
              { img: '/images/portrait-julian.jpg', label: 'Julian' },
              { img: '/images/portrait-sora.jpg', label: 'Sora' },
              { img: '/images/party-rooftop.jpg', label: 'Party' },
              { img: '/images/live-acoustic.jpg', label: 'Live' },
            ].map((item) => (
              <Link
                key={item.label}
                href="/discover"
                className="group relative h-24 overflow-hidden rounded-2xl border border-white/15 bg-black/30 shadow-lg sm:h-28"
              >
                <img
                  src={item.img}
                  alt={item.label}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold text-white">
                  {item.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. LIVE DISCOVERY SHOWCASE                                        */}
      {/* ================================================================= */}
      <section className="gsap-section mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="gsap-head flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              Happening Right Now
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
              Step into the <span className="font-serif italic font-normal text-gradient">moment</span>
            </h2>
          </div>
          <Link
            href="/live"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-primary"
          >
            View all live streams
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:gap-6 md:grid-cols-3">
          {[
            {
              title: 'Midnight Acoustic Requests',
              host: 'Julian Moreau · Paris',
              viewers: '1,284 watching',
              badge: 'PK BATTLE LIVE',
              img: '/images/live-acoustic.jpg',
            },
            {
              title: 'Velvet Rooftop Open Mic',
              host: 'Aria Kapoor · Mumbai',
              viewers: '8 seats · Party Room',
              badge: 'PARTY ROOM',
              img: '/images/party-rooftop.jpg',
            },
            {
              title: 'Milan Twilight & Vinyl',
              host: 'Elena Vance · Milan',
              viewers: '892 watching',
              badge: 'LIVE STREAM',
              img: '/images/portrait-elena.jpg',
            },
          ].map((card) => (
            <Link
              key={card.title}
              href="/live"
              className="gsap-item on-photo group relative h-72 overflow-hidden rounded-3xl border border-white/15 bg-surface shadow-xl sm:h-80"
            >
              <img
                src={card.img}
                alt={card.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <span className="keep-white absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-secondary/90 px-3 py-1 text-[10px] font-bold tracking-wider text-white backdrop-blur-md">
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-white" />
                {card.badge}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="text-xs text-white/80">{card.viewers}</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-white">{card.title}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-white/75">
                  {card.host} <VerifiedBadge />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. NEW INTERACTIVE SECTION: EXPERIENCE STUDIO + GLOBAL PULSE      */}
      {/* ================================================================= */}
      <section className="gsap-section band-alt relative overflow-hidden border-y border-white/5 py-20 sm:py-24">
        <div className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-primary/15 blur-[130px]" />
        <div className="pointer-events-none absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-secondary/15 blur-[130px]" />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="gsap-head mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-accent">
              <Zap className="h-3.5 w-3.5" /> Interactive Experience Studio
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-5xl">
              Try the vibe <span className="font-serif italic font-normal text-gradient">right now.</span>
            </h2>
            <p className="mt-3 text-sm text-muted sm:text-base">
              Tap through real VYBEME experiences — boost a live PK battle, switch AI translation languages, or hop onto a Party Room mic seat.
            </p>
          </div>

          {/* Interactive Tab Switcher */}
          <div className="gsap-head mt-9 flex flex-wrap justify-center gap-2.5">
            {STUDIO_MODES.map((m) => {
              const active = studioTab === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setStudioTab(m.key)}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition sm:px-5 sm:text-sm ${
                    active ? 'keep-white text-white' : 'glass text-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="studio-tab-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-full bg-vybe-gradient shadow-lg"
                    />
                  )}
                  <m.icon className="h-4 w-4" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Glass Stage */}
          <div className="gsap-item glass-strong mt-8 overflow-hidden rounded-[2rem] p-5 sm:p-8 lg:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStudio.key}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="grid items-center gap-8 lg:grid-cols-2"
              >
                {/* Left Copy & Interactive Controls */}
                <div className="space-y-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-primary">
                    {activeStudio.badge}
                  </span>
                  <h3 className="font-display text-2xl font-bold leading-snug text-ink sm:text-3xl">
                    {activeStudio.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">{activeStudio.desc}</p>

                  {/* Contextual Mini Interactive Playground */}
                  {studioTab === 'match' && (
                    <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                      <div>
                        <p className="text-xs font-semibold text-ink">Tap to send a live heart</p>
                        <p className="text-[11px] text-muted">{previewLikes.toLocaleString()} sparks sent tonight</p>
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={() => setPreviewLikes((n) => n + 1)}
                        className="keep-white inline-flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-white"
                      >
                        <Heart className="h-3.5 w-3.5 fill-white" /> Spark +1
                      </motion.button>
                    </div>
                  )}

                  {studioTab === 'pk' && (
                    <div className="glass space-y-3 rounded-2xl p-4">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-primary">Julian: {pkA.toLocaleString()}</span>
                        <span className="text-secondary">Elena: {pkB.toLocaleString()}</span>
                      </div>
                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-black/20">
                        <div className="bg-primary transition-all duration-300" style={{ width: `${pkPctA}%` }} />
                        <div className="bg-secondary transition-all duration-300" style={{ width: `${100 - pkPctA}%` }} />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => setPkA((v) => v + 250)}
                          className="keep-white rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-semibold text-white hover:brightness-110"
                        >
                          Boost Julian +250
                        </button>
                        <button
                          onClick={() => setPkB((v) => v + 250)}
                          className="keep-white rounded-full bg-secondary px-3.5 py-1.5 text-[11px] font-semibold text-white hover:brightness-110"
                        >
                          Boost Elena +250
                        </button>
                      </div>
                    </div>
                  )}

                  {studioTab === 'party' && (
                    <div className="glass space-y-3 rounded-2xl p-4">
                      <p className="text-xs font-semibold text-ink">Tap a seat to take the microphone:</p>
                      <div className="grid grid-cols-4 gap-2">
                        {[1, 2, 3, 4].map((seat) => (
                          <button
                            key={seat}
                            onClick={() => setActiveSeat(seat)}
                            className={`flex flex-col items-center rounded-xl border py-2.5 text-[11px] font-medium transition ${
                              activeSeat === seat
                                ? 'border-success bg-success/15 text-success'
                                : 'border-white/10 bg-white/5 text-muted hover:text-ink'
                            }`}
                          >
                            <Mic className="mb-1 h-4 w-4" />
                            Seat {seat}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {studioTab === 'translate' && (
                    <div className="glass space-y-3 rounded-2xl p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(['EN', 'IT', 'JP', 'HI'] as const).map((code) => (
                          <button
                            key={code}
                            onClick={() => setTrLang(code)}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                              trLang === code ? 'keep-white bg-primary text-white' : 'bg-white/5 text-muted hover:text-ink'
                            }`}
                          >
                            {TRANSLATE_SAMPLES[code].lang}
                          </button>
                        ))}
                      </div>
                      <p className="flex items-center gap-2 text-sm font-medium text-ink">
                        <Send className="h-3.5 w-3.5 shrink-0 text-accent" />
                        {TRANSLATE_SAMPLES[trLang].line}
                      </p>
                    </div>
                  )}

                  <Link
                    href={activeStudio.href}
                    className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                  >
                    {activeStudio.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Right Media Preview */}
                <div className="on-photo relative h-72 overflow-hidden rounded-3xl border border-white/15 sm:h-96">
                  <img
                    src={activeStudio.img}
                    alt={activeStudio.label}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="glass keep-white absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl px-4 py-3 text-xs text-white">
                    <span className="flex items-center gap-2 font-semibold">
                      <span className="h-2 w-2 animate-pulse-soft rounded-full bg-success" />
                      {activeStudio.label} Preview
                    </span>
                    <span className="text-white/75">Interactive</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Animated Global Pulse Counters */}
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { value: 14820, suffix: '+', label: 'Active Adults Online' },
              { value: 142, suffix: '', label: 'Countries Connected' },
              { value: 98, suffix: '%', label: 'Verified Host SLA' },
              { value: 12, suffix: '+', label: 'Live Translation Languages' },
            ].map((stat) => (
              <GlowCard key={stat.label} className="gsap-item rounded-3xl p-5 text-center sm:p-6">
                <p
                  className="gsap-counter font-display text-2xl font-bold text-gradient sm:text-4xl"
                  data-target={stat.value}
                  data-suffix={stat.suffix}
                >
                  0{stat.suffix}
                </p>
                <p className="mt-1.5 text-xs font-medium text-muted sm:text-sm">{stat.label}</p>
              </GlowCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. SIX CORE PLATFORM PILLARS                                      */}
      {/* ================================================================= */}
      <section className="gsap-section relative py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="gsap-head mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-secondary">
              Beyond Ordinary Dating
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-5xl">
              One platform for every kind of chemistry.
            </h2>
            <p className="mt-4 text-sm text-muted sm:text-base">
              From private 1-to-1 video calls to electric rooftop Party Rooms, VYBEME fuses social discovery, real-time media, and creator monetization.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:mt-16 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {FEATURE_PILLARS.map((f) => (
              <GlowCard key={f.title} className="gsap-item group rounded-3xl p-6 sm:p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary transition duration-300 group-hover:scale-105 group-hover:bg-primary group-hover:text-white">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-ink">{f.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{f.desc}</p>
              </GlowCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. TRUST, SAFETY & CREATOR SPOTLIGHT                              */}
      {/* ================================================================= */}
      <section className="gsap-section mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="gsap-item on-photo relative overflow-hidden rounded-[2rem] border border-white/15 shadow-2xl">
            <img
              src="/images/feed-nightlife.jpg"
              alt="Evening terrace aesthetic"
              className="h-[340px] w-full object-cover sm:h-[460px]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
            <div className="glass keep-white absolute bottom-4 left-4 right-4 rounded-2xl p-4 sm:bottom-5 sm:left-5 sm:right-5 sm:p-5">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 shrink-0 text-success" />
                <div>
                  <p className="text-sm font-semibold text-white">Safety-First Architecture</p>
                  <p className="text-xs text-white/75">
                    18+ eligibility gate · Instant in-call report & block · Separated moderation governance
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="gsap-item">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
              Designed for Trust & Creators
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
              Authentic people. Real-time privacy. Transparent earnings.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Every member verifies age eligibility before entering VYBEME. Exact GPS coordinates are never exposed, financial wallets run on immutable server-side ledgers, and creators keep clear visibility into every gift and payout.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-ink/90">
              {[
                'Strict 18+ verification & moderation review queue',
                'Atomic idempotent virtual gift & call billing ledger',
                'Dedicated Creator Dashboard & Agency Management Portal',
                'Zero deceptive AI impersonation — AI strictly assists',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/become-creator" className="btn-primary rounded-full px-6 py-3 text-center text-sm font-semibold">
                Become a Creator
              </Link>
              <Link
                href="/safety"
                className="glass rounded-full px-6 py-3 text-center text-sm font-medium text-ink transition hover:border-primary/40"
              >
                Visit Safety Center
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 6. AEO / GEO FREQUENTLY ASKED QUESTIONS                           */}
      {/* ================================================================= */}
      <section
        aria-labelledby="faq-heading"
        className="gsap-section mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20"
      >
        <JsonLd data={buildFaqSchema(HOMEPAGE_FAQS)} />
        <div className="gsap-head text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <HelpCircle className="h-3.5 w-3.5" /> Quick Answers
          </p>
          <h2
            id="faq-heading"
            className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl"
          >
            Frequently asked <span className="font-serif italic font-normal text-gradient">questions</span>
          </h2>
          <p className="mt-3 text-sm text-muted">
            Direct, verified answers about VYBEME&apos;s 18+ eligibility, privacy model, live video tech, creator earnings, and AI tools.
          </p>
        </div>

        <div className="mt-10 space-y-3.5">
          {HOMEPAGE_FAQS.map((faq) => (
            <details
              key={faq.question}
              className="gsap-item surface-card group rounded-2xl px-6 py-4 transition hover:border-primary/40"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-semibold text-ink sm:text-base">
                <span>{faq.question}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-primary transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="mt-3 border-t border-white/10 pt-3 text-sm leading-relaxed text-muted">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 7. FINAL CTA BANNER                                               */}
      {/* ================================================================= */}
      <section className="gsap-section mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-24">
        <div className="gsap-item on-photo relative overflow-hidden rounded-[2rem] border border-primary/35 bg-gradient-to-br from-[#1B1230] via-[#141321] to-[#231024] px-6 py-14 text-center shadow-2xl sm:rounded-[2.5rem] sm:px-16 sm:py-16">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-primary/30 blur-[110px]" />
          <Globe2 className="mx-auto h-10 w-10 text-accent" />
          <h2 className="relative mt-5 font-display text-3xl font-bold text-white sm:text-5xl">
            Meet beyond the moment.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sm text-white/75 sm:text-base">
            Create your free 18+ account in under two minutes, or jump straight in with our interactive demo roles on the login screen.
          </p>
          <div className="relative mt-8 flex flex-col justify-center gap-3.5 sm:flex-row sm:gap-4">
            <Link href="/register" className="btn-primary inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 text-sm font-semibold">
              <Heart className="h-4 w-4" />
              Create Free Account
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-white/20 bg-white/10 px-8 py-4 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              Sign In / Explore Demo
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
