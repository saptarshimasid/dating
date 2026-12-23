import { EditorialPage } from '@/components/editorial-page';

export default function PrivacyPage() {
  return (
    <EditorialPage
      eyebrow="Privacy Policy"
      title="Privacy by"
      accentWord="design."
      subtitle="We collect only what powers authentic connections and never sell your personal location or private messages."
      sections={[
        {
          heading: 'Coarse Location & Consent',
          body: 'Profiles display coarse city/region labels only (e.g., "Milan, IT"). Precise coordinates are never shared with other members and distance discovery requires explicit consent.',
        },
        {
          heading: 'Session Security & Account Deletion',
          body: 'Authentication uses short-lived JWT access tokens and rotated hashed refresh tokens. You can revoke any device or delete your account at any time from Settings.',
        },
      ]}
    />
  );
}
