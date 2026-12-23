import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Discover Verified Adults Worldwide (18+)',
  description:
    'Browse verified adult members and creators across 142 countries on VYBEME. Filter by shared interests, languages, and live online status with complete location privacy.',
  path: '/discover',
  keywords: ['discover singles online', 'global video dating profiles', 'verified creators online'],
});

export default function DiscoverLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Discover', path: '/discover' }])} />
      {children}
    </>
  );
}
