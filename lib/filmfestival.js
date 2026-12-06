import * as cheerio from 'cheerio';
import { dayLabelToIso, normalizeTime, timeSortKey } from './dates.js';

// Πρόγραμμα του Ολύμπιον (και της αίθουσας Παύλος Ζάννας) από το επίσημο site του Φεστιβάλ (filmfestival.gr).
//
// Κύρια πηγή: το JSON που φορτώνει η καρτέλα "Πρόγραμμα" (?calendar_data=1&start=…&end=…).
// Έχει ΟΛΕΣ τις προβολές, και της σημερινής μέρας, μαζί με αγγλικό τίτλο και σκηνοθέτη.
// (Οι σελίδες των ταινιών κρύβουν τις σημερινές προβολές μέσα στη μέρα, γι' αυτό
// "χάνονταν" το Ολύμπιον και ο Ζάννας το απόγευμα.)
// Από τη σελίδα κάθε ταινίας παίρνουμε μόνο την αφίσα και το link για εισιτήρια.
// Αν το JSON αποτύχει, γυρνάμε στον παλιό τρόπο (λίστα ταινιών + σελίδα κάθε ταινίας).

const BASE = 'https://filmfestival.gr';
export const FILMFESTIVAL_LIST_URL = `${BASE}/el/whats-on/`;

// Οι αίθουσες του κτιρίου Ολύμπιον (πλ. Αριστοτέλους). Οι υπόλοιπες αίθουσες του
// Φεστιβάλ (π.χ. στο λιμάνι) αγνοούνται.
const OLYMPION_VENUES = ['ΟΛΥΜΠΙΟΝ', 'ΠΑΥΛΟΣ ΖΑΝΝΑΣ'];

const MONTHS = { ΙΑΝ: 1, ΦΕΒ: 2, ΜΑΡ: 3, ΑΠΡ: 4, ΜΑΙ: 5, ΙΟΥΝ: 6, ΙΟΥΛ: 7, ΑΥΓ: 8, ΣΕΠ: 9, ΟΚΤ: 10, ΝΟΕ: 11, ΔΕΚ: 12 };

const plain = (s) => String(s).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

// Λίστα ταινιών -> URLs των σελίδων τους
export function parseFilmList(html) {
  const $ = cheerio.load(html);
  const urls = new Set();
  $('a[href*="/films/"]').each((_, a) => {
    const href = $(a).attr('href');
    if (!href) return;
    const url = new URL(href, BASE);
    if (/^\/el\/films\/[^/]+\/$/.test(url.pathname)) urls.add(`${BASE}${url.pathname}`);
  });
  return [...urls];
}

// "ΠΕΜ 19 ΝΟΕ, 19:15" -> { iso: "2026-11-19", time: "19:15" }
export function parseScreeningLabel(label, todayIso) {
  const match = plain(label).match(/(\d{1,2})\s+([Α-Ω]+)[^\d]*(\d{1,2}[:.]\d{2})/);
  if (!match) return null;
  const month = MONTHS[match[2]] ?? MONTHS[match[2].slice(0, 3)];
  if (!month) return null;
  const iso = dayLabelToIso(`${match[1]}/${month}`, todayIso);
  const time = normalizeTime(match[3]);
  return iso && time ? { iso, time } : null;
}

// Η σελίδα έχει και φαρδύ banner και αφίσα. Κρατάμε μόνο τις "όρθιες" εικόνες (ύψος > πλάτος)
// και διαλέγουμε τη μεγαλύτερη (π.χ. fill-340x510 αντί για fill-136x204).
function pickPoster($) {
  const candidates = [];
  $('main picture').find('img, source').each((_, el) => {
    const attrs = [$(el).attr('src'), $(el).attr('srcset'), $(el).attr('data-src'), $(el).attr('data-srcset')];
    for (const value of attrs.filter(Boolean)) {
      for (const part of value.split(',')) {
        const url = part.trim().split(/\s+/)[0];
        if (!url || /blur/.test(url)) continue;
        const size = url.match(/fill-(\d+)x(\d+)/);
        if (!size || Number(size[2]) <= Number(size[1])) continue;
        candidates.push({ url: new URL(url, BASE).href, width: Number(size[1]), jpg: /\.jpe?g$/i.test(url) });
      }
    }
  });
  candidates.sort((a, b) => b.width - a.width || Number(b.jpg) - Number(a.jpg));
  return candidates[0]?.url || $('meta[property="og:image"]').attr('content') || null;
}

