import { EditorialPage } from '@/components/editorial-page';

export default function GuidelinesPage() {
  return (
    <EditorialPage
      eyebrow="Community Guidelines"
      title="Respect keeps the"
      accentWord="vibe alive."
      subtitle="These principles apply across every profile, video call, live stream, Party Room, message, and Feed moment."
      sections={[
        {
          heading: 'Zero Tolerance',
          body: 'Harassment, hate speech, non-consensual sexual content, financial scams, impersonation, and underage activity result in immediate account restriction or permanent suspension.',
        },
        {
          heading: 'Be Authentic & Consensual',
          body: 'Represent yourself honestly, honor personal boundaries during calls, and never pressure anyone for off-platform payments or personal banking credentials.',
        },
      ]}
    />
  );
}
