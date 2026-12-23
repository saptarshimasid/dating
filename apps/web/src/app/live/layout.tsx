import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Live Streams, Acoustic Nights & PK Battles',
  description:
    'Watch live creators streaming right now on VYBEME. Cheer hosts during real-time gift-scored PK battles, chat live, and join interactive 8-seat rooftop Party Rooms.',
  path: '/live',
  keywords: ['live streaming now', 'live PK battles', 'social video broadcasts'],
});

export default function LiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Live', path: '/live' }])} />
      {children}
    </>
  );
}
