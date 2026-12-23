import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Sign In to VYBEME',
  description:
    'Sign in to your verified 18+ VYBEME account to access AI discovery, 1-to-1 video calls, live streams, PK battles, Party Rooms, and creator tools.',
  path: '/login',
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
