import { EditorialPage } from '@/components/editorial-page';

export default function SafetyPage() {
  return (
    <EditorialPage
      eyebrow="Trust & Safety Center"
      title="Your safety is"
      accentWord="non-negotiable."
      subtitle="VYBEME is designed from the database up to protect adult members, creators, and moderators."
      sections={[
        {
          heading: 'Mandatory 18+ Protection',
          body: 'Strict server-side date-of-birth validation blocks underage registration. Accounts suspected of violating age eligibility are immediately escalated to Trust & Safety.',
        },
        {
          heading: 'Live Call & Stream Controls',
          body: 'Every 1-to-1 call, live stream, Party Room, and chat thread includes instant one-tap Report and Block actions backed by a dedicated moderator review queue and audit logs.',
        },
        {
          heading: 'Privacy & Role Separation',
          body: 'Raw GPS coordinates are never exposed to other users. Moderation and financial administration permissions are strictly separated so no single operator can override both.',
        },
      ]}
    />
  );
}
