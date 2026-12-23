import type { MetadataRoute } from 'next';

const BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    '',
    '/about',
    '/how-it-works',
    '/discover',
    '/live',
    '/features',
    '/become-creator',
    '/safety',
    '/guidelines',
    '/help',
    '/contact',
    '/privacy',
    '/terms',
    '/login',
    '/register',
  ];
  return routes.map((r) => ({
    url: `${BASE}${r}`,
    lastModified: new Date(),
    changeFrequency: r === '' || r === '/live' ? 'daily' : 'weekly',
    priority: r === '' ? 1 : 0.8,
  }));
}
