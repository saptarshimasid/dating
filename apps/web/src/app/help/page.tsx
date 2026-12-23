import { EditorialPage } from '@/components/editorial-page';

export default function HelpPage() {
  return (
    <EditorialPage
      eyebrow="Help Center"
      title="Frequently asked"
      accentWord="questions."
      subtitle="Quick answers on accounts, coins, video calling, creator payouts, and safety reporting."
      sections={[
        {
          heading: 'How do coins, diamonds, and withdrawals work?',
          body: 'Members recharge Coins via server-verified payment adapters (Razorpay/Cashfree/IAP in production, clearly labeled Dev Sandbox locally). When you send gifts or make paid video calls, eligible hosts earn Diamonds convertible into withdrawable INR balances tracked by an immutable ledger.',
        },
        {
          heading: 'Why does video calling say "WebRTC Dev Preview"?',
          body: 'When LiveKit API credentials are not configured in .env, VYBEME honestly switches to local camera/microphone preview mode while keeping full server-side call states, billing ticks, chat, gifts, and reporting active.',
        },
        {
          heading: 'How do I delete my account or manage devices?',
          body: 'Open Settings inside the user dashboard to revoke active device sessions, manage privacy preferences, or permanently delete your account.',
        },
      ]}
      ctaLabel="Open Support Form"
      ctaHref="/contact"
    />
  );
}