// Σελίδα ταινίας -> ταινία με προβολές μόνο στο Ολύμπιον (ή null αν δεν παίζεται εκεί)
export function parseFilmPage(html, cinema, todayIso, pageUrl = '') {
  const $ = cheerio.load(html);

  const title =
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('title').text().replace(/-\s*Thessaloniki Film Festival\s*$/i, '').trim() ||
    $('main img[alt]').first().attr('alt')?.trim();
  if (!title) return null;

  const showtimes = {};
  const seen = new Set();
  // Οι προβολές υπάρχουν δύο φορές στη σελίδα (desktop + mobile), οπότε κρατάμε μοναδικές.
  $('main li').each((_, li) => {
    const venue = $(li).find('a').first().text().replace(/\s+/g, ' ').trim();
    if (!venue || !OLYMPION_VENUES.includes(plain(venue))) return;
    const parsed = parseScreeningLabel($(li).find('span').first().text(), todayIso);
    if (!parsed) return;
    const key = `${parsed.iso} ${parsed.time} ${venue}`;
    if (seen.has(key)) return;
    seen.add(key);
    (showtimes[parsed.iso] ||= []).push({ time: parsed.time, hall: venue });
  });
  if (Object.keys(showtimes).length === 0) return null;
  for (const iso of Object.keys(showtimes)) {
    showtimes[iso].sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));
  }

  const tickets = $('main a[href*="more.com"]').first().attr('href') || cinema.tickets;

  return {
    id: `${cinema.id}:${title}`,
    cinemaId: cinema.id,
    cinema: cinema.name,
    ticketsUrl: tickets,
    infoUrl: pageUrl || null,
    title,
    image: pickPoster($),
    youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} trailer ελληνικα`)}`,
    showtimes,
  };
}

// "2026-12-06" + 21 μέρες -> "2026-12-27"
function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// Πόσες μέρες μπροστά ζητάμε από το πρόγραμμα του Φεστιβάλ.
const CALENDAR_DAYS = 21;

export function calendarUrl(todayIso, days = CALENDAR_DAYS) {
  const params = new URLSearchParams({
    calendar_data: '1',
    start: `${todayIso}T00:00:00`,
    end: `${addDays(todayIso, days)}T00:00:00`,
  });
  return `${FILMFESTIVAL_LIST_URL}?${params}`;
}

const filmPageUrl = (filmUrl) => {
  if (!filmUrl) return null;
  const path = filmUrl.startsWith('/el/') ? filmUrl : `/el${filmUrl.startsWith('/') ? '' : '/'}${filmUrl}`;
  return new URL(path, BASE).href;
};

