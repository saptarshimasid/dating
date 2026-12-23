import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Contact & Support — Trust, Billing, Creator & Agency Help',
  description:
    'Reach the VYBEME team for safety inquiries, creator verification, agency partnerships, or wallet billing support. Submit a ticket straight to our support queue.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])} />
      {children}
    </>
  );
}
