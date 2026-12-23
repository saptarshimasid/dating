import { EditorialPage } from '@/components/editorial-page';

export default function FeaturesPage() {
  return (
    <EditorialPage
      eyebrow="Platform Features"
      title="Everything built for"
      accentWord="connection."
      subtitle="A full-stack ecosystem uniting dating discovery, real-time WebRTC video, live streaming, social feeds, virtual gifting, and enterprise moderation."
      sections={[
        {
          heading: 'Real-Time Video & Audio',
          body: 'Powered by LiveKit / WebRTC SFU architecture with server-generated room tokens, authoritative per-minute billing, reconnection handling, and immediate in-call safety tools.',
        },
        {
          heading: 'Social & Entertainment',
          body: 'Go beyond DMs with PK battles, 8-seat Party Rooms, Moments photo/video feed, hashtags, animated virtual gift bursts, and instant WebSocket messaging.',
        },
        {
          heading: 'AI That Respects Humans',
          body: 'Optional conversation icebreakers, live chat translation across languages, compatibility scoring, and proactive text/image moderation — never deceptive AI bots.',
        },
      ]}
    />
  );
}
