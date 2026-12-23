import { EditorialPage } from '@/components/editorial-page';

export default function HowItWorksPage() {
  return (
    <EditorialPage
      eyebrow="How It Works"
      title="From first spark to"
      accentWord="live moment."
      subtitle="Join VYBEME in under two minutes and move effortlessly from discovery to real-time video conversations."
      sections={[
        {
          heading: '1. Verify & Personalize (10-Step Onboarding)',
          body: 'Confirm your 18+ eligibility, add your profile story, choose interests and languages, and opt into coarse location preferences. Exact GPS coordinates are never shared.',
        },
        {
          heading: '2. Discover or Random Match',
          body: 'Browse verified members worldwide or launch our compatibility matching engine weighted by shared interests, spoken languages, and live availability.',
        },
        {
          heading: '3. Connect via Video, Live Streams & Party Rooms',
          body: 'Move into private 1-to-1 video calls with picture-in-picture controls, cheer on hosts in live PK battles, or take a mic seat inside multi-guest Party Rooms.',
        },
      ]}
    />
  );
}
