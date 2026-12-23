import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Onboarding',
  description: 'Complete your 10-step verified 18+ VYBEME onboarding.',
  path: '/onboarding',
  noIndex: true,
});

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
