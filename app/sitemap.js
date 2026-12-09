import { CINEMAS, cinemaPath } from '@/lib/cinemas';
import { getCatalog } from '@/lib/catalog';
import { filmPath } from '@/lib/films';
import { SITE_URL } from '@/lib/structuredData';

export const revalidate = 3600;

export default async function sitemap() {
  const now = new Date();
  const entries = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'hourly', priority: 1 },
    { url: `${SITE_URL}/kinimatografoi`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    ...CINEMAS.map((c) => ({ url: `${SITE_URL}${cinemaPath(c)}`, lastModified: now, changeFrequency: 'daily', priority: 0.7 })),
  ];
  try {
    const { films } = await getCatalog();
    for (const f of films) entries.push({ url: `${SITE_URL}${filmPath(f.title)}`, lastModified: now, changeFrequency: 'daily', priority: 0.6 });
  } catch {
    // Χωρίς πρόγραμμα: μόνο οι σταθερές σελίδες.
  }
  return entries;
}
