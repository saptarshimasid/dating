import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Become a Creator & Host — Earn with Live Video & Gifts',
  description:
    'Join the VYBEME Creator Program with a 70% creator/agency reward pool, 6 progression tiers from Rising Spark to Celestial Star, live PK battles, analytics, and UPI/Bank withdrawals.',
  path: '/become-creator',
  keywords: ['become a live stream host', 'creator monetization app', 'earn from video calls India'],
});

export default function BecomeCreatorPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Become a Creator', path: '/become-creator' }])} />
      <EditorialPage
        eyebrow="Creator & Host Program"
        title="Turn your presence into"
        accentWord="income."
        subtitle="Host live broadcasts, challenge creators in PK battles, and accept private 1-to-1 video calls with transparent Diamond-to-INR earnings tracked on an immutable ledger."
        sections={[
          {
            heading: '6 Creator Tiers & 70% Reward Pool',
            body: 'Progress from Rising Spark (Level 1) to Celestial Star (Level 6) as you earn Diamonds from animated gifts and billed video minutes. Every debit and credit is recorded server-side with idempotency protection.',
            bullets: ['70% creator & agency reward pool', 'Daily, weekly & monthly earnings charts', 'UPI & Bank Transfer withdrawal requests', 'Optional verified agency representation'],
          },
          {
            heading: 'Isolated Agency Management Portal',
            body: 'Talent agencies recruit and approve hosts, track roster Diamonds and earnings, and calculate automated commissions inside a strictly isolated multi-tenant dashboard.',
          },
        ]}
        ctaLabel="Open Creator Studio"
        ctaHref="/login"
      />
    </>
  );
}
