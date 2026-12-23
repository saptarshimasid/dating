import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Creator Studio',
  description: 'Private VYBEME creator earnings and live broadcast console.',
  path: '/creator',
  noIndex: true,
});

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
