import { AppShell } from '@/components/app-shell';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Member Dashboard',
  description: 'Private authenticated VYBEME member dashboard.',
  path: '/app',
  noIndex: true,
});

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
