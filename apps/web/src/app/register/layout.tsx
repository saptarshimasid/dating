import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Create Your Free 18+ Account',
  description:
    'Join VYBEME in under two minutes. Strict 18+ verified registration unlocks AI matching, private video calling, live streaming, Party Rooms, and starter welcome coins.',
  path: '/register',
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
