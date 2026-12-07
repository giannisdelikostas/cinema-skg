import { SPECIAL_SCREENINGS } from '../data/specialScreenings.js';
import { CINEMAS } from './cinemas.js';
import { timeSortKey } from './dates.js';

// data/specialScreenings.js -> ταινίες με την ίδια μορφή όπως όσες έρχονται από τις πηγές.
// Μία ταινία ανά κινηματογράφο + τίτλο, με όλες τις μέρες/ώρες της. Οι περασμένες μέρες παραλείπονται.
export function specialMovies(todayIso, list = SPECIAL_SCREENINGS) {
  const byKey = new Map();
  for (const s of list) {
    if (s.date < todayIso) continue;
    const cinema = CINEMAS.find((c) => c.id === s.cinemaId);
    if (!cinema) continue;
    const key = `${s.cinemaId}:${s.title}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        id: key,
        cinemaId: cinema.id,
        cinema: cinema.name,
        // Δωρεάν προβολές: δεν υπάρχουν εισιτήρια.
        ticketsUrl: s.free ? null : cinema.tickets,
        title: s.title,
        originalTitle: s.title,
        tmdbId: s.tmdbId ?? null,
        year: s.year ?? null,
        free: Boolean(s.free),
        series: s.series ?? null,
        notes: {},
        image: null,
        youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title}${s.year ? ` ${s.year}` : ''} trailer`)}`,
        showtimes: {},
      });
    }
    const movie = byKey.get(key);
    (movie.showtimes[s.date] ||= []).push({ time: s.time, hall: null });
    if (s.note) movie.notes[s.date] = s.note;
  }
  const movies = [...byKey.values()];
  for (const m of movies) for (const d of Object.keys(m.showtimes)) m.showtimes[d].sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));
  return movies;
}
