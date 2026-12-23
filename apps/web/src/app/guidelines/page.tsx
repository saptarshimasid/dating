import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Community Guidelines — Standards for Respectful Connection',
  description:
    'Review VYBEME community standards covering consent, authenticity, anti-harassment, scam prevention, and zero-tolerance enforcement across calls, live streams, and Party Rooms.',
  path: '/guidelines',
});

export default function GuidelinesPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Community Guidelines', path: '/guidelines' }])} />
      <EditorialPage
        eyebrow="Community Guidelines"
        title="Respect keeps the"
        accentWord="vibe alive."
        subtitle="These community standards apply to every profile, video call, live broadcast, Party Room, direct message, and Moments post on VYBEME."
        sections={[
          {
            heading: 'Zero-Tolerance Conduct',
            body: 'Harassment, hate speech, non-consensual sexual content, financial scams, catfishing/impersonation, spam, and any underage activity lead to immediate restriction or permanent account suspension.',
          },
          {
            heading: 'Authenticity & Consensual Interaction',
            body: 'Represent yourself honestly, respect personal boundaries during video calls, and never request off-platform wire transfers, OTPs, or banking credentials.',
          },
        ]}
      />
    </>
  );
}
