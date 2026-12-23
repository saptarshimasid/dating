import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { HOMEPAGE_FAQS, buildBreadcrumbSchema, buildFaqSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Help Center & FAQ — Wallets, Video Calls, Safety & Accounts',
  description:
    'Find clear answers about VYBEME coins, diamonds, creator withdrawals, LiveKit video preview mode, privacy, device revocation, and permanent account deletion.',
  path: '/help',
  keywords: ['VYBEME FAQ', 'VYBEME help center', 'creator withdrawal guide'],
});

export default function HelpPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Help Center', path: '/help' }])} />
      <JsonLd data={buildFaqSchema(HOMEPAGE_FAQS)} />
      <EditorialPage
        eyebrow="Help Center & FAQ"
        title="Clear answers for"
        accentWord="every question."
        subtitle="Straightforward documentation covering wallets, virtual gifts, live video technology, creator payouts, privacy, and account management."
        sections={HOMEPAGE_FAQS.map((f) => ({
          heading: f.question,
          body: f.answer,
        }))}
        ctaLabel="Submit a Support Ticket"
        ctaHref="/contact"
      />
    </>
  );
}
