import * as cheerio from 'cheerio';
import { normalizeTime, timeSortKey } from './dates.js';

// Πρόγραμμα από το vrisko.gr (σελίδα κάθε αίθουσας). Έχει ανά ταινία: αίθουσα, μέρες με
// πλήρη ημερομηνία ("6 Δεκεμβρίου 2026") και όλες τις ώρες ("14:30, 18:30"), και τον σκηνοθέτη.
// Χρησιμοποιείται ΜΑΖΙ με το thessalonikiguide: δες mergeSources στο τέλος.

const BASE = 'https://www.vrisko.gr/cinema/aithouses';
export const vriskoUrl = (slug) => `${BASE}/${slug}/thessaloniki/`;

const plain = (s) => String(s).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const clean = (s) => String(s).replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

// Γενική πτώση των μηνών, χωρίς τόνους: "ΔΕΚΕΜΒΡΙΟΥ" -> 12
const MONTHS = {
  ΙΑΝΟΥΑΡΙΟΥ: 1, ΦΕΒΡΟΥΑΡΙΟΥ: 2, ΜΑΡΤΙΟΥ: 3, ΑΠΡΙΛΙΟΥ: 4, ΜΑΙΟΥ: 5, ΙΟΥΝΙΟΥ: 6,
  ΙΟΥΛΙΟΥ: 7, ΑΥΓΟΥΣΤΟΥ: 8, ΣΕΠΤΕΜΒΡΙΟΥ: 9, ΟΚΤΩΒΡΙΟΥ: 10, ΝΟΕΜΒΡΙΟΥ: 11, ΔΕΚΕΜΒΡΙΟΥ: 12,
};

// "6 Δεκεμβρίου 2026" -> "2026-12-06"
export function parseVriskoDate(text) {
  const match = plain(text).match(/(\d{1,2})\s+([Α-Ω]+)\s+(\d{4})/);
  const month = match && MONTHS[match[2]];
  if (!month) return null;
  return `${match[3]}-${String(month).padStart(2, '0')}-${match[1].padStart(2, '0')}`;
}

// "Μπορείς να Δεις τα Πάντα - You Can See Everything" -> "Μπορείς να Δεις τα Πάντα (You Can See Everything)"
// (ίδια μορφή με το thessalonikiguide). Επιστρέφει και τον πρωτότυπο τίτλο για το TMDB.
export function splitTitle(raw) {
  let title = clean(raw);
  const dubbed = /\(μεταγλωττισμένο\)\s*$/i.test(title);
  title = title.replace(/\s*\(μεταγλωττισμένο\)\s*$/i, '');
  const match = title.match(/^(.*?\S)\s+-\s+([A-Za-z0-9].*)$/);
  const greek = match ? match[1] : title;
  const original = match ? match[2] : null;
  const display = original && plain(original) !== plain(greek) ? `${greek} (${original})` : greek;
  return { title: dubbed ? `${display} μεταγλ.` : display, originalTitle: original };
}

// "Δράμα σε σκηνοθεσία Markus Schleinzer. Πρωταγωνιστούν: …" -> "Markus Schleinzer"
export function parseDirector(description) {
  const match = clean(description).match(/σκηνοθεσία\s+(.+?)\.?\s*(?:Πρωταγωνιστ|Ακούγονται|Σενάριο|Διάρκεια|$)/i);
  if (!match) return null;
  return match[1].split(/,|\sκαι\s/)[0].replace(/\.$/, '').trim() || null;
}

// "Βακούρα Αίθ. 1" -> "Αίθουσα 1" (όπως στο thessalonikiguide). Μία αίθουσα ("Κολοσσαίον") -> null.
function hallName(header) {
  const match = clean(header).match(/Αίθ(?:ουσα)?\.?\s*(\S+)/i);
  return match ? `Αίθουσα ${match[1]}` : null;
}

