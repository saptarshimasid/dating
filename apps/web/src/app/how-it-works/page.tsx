import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildHowToSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'How VYBEME Works — From 18+ Onboarding to Live Video Calls',
  description:
    'Follow 3 simple steps to verify your 18+ VYBEME account, match with compatible adults using AI scoring, and connect through video calls, PK battles, and Party Rooms.',
  path: '/how-it-works',
  keywords: ['how VYBEME works', 'random video match guide', '1-to-1 video dating steps'],
});

export default function HowItWorksPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'How It Works', path: '/how-it-works' }])} />
      <JsonLd data={buildHowToSchema()} />
      <EditorialPage
        eyebrow="How It Works"
        title="From first spark to"
        accentWord="live moment."
        subtitle="Join VYBEME in under two minutes. Our guided flow takes you from verified 18+ onboarding straight into high-compatibility video conversations."
        sections={[
          {
            heading: '1. Verify 18+ Eligibility & Personalize (10-Step Onboarding)',
            body: 'Create your account with email or mobile, confirm your date of birth is 18 or older, choose your portrait, bio, interests, and spoken languages, and set coarse city-level location consent. Raw GPS coordinates are never collected or displayed.',
          },
          {
            heading: '2. Discover Profiles or Launch AI Random Match',
            body: 'Filter verified online members by language, country, or shared passions, or tap Random Match. Our server-side compatibility engine scores shared interests, languages, and live availability while automatically excluding blocked users.',
          },
          {
            heading: '3. Connect via 1-to-1 Video, Live PK Battles & Party Rooms',
            body: 'Start encrypted video calls with picture-in-picture controls, live translation, and animated virtual gifts; cheer creators during 5-minute gift-scored PK battles; or take one of 8 microphone seats inside multi-guest Party Rooms.',
          },
        ]}
      />
    </>
  );
}
