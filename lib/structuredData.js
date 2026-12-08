import { CINEMAS } from './cinemas.js';
import { athensDateTime } from './dates.js';
import { sharePath } from './films.js';

// Η διεύθυνση του site για απόλυτα links (η Vercel δίνει το domain της παραγωγής).
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'https://cinema-skg.vercel.app';

const theater = (cinemaId) => {
  const c = CINEMAS.find((x) => x.id === cinemaId);
  return {
    '@type': 'MovieTheater',
    name: c?.name ?? cinemaId,
    ...(c?.address ? { address: { '@type': 'PostalAddress', streetAddress: c.address, addressLocality: 'Θεσσαλονίκη', addressCountry: 'GR' } } : {}),
    ...(c?.phone ? { telephone: `+30${c.phone}` } : {}),
  };
};

// schema.org ScreeningEvent για κάθε προβολή των επόμενων ημερών, ώστε η Google να ξέρει
// τι παίζεται, πού και πότε. Μπαίνει στη σελίδα ως <script type="application/ld+json">.
export function screeningsJsonLd(movies, days) {
  const wanted = new Set(days);
  const events = [];
  for (const m of movies) {
    for (const [day, slots] of Object.entries(m.showtimes)) {
      if (!wanted.has(day)) continue;
      for (const s of slots) {
        events.push({
          '@type': 'ScreeningEvent',
          name: m.title,
          startDate: athensDateTime(day, s.time),
          url: `${SITE_URL}${sharePath(m, day)}`,
          location: theater(m.cinemaId),
          workPresented: { '@type': 'Movie', name: m.title, ...(m.poster ? { image: m.poster } : {}) },
          ...(m.free ? { isAccessibleForFree: true } : {}),
          ...(m.ticketsUrl ? { offers: { '@type': 'Offer', url: m.ticketsUrl } } : {}),
        });
      }
    }
  }
  return { '@context': 'https://schema.org', '@graph': events };
}

// JSON μέσα σε <script>: χωρίς "<" ώστε κανένας τίτλος να μην μπορεί να κλείσει το script.
export const jsonLdString = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
