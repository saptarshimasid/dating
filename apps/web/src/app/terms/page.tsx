import { EditorialPage } from '@/components/editorial-page';

export default function TermsPage() {
  return (
    <EditorialPage
      eyebrow="Terms and Conditions"
      title="Clear terms for"
      accentWord="every member."
      subtitle="By accessing VYBEME, you confirm you are at least 18 years old and agree to abide by our community, safety, and virtual economy policies."
      sections={[
        {
          heading: 'Eligibility & Conduct',
          body: 'Access is strictly limited to adults aged 18+. Violation of safety guidelines may result in suspension without refund of promotional credits.',
        },
        {
          heading: 'Virtual Currency & Creator Payouts',
          body: 'All coin balances, gift transactions, call debits, and withdrawals are verified and recorded server-side on an immutable ledger. Client-side balance tampering is prohibited.',
        },
      ]}
    />
  );
}
