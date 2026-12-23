import { EditorialPage } from '@/components/editorial-page';
import { JsonLd } from '@/components/json-ld';
import { buildBreadcrumbSchema, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Privacy Policy — Coarse Location & Encrypted Sessions',
  description:
    'Read how VYBEME protects member data with coarse city labels only, salted scrypt password hashing, rotated refresh tokens, device revocation, and permanent account deletion.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Privacy Policy', path: '/privacy' }])} />
      <EditorialPage
        eyebrow="Privacy Policy"
        title="Privacy by"
        accentWord="design."
        subtitle="We collect only what powers safe, meaningful adult connections and never sell your private messages or expose precise geolocation."
        sections={[
          {
            heading: 'Coarse Location Privacy & Consent',
            body: 'Member profiles display coarse city or region labels only (e.g., "Milan, IT"). Precise GPS coordinates are never exposed to other users, and approximate distance matching requires explicit opt-in consent.',
          },
          {
            heading: 'Encrypted Sessions & Right to Delete',
            body: 'Passwords use salted scrypt hashing, sessions rotate single-use hashed refresh tokens, and every member can revoke active devices or permanently anonymize and delete their account in Settings.',
          },
        ]}
      />
    </>
  );
}
