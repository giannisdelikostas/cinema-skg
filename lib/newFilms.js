import { cinemaWeek } from './dates.js';
import { filmKey } from './films.js';
import { after } from 'next/server';
import { command, readKey, storeConfigured } from './hotStore.js';
import { tmdb, tmdbConfigured } from './tmdb.js';

// "Νέες ταινίες αυτή την εβδομάδα": ποιες ταινίες μπήκαν στις αίθουσες την τρέχουσα
// κινηματογραφική εβδομάδα (Πέμπτη–Τετάρτη). Δύο πηγές, η πρώτη που δίνει απάντηση κερδίζει:
//  1) η ημερομηνία κυκλοφορίας στην Ελλάδα από το TMDB (release_dates, GR, κινηματογραφική)
//  2) πότε είδαμε την ταινία πρώτη φορά στο πρόγραμμα (κρατιέται στο Upstash Redis).
//     Την πρώτη φορά που τρέχει, όλες οι τρέχουσες ταινίες σημειώνονται ως "παλιές", για να μη
//     βγουν όλες "νέες". Από εκεί και πέρα κάθε καινούργια ταινία παίρνει την πρώτη μέρα προβολής της.
// Ποτέ δεν "σπάει" τη σελίδα: αν κάτι αποτύχει, απλώς δεν δείχνει νέες ταινίες.

const KEY = 'cinema-skg:first-seen';
const SEEDED = '0000-00-00';
// Αφαιρούμε από τη μνήμη ταινίες που έχουν φύγει από το πρόγραμμα πάνω από 120 μέρες.
const KEEP_DAYS = 120;

async function greekReleaseDate(tmdbId) {
  const data = await tmdb(`/movie/${tmdbId}/release_dates`);
  const gr = (data.results || []).find((r) => r.iso_3166_1 === 'GR');
  const dates = (gr?.release_dates || [])
    .filter((r) => r.type === 2 || r.type === 3) // περιορισμένη / κανονική κυκλοφορία στις αίθουσες
    .map((r) => r.release_date?.slice(0, 10))
    .filter(Boolean)
    .sort();
  return dates[0] ?? null;
}

async function firstSeenDates(films, todayIso) {
  if (!storeConfigured()) return {};
  const raw = await readKey(KEY, 'first-seen', 60);
  const stored = raw ? JSON.parse(raw) : {};
  const seeding = Object.keys(stored).length === 0;
  let changed = false;
  for (const [key, { firstDay }] of films) {
    if (stored[key]) continue;
    stored[key] = seeding ? SEEDED : firstDay;
    changed = true;
  }
  const cutoff = new Date(Date.parse(`${todayIso}T00:00:00Z`) - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  for (const [key, day] of Object.entries(stored)) {
    if (!films.has(key) && day !== SEEDED && day < cutoff) {
      delete stored[key];
      changed = true;
    }
  }
  // Η εγγραφή γίνεται μετά την απόκριση (after): ένα no-store fetch μέσα στο render σπάει το ISR.
  if (changed) {
    const value = JSON.stringify(stored);
    after(() => command(['SET', KEY, value]).catch((e) => console.error('first-seen:', e.message)));
  }
  return stored;
}

// Επιστρέφει τα filmKey των νέων ταινιών της εβδομάδας.
export async function getNewFilmKeys(movies, todayIso) {
  try {
    const { start, end } = cinemaWeek(todayIso);
    // Μία εγγραφή ανά ταινία (όχι ανά κινηματογράφο). Οι δωρεάν/ειδικές προβολές (π.χ. παλιές
    // χριστουγεννιάτικες ταινίες) δεν μετράνε ως νέες κυκλοφορίες.
    const films = new Map();
    for (const m of movies) {
      if (m.free) continue;
      const key = filmKey(m.title);
      const firstDay = Object.keys(m.showtimes).sort()[0];
      const seen = films.get(key);
      if (!seen) films.set(key, { firstDay, tmdbId: m.tmdbId ?? null });
      else {
        if (firstDay < seen.firstDay) seen.firstDay = firstDay;
        seen.tmdbId ??= m.tmdbId ?? null;
      }
    }

    const [seenDates, releases] = await Promise.all([
      firstSeenDates(films, todayIso).catch((error) => {
        console.error('Νέες ταινίες: αποτυχία Upstash:', error.message);
        return {};
      }),
      tmdbConfigured()
        ? Promise.all(
            [...films].map(async ([key, f]) => [key, f.tmdbId ? await greekReleaseDate(f.tmdbId).catch(() => null) : null])
          ).then((pairs) => new Map(pairs))
        : new Map(),
    ]);

    const inWeek = (day) => Boolean(day) && day !== SEEDED && day >= start && day <= end;
    return [...films.keys()].filter((key) => {
      const release = releases.get(key);
      return release ? inWeek(release) : inWeek(seenDates[key]);
    });
  } catch (error) {
    console.error('Νέες ταινίες: αποτυχία:', error.message);
    return [];
  }
}
