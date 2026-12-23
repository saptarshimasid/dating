import type { Metadata } from 'next';

export const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || 'https://vybeme.vercel.app';

export const SITE_NAME = 'VYBEME';
export const SITE_TAGLINE = 'Meet Beyond the Moment';
export const DEFAULT_OG_IMAGE = '/images/hero-bg.jpg';

export const CORE_KEYWORDS = [
  'VYBEME',
  'AI dating platform',
  'live video dating app',
  '1-to-1 video calling',
  'random video match',
  'live streaming platform',
  'PK battle streaming',
  'group voice party rooms',
  'live AI translation chat',
  'creator monetization platform',
  'virtual gifting economy',
  'agency host management',
  'verified 18+ dating app',
  'safe social video platform',
];

export const HOMEPAGE_FAQS = [
  {
    question: 'What is VYBEME?',
    answer:
      'VYBEME is a premium AI-powered social discovery, dating, and live video platform strictly for adults aged 18 and older. It combines compatibility-based matching, private 1-to-1 video calls, live streaming with PK battles, 8-seat group Party Rooms, real-time messaging, social Moments, virtual gifting, creator monetization, and agency management in one secure ecosystem.',
  },
  {
    question: 'Is VYBEME restricted to adults aged 18+?',
    answer:
      'Yes. VYBEME enforces mandatory server-side date-of-birth eligibility validation during registration. Underage accounts are rejected before creation, and every call, live stream, Party Room, post, and chat thread includes one-tap Report and Block controls backed by a Trust & Safety moderation queue.',
  },
  {
    question: 'How does VYBEME protect user privacy and location?',
    answer:
      'VYBEME never reveals precise GPS coordinates to other members. Profiles display coarse city or region labels only (such as Milan, IT or Mumbai, IN). Authentication uses salted scrypt password hashing, short-lived JWT access tokens, and single-use rotated refresh tokens, with full self-service device revocation and account deletion.',
  },
  {
    question: 'How do virtual gifts, coins, diamonds, and creator earnings work?',
    answer:
      'Members recharge Coins through server-verified payment adapters (Razorpay and Cashfree adapters for India, plus Apple IAP and Google Play Billing interfaces). When members send virtual gifts or place paid 1-to-1 calls, eligible creators receive Diamonds convertible into withdrawable INR balances tracked on an immutable, idempotent ledger with a 70% creator/agency reward pool.',
  },
  {
    question: 'Does VYBEME support live AI translation and matching?',
    answer:
      'Yes. VYBEME offers AI-assisted compatibility scoring based on shared interests, spoken languages, and live availability, alongside optional conversation icebreakers, real-time chat translation across 12+ languages, and proactive moderation signals. VYBEME never uses AI to impersonate real people.',
  },
  {
    question: 'Can talent agencies manage creators on VYBEME?',
    answer:
      'Yes. VYBEME includes a dedicated Agency Management Portal with strict multi-tenant data isolation. Verified agencies can review and approve host applications, monitor creator performance and diamonds earned, and track automated commission payouts without accessing any other agency’s roster.',
  },
] as const;

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}): Metadata {
  const canonicalUrl = path === '/' ? SITE_URL : `${SITE_URL}${path}`;
  return {
    title,
    description,
    keywords: [...CORE_KEYWORDS, ...keywords],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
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
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    alternateName: 'VYBEME Social Video Platform',
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    slogan: `${SITE_TAGLINE}.`,
    description:
      'Premium AI-powered dating, 1-to-1 video calling, live streaming, PK battles, Party Rooms, and creator monetization platform for verified adults aged 18+ across 142 countries.',
    foundingDate: '2026',
    areaServed: 'Worldwide',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer & Safety Support',
      url: `${SITE_URL}/contact`,
      availableLanguage: ['English', 'Hindi', 'Spanish', 'French', 'Italian', 'Japanese'],
    },
  };
}

export function buildWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description:
      'Discover meaningful connections, meet incredible people, and experience live video conversations beyond boundaries.',
    inLanguage: 'en-US',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/discover?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildWebAppSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: SITE_NAME,
    url: SITE_URL,
    applicationCategory: 'SocialNetworkingApplication',
    operatingSystem: 'All (Web, iOS Browser, Android Browser)',
    isAccessibleForFree: true,
    contentRating: 'Adults Only 18+',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: 'Free 18+ account registration with optional virtual coin recharge bundles.',
    },
    featureList: [
      'AI-powered compatibility matching and discovery',
      'Private 1-to-1 WebRTC and LiveKit video calling',
      'Live streaming with real-time PK battles',
      'Multi-guest 8-seat voice and video Party Rooms',
      'Real-time messaging with read receipts and AI translation',
      'Social Moments feed with hashtags and comments',
      'Immutable virtual gift and coin wallet ledger',
      'Creator earnings studio and agency management portal',
      'Role-separated Trust, Safety, Moderation, and Finance administration',
    ],
  };
}

export function buildFaqSchema(faqs: readonly { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}

export function buildBreadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path === '/' ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

export function buildHowToSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Join and Start Connecting on VYBEME',
    description:
      'Step-by-step guide to creating a verified 18+ VYBEME account and connecting through AI matching, video calls, live streams, and Party Rooms.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Verify 18+ Eligibility and Complete Onboarding',
        text: 'Register with email or mobile, confirm your date of birth is 18 or older, select your interests and languages, and opt into coarse city-level privacy preferences.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Discover Profiles or Launch Random Match',
        text: 'Browse verified online members filtered by language, country, or interests, or start the AI compatibility matching engine that automatically excludes blocked accounts.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Connect via 1-to-1 Video, Live PK Battles, or Party Rooms',
        text: 'Transition into private video calls with picture-in-picture controls and live translation, join creator PK battles, or claim a microphone seat inside multi-guest Party Rooms.',
      },
    ],
  };
}
