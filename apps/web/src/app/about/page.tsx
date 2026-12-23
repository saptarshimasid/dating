import { EditorialPage } from '@/components/editorial-page';

export default function AboutPage() {
  return (
    <EditorialPage
      eyebrow="About VYBEME"
      title="Built for authentic"
      accentWord="chemistry."
      subtitle="VYBEME reimagines live social video and adult dating as a refined, atmospheric, safety-first experience where meaningful conversations come before endless swiping."
      sections={[
        {
          heading: 'Our Philosophy',
          body: 'We believe technology should shrink distance without sacrificing warmth, trust, or privacy. Every screen in VYBEME balances cinematic entertainment with real human presence.',
        },
        {
          heading: 'Global Yet Intimate',
          body: 'Whether you are joining a late-night acoustic live stream from Paris, hosting a rooftop Party Room in Mumbai, or matching 1-to-1 with someone who shares your love of cinema, VYBEME connects adults across 142 countries seamlessly.',
          bullets: ['Strict 18+ age enforcement', 'Coarse location privacy only', 'AI-assisted live translation', 'Transparent creator & agency payouts'],
        },
      ]}
    />
  );
}
