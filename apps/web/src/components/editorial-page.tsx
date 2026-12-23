'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { PublicNavbar, PublicFooter } from './public-shell';
import { GlowCard } from './theme-and-motion';

export function EditorialPage({
  eyebrow,
  title,
  accentWord,
  subtitle,
  sections,
  ctaLabel = 'Start Discovering',
  ctaHref = '/register',
}: {
  eyebrow: string;
  title: string;
  accentWord?: string;
  subtitle: string;
  sections: { heading: string; body: string; bullets?: string[] }[];
  ctaLabel?: string;
  ctaHref?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from('.ed-hero', {
        y: 26,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
      });
      gsap.from('.ed-card', {
        y: 34,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.ed-list',
          start: 'top 84%',
          once: true,
        },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="min-h-screen bg-bg">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-28 sm:px-8 sm:pb-24 sm:pt-32">
        <p className="ed-hero text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          {eyebrow}
        </p>
        <h1 className="ed-hero mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
          {title}{' '}
          {accentWord && (
            <span className="font-serif italic font-normal text-gradient">{accentWord}</span>
          )}
        </h1>
        <p className="ed-hero mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          {subtitle}
        </p>

        <div className="ed-list mt-12 space-y-5 sm:mt-14 sm:space-y-6">
          {sections.map((sec) => (
            <GlowCard key={sec.heading} className="ed-card rounded-3xl p-6 sm:p-8">
              <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
                {sec.heading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{sec.body}</p>
              {sec.bullets && (
                <ul className="mt-4 grid gap-2 text-sm text-ink/90 sm:grid-cols-2">
                  {sec.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </GlowCard>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
          <Link
            href={ctaHref}
            className="btn-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
          >
            {ctaLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/contact"
            className="glass rounded-full px-7 py-3.5 text-center text-sm font-medium text-ink transition hover:border-primary/40"
          >
            Contact Support
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
