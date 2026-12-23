import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Agency Portal',
  description: 'Private multi-tenant VYBEME agency management portal.',
  path: '/agency',
  noIndex: true,
});

export default function AgencyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
