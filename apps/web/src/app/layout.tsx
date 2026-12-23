import type { Metadata, Viewport } from 'next';
import { Sora, Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { JsonLd } from '@/components/json-ld';
import {
  CORE_KEYWORDS,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  buildOrganizationSchema,
  buildWebAppSchema,
  buildWebSiteSchema,
} from '@/lib/seo';

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  style: ['normal', 'italic'],
  weight: ['400', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE} | AI Dating & Live Social Video (18+)`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'VYBEME is a premium AI-powered dating, 1-to-1 video calling, live streaming, PK battle, and Party Room platform for verified adults aged 18+ across 142 countries.',
  applicationName: SITE_NAME,
  keywords: CORE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: 'Social Networking & Dating',
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.svg',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      'Discover meaningful connections, meet incredible people, and experience live video conversations beyond boundaries.',
    url: SITE_URL,
    siteName: SITE_NAME,
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Premium AI Dating & Live Social Video Platform`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      'Premium 18+ AI dating, 1-to-1 video calling, live streaming, PK battles & group Party Rooms.',
    images: [DEFAULT_OG_IMAGE],
  },
  other: {
    'rating': 'adult',
    'ai-content-declaration': 'human-first-ai-assisted',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#090812' },
    { media: '(prefers-color-scheme: light)', color: '#F9F6FF' },
  ],
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('vybeme_theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${sora.variable} ${inter.variable} ${playfair.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <JsonLd data={buildOrganizationSchema()} />
        <JsonLd data={buildWebSiteSchema()} />
        <JsonLd data={buildWebAppSchema()} />
      </head>
      <body className="bg-grain min-h-screen bg-bg font-sans text-ink antialiased selection:bg-primary/40 selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
