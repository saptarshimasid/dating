import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Features — Video Calling, Live PK Battles, Party Rooms & AI',
  description:
    'Explore every VYBEME feature: 1-to-1 WebRTC/LiveKit video calls, AI matching & live translation, PK battles, 8-seat Party Rooms, Moments feed, atomic gift ledger, and admin governance.',
  path: '/features',
  keywords: ['VYBEME features', 'LiveKit video calling', 'PK battle app', 'group audio party rooms'],
});

export default function FeaturesPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Features', path: '/features' }])} />
      <EditorialPage
        eyebrow="Platform Features"
        title="Everything built for"
        accentWord="connection."
        subtitle="A complete social entertainment ecosystem combining adult dating discovery, low-latency real-time media, virtual gifting, creator monetization, and enterprise trust controls."
        sections={[
          {
            heading: 'Real-Time 1-to-1 Video & SFU Audio',
            body: 'Built on WebRTC and LiveKit room-token architecture with picture-in-picture video, camera/mic/speaker controls, authoritative server-side per-minute billing, post-call ratings, and immediate report/block tools.',
          },
          {
            heading: 'Live Streaming, PK Battles & 8-Seat Party Rooms',
            body: 'Broadcast live to global viewers with audience counts, real-time comments, and animated gift bursts. Challenge fellow creators in live PK battles or host multi-guest Party Rooms with mic requests and interactive games.',
          },
          {
            heading: 'AI Compatibility, Translation & Moderation',
            body: 'Match faster with transparent compatibility scores, translate messages across 12+ languages, spark conversations with optional AI icebreakers, and keep communities safe with automated text-risk checks.',
            bullets: ['Immutable idempotent gift ledger', 'PostgreSQL durable persistence', 'Razorpay & Cashfree payment adapters', 'Separated Moderation & Finance RBAC'],
          },
        ]}
      />
    </>
  );
}
