import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Terms and Conditions — 18+ Eligibility & Virtual Economy',
  description:
    'Review the terms governing VYBEME adult accounts (18+), acceptable use, moderation enforcement, virtual coins and diamonds, creator payouts, and server-side ledger integrity.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Terms & Conditions', path: '/terms' }])} />
      <EditorialPage
        eyebrow="Terms and Conditions"
        title="Clear terms for"
        accentWord="every member."
        subtitle="By registering on VYBEME, you confirm you are at least 18 years old and agree to abide by our community, safety, and virtual economy rules."
        sections={[
          {
            heading: '18+ Eligibility & Conduct',
            body: 'Access is strictly restricted to adults aged 18 or older. Violations of safety guidelines may result in immediate restriction or permanent suspension without refund of promotional credits.',
          },
          {
            heading: 'Virtual Currency & Ledger Integrity',
            body: 'All coin recharges, virtual gift debits, per-minute call charges, creator Diamond credits, and withdrawal holds are executed server-side on an immutable, idempotent ledger. Client-side balance tampering is strictly prohibited.',
          },
        ]}
      />
    </>
  );
}