// JSON του προγράμματος -> ταινίες με προβολές μόνο στο Ολύμπιον / Παύλος Ζάννας.
// Κάθε προβολή: { start: "2026-12-06T18:45:00+02:00", venue_el: "Ολύμπιον", title_el, title_en, direction_en, film_url, ... }
export function parseCalendar(entries, cinema) {
  if (!Array.isArray(entries)) throw new Error('Μη αναμενόμενη μορφή προγράμματος');
  const films = new Map();

  for (const entry of entries) {
    const venue = String(entry.venue_el || entry.venue_en || '').replace(/\s+/g, ' ').trim();
    if (!venue || !OLYMPION_VENUES.includes(plain(venue))) continue;
    // Η ώρα είναι ήδη ώρα Ελλάδας ("…T18:45:00+02:00"), οπότε τη διαβάζουμε όπως είναι.
    const match = String(entry.start || '').match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
    if (!match) continue;
    const [, iso, time] = match;

    const title = String(entry.title_el || entry.title || entry.title_en || '').replace(/\s+/g, ' ').trim();
    if (!title) continue;
    const infoUrl = filmPageUrl(entry.film_url);
    const key = infoUrl || title;

    if (!films.has(key)) {
      const originalTitle = String(entry.title_en || '').trim();
      films.set(key, {
        id: `${cinema.id}:${title}`,
        cinemaId: cinema.id,
        cinema: cinema.name,
        ticketsUrl: cinema.tickets,
        infoUrl,
        title,
        // Βοηθάνε να βρεθεί η σωστή ταινία στο TMDB (π.χ. υπάρχουν πολλοί "Μινώταυροι").
        originalTitle: originalTitle && originalTitle !== title ? originalTitle : null,
        director: String(entry.direction_en || entry.direction_el || '').trim() || null,
        image: null,
        youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} trailer ελληνικα`)}`,
        showtimes: {},
      });
    }
    const film = films.get(key);
    const slots = (film.showtimes[iso] ||= []);
    if (!slots.some((s) => s.time === time && s.hall === venue)) slots.push({ time, hall: venue });
  }

  const movies = [...films.values()];
  for (const movie of movies) {
    for (const iso of Object.keys(movie.showtimes)) {
      movie.showtimes[iso].sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));
    }
  }
  return movies;
}

// Από τη σελίδα της ταινίας: αφίσα και link εισιτηρίων (more.com), αν υπάρχουν.
export function parseFilmMeta(html) {
  const $ = cheerio.load(html);
  return {
    image: pickPoster($),
    tickets: $('main a[href*="more.com"]').first().attr('href') || null,
  };
}

async function getFromCalendar(cinema, todayIso, fetchHtml) {
  const movies = parseCalendar(JSON.parse(await fetchHtml(calendarUrl(todayIso))), cinema);
  // Αφίσες/εισιτήρια: αν μια σελίδα αποτύχει, η ταινία εμφανίζεται κανονικά χωρίς αυτά.
  await Promise.all(
    movies.map(async (movie) => {
      if (!movie.infoUrl) return;
      try {
        const meta = parseFilmMeta(await fetchHtml(movie.infoUrl));
        movie.image = meta.image;
        if (meta.tickets) movie.ticketsUrl = meta.tickets;
      } catch (error) {
        console.error(`Αποτυχία σελίδας ταινίας ${movie.infoUrl}:`, error.message);
      }
    })
  );
  return movies;
}

// Ο παλιός τρόπος: λίστα ταινιών + σελίδα κάθε ταινίας (χωρίς τις σημερινές προβολές που έχουν "κρυφτεί").
async function getFromFilmPages(cinema, todayIso, fetchHtml) {
  const filmUrls = parseFilmList(await fetchHtml(FILMFESTIVAL_LIST_URL));
  const pages = await Promise.all(
    filmUrls.map(async (url) => {
      try {
        return parseFilmPage(await fetchHtml(url), cinema, todayIso, url);
      } catch (error) {
        console.error(`Αποτυχία για ταινία ${url}:`, error.message);
        return null;
      }
    })
  );
  return pages.filter(Boolean);
}

// Όλο το πρόγραμμα του Ολύμπιον. fetchHtml(url) επιστρέφει το κείμενο της απάντησης (ή πετάει error).
export async function getFilmfestivalMovies(cinema, todayIso, fetchHtml) {
  try {
    return await getFromCalendar(cinema, todayIso, fetchHtml);
  } catch (error) {
    console.error('Filmfestival: το JSON προγράμματος απέτυχε, χρήση σελίδων ταινιών:', error.message);
    return getFromFilmPages(cinema, todayIso, fetchHtml);
  }
}
