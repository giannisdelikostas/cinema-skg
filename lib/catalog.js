import { CINEMAS } from './cinemas.js';
import { filmKey, filmSlug } from './films.js';
import { getSchedule } from './schedule.js';

// Το πρόγραμμα οργανωμένο ανά ταινία (για τις σελίδες /tainia/… και το sitemap).
// Μια ταινία = όλες οι εγγραφές της σε όλους τους κινηματογράφους (ίδιο filmKey).

const order = new Map(CINEMAS.map((c, i) => [c.id, i]));

// Ο "καλύτερος" τίτλος για την ταινία: ο πληρέστερος (με τον πρωτότυπο σε παρένθεση), χωρίς "μεταγλ.".
function bestTitle(movies) {
  const titles = movies.map((m) => m.title.replace(/\s+μεταγλ\.?\s*$/i, ''));
  return titles.sort((a, b) => Number(b.includes('(')) - Number(a.includes('(')) || b.length - a.length)[0];
}

export function buildCatalog(movies, todayIso) {
  const byKey = new Map();
  for (const m of movies) {
    const days = Object.keys(m.showtimes).filter((d) => d >= todayIso);
    if (!days.length) continue;
    const key = filmKey(m.title);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(m);
  }
  const films = [];
  const seenSlugs = new Set();
  for (const [key, list] of byKey) {
    const title = bestTitle(list);
    let slugValue = filmSlug(title);
    // Σπάνια σύγκρουση slug (δύο διαφορετικές ταινίες με ίδιο ελληνικό τίτλο): προσθέτουμε αριθμό.
    for (let i = 2; seenSlugs.has(slugValue); i++) slugValue = `${filmSlug(title)}-${i}`;
    seenSlugs.add(slugValue);
    const withTmdb = list.find((m) => m.tmdbId) || list[0];
    const days = [...new Set(list.flatMap((m) => Object.keys(m.showtimes)))].filter((d) => d >= todayIso).sort();
    films.push({
      key,
      slug: slugValue,
      title,
      originalTitle: list.find((m) => m.originalTitle)?.originalTitle ?? null,
      tmdbId: withTmdb.tmdbId ?? null,
      poster: withTmdb.poster || withTmdb.image || null,
      free: list.every((m) => m.free),
      days,
      movies: list.sort((a, b) => (order.get(a.cinemaId) ?? 99) - (order.get(b.cinemaId) ?? 99)),
    });
  }
  // Πρώτα όσες παίζονται σε περισσότερους κινηματογράφους.
  return films.sort((a, b) => b.movies.length - a.movies.length || a.title.localeCompare(b.title, 'el'));
}

export async function getCatalog() {
  const schedule = await getSchedule();
  return { ...schedule, films: buildCatalog(schedule.movies, schedule.todayIso) };
}

export async function findFilm(slugValue) {
  try {
    const catalog = await getCatalog();
    return { catalog, film:
        catalog.films.find((f) => f.slug === slugValue) ||
        // Το παράθυρο ταινίας φτιάχνει το link από τον τίτλο του δικού του κινηματογράφου.
        catalog.films.find((f) => f.movies.some((m) => filmSlug(m.title) === slugValue)) ||
        null };
  } catch {
    return { catalog: null, film: null };
  }
}
