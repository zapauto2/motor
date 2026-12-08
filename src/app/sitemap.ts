import type { MetadataRoute } from 'next';
import { getEngines } from '@/lib/catalog';
import { site } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const engines = await getEngines();
  return [
    { url: `${site.url}/`, changeFrequency: 'daily', priority: 1 },
    ...engines.map((e) => ({ url: `${site.url}/engine/${e.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ];
}
