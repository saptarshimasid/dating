import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'About VYBEME — AI Dating & Live Social Video Platform',
  description:
    'Learn how VYBEME combines authentic adult dating, 1-to-1 video calling, live streaming, human-first AI translation, and strict 18+ safety across 142 countries.',
  path: '/about',
  keywords: ['about VYBEME', 'safe adult dating platform', 'human-first AI dating'],
});

export default function AboutPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'About Us', path: '/about' }])} />
      <EditorialPage
        eyebrow="About VYBEME"
        title="Built for authentic"
        accentWord="chemistry."
        subtitle="VYBEME is a premium AI-powered dating and live social video platform for verified adults aged 18+. We replace endless static swiping with genuine real-time presence across 142 countries."
        sections={[
          {
            heading: 'What Is VYBEME?',
            body: 'VYBEME unites discovery, random 1-to-1 video matching, private WebRTC/LiveKit calling, live streaming with gift-scored PK battles, 8-seat voice and video Party Rooms, real-time messaging, social Moments, and transparent creator monetization in a single secure web ecosystem.',
          },
          {
            heading: 'Human-First AI Philosophy',
            body: 'AI on VYBEME exists strictly to elevate real people: compatibility ranking across shared interests and languages, optional conversation icebreakers, live chat translation in 12+ languages, and proactive moderation signals. VYBEME never deploys deceptive AI personas to impersonate members.',
          },
          {
            heading: 'Global Yet Private',
            body: 'Members connect across Milan, London, Paris, Mumbai, Tokyo, and New York without exposing precise GPS coordinates. Every account clears server-side 18+ age verification before joining.',
            bullets: ['Strict 18+ server-enforced age gate', 'Coarse city/region labels only', 'Immutable financial & gift ledger', 'Role-separated Moderation & Finance governance'],
          },
        ]}
      />
    </>
  );
}
