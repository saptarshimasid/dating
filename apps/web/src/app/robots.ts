import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const privatePaths = ['/app/', '/admin/', '/creator/', '/agency/', '/onboarding', '/api/'];
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: privatePaths },
      // Explicitly welcome AI search, answer, and citation crawlers for AEO / GEO
      { userAgent: 'OAI-SearchBot', allow: '/', disallow: privatePaths },
      { userAgent: 'GPTBot', allow: '/', disallow: privatePaths },
      { userAgent: 'ChatGPT-User', allow: '/', disallow: privatePaths },
      { userAgent: 'PerplexityBot', allow: '/', disallow: privatePaths },
      { userAgent: 'ClaudeBot', allow: '/', disallow: privatePaths },
      { userAgent: 'Google-Extended', allow: '/', disallow: privatePaths },
      { userAgent: 'Applebot-Extended', allow: '/', disallow: privatePaths },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
