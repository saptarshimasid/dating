import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Safety & Trust Center — 18+ Protection & Privacy Standards',
  description:
    'Discover how VYBEME keeps adult dating and live video safe: server-verified 18+ age gate, coarse location privacy, instant in-call report & block, and separated moderation governance.',
  path: '/safety',
  keywords: ['online dating safety', '18+ age verification', 'video chat safety controls'],
});

export default function SafetyPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Safety Center', path: '/safety' }])} />
      <EditorialPage
        eyebrow="Trust & Safety Center"
        title="Your safety is"
        accentWord="non-negotiable."
        subtitle="VYBEME engineers safety directly into the backend API, matching rules, video calling interface, and role-based administration console."
        sections={[
          {
            heading: 'Strict 18+ Eligibility Gate',
            body: 'Date-of-birth eligibility is enforced server-side before an account can be registered. Underage attempts are rejected immediately, and any suspected violation triggers urgent moderator escalation.',
          },
          {
            heading: 'One-Tap In-Call Report & Block',
            body: 'Every 1-to-1 video call, live stream, Party Room, post, and chat thread includes instant Report and Block actions. Blocking immediately removes the user from future matching, discovery, calls, and messaging.',
          },
          {
            heading: 'Privacy & Separated RBAC Governance',
            body: 'Precise GPS coordinates are never shared. Moderation (`MODERATOR`) and financial operations (`FINANCE_ADMIN`) permissions are strictly isolated and backed by immutable audit logs.',
          },
        ]}
      />
    </>
  );
}
