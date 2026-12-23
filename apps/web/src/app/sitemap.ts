import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: { path: string; priority: number; freq: 'daily' | 'weekly' | 'monthly' }[] = [
    { path: '', priority: 1.0, freq: 'daily' },
    { path: '/discover', priority: 0.9, freq: 'daily' },
    { path: '/live', priority: 0.9, freq: 'daily' },
    { path: '/features', priority: 0.85, freq: 'weekly' },
    { path: '/how-it-works', priority: 0.85, freq: 'weekly' },
    { path: '/become-creator', priority: 0.85, freq: 'weekly' },
    { path: '/safety', priority: 0.8, freq: 'weekly' },
    { path: '/about', priority: 0.75, freq: 'monthly' },
    { path: '/help', priority: 0.8, freq: 'weekly' },
    { path: '/guidelines', priority: 0.7, freq: 'monthly' },
    { path: '/contact', priority: 0.7, freq: 'monthly' },
    { path: '/privacy', priority: 0.5, freq: 'monthly' },
    { path: '/terms', priority: 0.5, freq: 'monthly' },
    { path: '/login', priority: 0.4, freq: 'monthly' },
    { path: '/register', priority: 0.6, freq: 'monthly' },
  ];

  return routes.map((r) => ({
    url: `${SITE_URL}${r.path}`,
    lastModified: now,
    changeFrequency: r.freq,
    priority: r.priority,
  }));
}
