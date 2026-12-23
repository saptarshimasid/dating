import { EditorialPage } from '@/components/editorial-page';

export default function BecomeCreatorPage() {
  return (
    <EditorialPage
      eyebrow="Creator & Host Program"
      title="Turn your presence into"
      accentWord="income."
      subtitle="Host live streams, challenge fellow creators in PK battles, and take private 1-to-1 video calls with transparent diamond-to-INR earnings tracked on an immutable ledger."
      sections={[
        {
          heading: '6 Creator Progression Tiers',
          body: 'Advance from Rising Spark to Celestial Star as you host engaging sessions and earn gifts, unlocking higher call rates and spotlight discovery placement.',
          bullets: ['70% creator/agency reward pool', 'Daily, weekly & monthly analytics', 'UPI & Bank withdrawal requests', 'Optional talent agency representation'],
        },
        {
          heading: 'Agency Partnerships',
          body: 'Verified agencies manage rosters, approve hosts, monitor performance, and track automated commissions with strict multi-tenant data isolation.',
        },
      ]}
      ctaLabel="Explore Creator Dashboard"
      ctaHref="/login"
    />
  );
}