// Σελίδα αίθουσας του vrisko -> ταινίες με την ίδια μορφή που έχει το υπόλοιπο πρόγραμμα.
export function parseVriskoPage(html, cinema) {
  const $ = cheerio.load(html);
  const movies = [];

  $('.cinema-movie-inner-container').each((_, block) => {
    const rawTitle = $(block).find('h3[itemprop="name"]').first().text();
    if (!clean(rawTitle)) return;
    const { title, originalTitle } = splitTitle(rawTitle);
    const director = parseDirector($(block).find('#NewMovieDesc, .movie-description-container').first().text());
    const image = $(block).find('img.NewMoviethumb').attr('src') || null;

    const showtimes = {};
    $(block)
      .find('.detail-movie-program')
      .each((_, program) => {
        const hall = hallName($(program).find('.cinema-hall-header').first().text());
        $(program)
          .find('tr.CinemaDetailsDaysInner')
          .each((_, row) => {
            const iso = parseVriskoDate($(row).find('td.second').text());
            if (!iso) return;
            const times = ($(row).find('td.last').text().match(/\d{1,2}[:.]\d{2}/g) || []).map(normalizeTime).filter(Boolean);
            for (const time of times) {
              const slots = (showtimes[iso] ||= []);
              if (!slots.some((s) => s.time === time && s.hall === hall)) slots.push({ time, hall });
            }
          });
      });
    if (Object.keys(showtimes).length === 0) return;
    for (const iso of Object.keys(showtimes)) showtimes[iso].sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));

    movies.push({
      id: `${cinema.id}:${title}`,
      cinemaId: cinema.id,
      cinema: cinema.name,
      ticketsUrl: cinema.tickets,
      title,
      originalTitle,
      director,
      image,
      youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} trailer ελληνικα`)}`,
      showtimes,
    });
  });

  return movies;
}

// Ίδια ταινία στις δύο πηγές: συγκρίνουμε τον ελληνικό τίτλο (πριν την παρένθεση), χωρίς τόνους.
const titleKey = (title) =>
  plain(String(title).replace(/\([^)]*\)/g, ' '))
    .replace(/[^A-ZΑ-Ω0-9]+/g, ' ')
    .replace(/(^|\s)ΜΕΤΑΓΛ(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Ενώνει τις δύο πηγές για έναν κινηματογράφο:
//  - Για κάθε μέρα που έχει το thessalonikiguide, κρατάμε το thessalonikiguide (έχει και τις
//    ειδικές προβολές). Το vrisko συμπληρώνει τις μέρες που λείπουν (π.χ. το νέο πρόγραμμα
//    της Πέμπτης, όταν το ένα από τα δύο sites αργεί).
//  - Η ίδια ταινία μένει ΜΙΑ (ίδιο id σε όλες τις μέρες), και παίρνει σκηνοθέτη/πρωτότυπο
//    τίτλο από το vrisko για σωστότερη αφίσα στο TMDB.
export function mergeSources(guideMovies, vriskoMovies) {
  const guideDays = new Set(guideMovies.flatMap((m) => Object.keys(m.showtimes)));
  const byKey = new Map(vriskoMovies.map((m) => [titleKey(m.title), m]));
  const merged = guideMovies.map((m) => {
    const twin = byKey.get(titleKey(m.title));
    return twin
      ? { ...m, originalTitle: m.originalTitle ?? twin.originalTitle, director: m.director ?? twin.director, showtimes: { ...m.showtimes } }
      : { ...m, showtimes: { ...m.showtimes } };
  });
  const mergedByKey = new Map(merged.map((m) => [titleKey(m.title), m]));

  for (const vm of vriskoMovies) {
    const extraDays = Object.entries(vm.showtimes).filter(([iso]) => !guideDays.has(iso));
    if (!extraDays.length) continue;
    const target = mergedByKey.get(titleKey(vm.title));
    if (target) {
      for (const [iso, slots] of extraDays) target.showtimes[iso] = slots;
    } else {
      const movie = { ...vm, showtimes: Object.fromEntries(extraDays) };
      merged.push(movie);
      mergedByKey.set(titleKey(vm.title), movie);
    }
  }
  return merged;
}
