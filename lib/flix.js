import * as cheerio from 'cheerio';
import { normalizeTime, timeSortKey } from './dates.js';

// Πρόγραμμα από το flix.gr (σελίδα κάθε αίθουσας, π.χ. flix.gr/theatres/45 = Βακούρα).
// Το flix δίνει το πρόγραμμα της ΚΙΝΗΜΑΤΟΓΡΑΦΙΚΗΣ ΕΒΔΟΜΑΔΑΣ (Πέμπτη έως Τετάρτη) χωρίς ημερομηνίες:
//   "Πέμ έως Σάβ & Τρί, Τετ: 20.00, Κυρ: 14.30, 18.30, Δευ: 18.30"
// Άρα πρέπει να βρούμε ΠΟΙΑ εβδομάδα είναι (την τρέχουσα ή την επόμενη): δες pickFlixWeek.
// Χρησιμοποιείται μόνο για να ΣΥΜΠΛΗΡΩΣΕΙ μέρες που λείπουν από το thessalonikiguide.

export const flixUrl = (id) => `https://flix.gr/theatres/${id}`;

const plain = (s) => String(s).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const clean = (s) => String(s).replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

// Η κινηματογραφική εβδομάδα: 0 = Πέμπτη … 6 = Τετάρτη
const WEEK = ['ΠΕΜ', 'ΠΑΡ', 'ΣΑΒ', 'ΚΥΡ', 'ΔΕΥ', 'ΤΡΙ', 'ΤΕΤ'];
const dayIndex = (token) => WEEK.indexOf(plain(token).replace(/[^Α-Ω]/g, '').slice(0, 3));

// "Πέμ έως Σάβ & Τρί, Τετ" -> [0,1,2,5,6]. Αν κάτι δεν αναγνωρίζεται -> null (αγνοούμε την ταινία).
function parseDays(text) {
  const t = plain(text);
  if (/ΚΑΘΗΜΕΡΙΝ/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
  const days = new Set();
  for (const piece of t.split(/\s*(?:&|,|\sΚΑΙ\s)\s*/).filter(Boolean)) {
    const range = piece.split(/\s*(?:ΕΩΣ|-|–)\s*/);
    if (range.length === 2) {
      const from = dayIndex(range[0]);
      const to = dayIndex(range[1]);
      if (from < 0 || to < 0) return null;
      for (let i = from; i !== (to + 1) % 7; i = (i + 1) % 7) days.add(i);
      days.add(to);
    } else {
      const i = dayIndex(piece);
      if (i < 0) return null;
      days.add(i);
    }
  }
  return days.size ? [...days] : null;
}

// "Πέμ έως Σάβ & Τρί, Τετ: 20.00, Κυρ: 14.30, 18.30" -> { 0:["20:00"], 1:[…], …, 3:["14:30","18:30"] }
export function parseWeekly(text) {
  const src = clean(text).replace(/^\([^)]*\)\s*/, '');
  const result = {};
  const re = /([^:]+?):\s*(\d{1,2}[.:]\d{2}(?:\s*,\s*\d{1,2}[.:]\d{2})*)/g;
  let match;
  let found = false;
  while ((match = re.exec(src))) {
    const days = parseDays(match[1].replace(/^[\s,&]+/, ''));
    if (!days) return null;
    const times = (match[2].match(/\d{1,2}[.:]\d{2}/g) || []).map(normalizeTime).filter(Boolean);
    for (const d of days) result[d] = [...new Set([...(result[d] || []), ...times])];
    found = true;
  }
  return found ? result : null;
}

// Σελίδα αίθουσας -> [{ title, originalTitle, weekly: [{ hall, days: {0:[…]} }] }]
// Με πολλές αίθουσες: <dl class="timetable"><dt>ΑΙΘΟΥΣΑ 1</dt><dd>…</dd></dl>
export function parseFlixPage(html) {
  const $ = cheerio.load(html);
  const films = [];
  $('article.movie-results').each((_, article) => {
    let greek = clean($(article).find('h2 .title').first().text());
    if (!greek) return;
    // Τίτλοι όλο κεφαλαία ("NAZA") -> "Naza", όπως κάνουμε και για το thessalonikiguide.
    if (greek === greek.toUpperCase()) greek = greek.toLowerCase().replace(/(^|[\s(])(\p{L})/gu, (_, b, l) => b + l.toUpperCase());
    const original = clean($(article).find('.title_local').first().text()) || null;
    const weekly = [];
    let dubbed = false;
    let hall = null;
    $(article)
      .find('dl.timetable')
      .children()
      .each((_, el) => {
        if (el.tagName === 'dt') {
          const m = clean($(el).text()).match(/ΑΙΘΟΥΣΑ\s*(\S+)/i);
          hall = m ? `Αίθουσα ${m[1]}` : null;
        } else if (el.tagName === 'dd') {
          const text = clean($(el).text());
          if (/μεταγλωττισμ/i.test(text)) dubbed = true;
          const days = parseWeekly(text);
          if (days) weekly.push({ hall, days });
        }
      });
    // Αίθουσα χωρίς πολλές αίθουσες: <p class="timetable">Πέμ, Παρ: 20.00</p>
    $(article)
      .find('p.timetable')
      .each((_, el) => {
        const text = clean($(el).text());
        if (/μεταγλωττισμ/i.test(text)) dubbed = true;
        const days = parseWeekly(text);
        if (days) weekly.push({ hall: null, days });
      });
    if (!weekly.length) return;
    const base = original && plain(original) !== plain(greek) ? `${greek} (${original})` : greek;
    films.push({ title: dubbed ? `${base} μεταγλ.` : base, originalTitle: original, weekly });
  });
  return films;
}

function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// Η πιο πρόσφατη Πέμπτη (σήμερα, αν είναι Πέμπτη).
export function thursdayOf(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Κυριακή … 4 = Πέμπτη
  return addDays(iso, -((weekday - 4 + 7) % 7));
}

// Μετατρέπει το εβδομαδιαίο πρόγραμμα σε ταινίες με ημερομηνίες, για την εβδομάδα που ξεκινά την thursday.
export function flixMovies(films, cinema, thursday) {
  return films.map((film) => {
    const showtimes = {};
    for (const { hall, days } of film.weekly) {
      for (const [idx, times] of Object.entries(days)) {
        const iso = addDays(thursday, Number(idx));
        for (const time of times) {
          const slots = (showtimes[iso] ||= []);
          if (!slots.some((s) => s.time === time && s.hall === hall)) slots.push({ time, hall });
        }
      }
    }
    for (const iso of Object.keys(showtimes)) showtimes[iso].sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));
    return {
      id: `${cinema.id}:${film.title}`,
      cinemaId: cinema.id,
      cinema: cinema.name,
      ticketsUrl: cinema.tickets,
      title: film.title,
      originalTitle: film.originalTitle,
      image: null,
      youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${film.title} trailer ελληνικα`)}`,
      showtimes,
    };
  });
}

// Ίδια ταινία στις δύο πηγές: ο ελληνικός τίτλος (πριν την παρένθεση), χωρίς τόνους/σημεία.
export const titleKey = (title) =>
  plain(String(title).replace(/\([^)]*\)/g, ' '))
    .replace(/[^A-ZΑ-Ω0-9]+/g, ' ')
    .replace(/(^|\s)ΜΕΤΑΓΛ(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Ποια εβδομάδα δείχνει το flix; Το flix δεν γράφει ημερομηνίες, οπότε συγκρίνουμε τις ώρες του
// με όσα λέει ήδη το thessalonikiguide:
//  - το thessalonikiguide έχει την τρέχουσα εβδομάδα και ταιριάζουν  -> τρέχουσα (συμπληρώνει κενά)
//  - το thessalonikiguide έχει την τρέχουσα και ΔΕΝ ταιριάζουν         -> το flix έχει ήδη την επόμενη
//  - το thessalonikiguide δεν έχει ακόμα την τρέχουσα (π.χ. Πέμπτη πρωί): αν το flix ταιριάζει με
//    την ΠΡΟΗΓΟΥΜΕΝΗ εβδομάδα είναι ακόμα παλιό (δεν το χρησιμοποιούμε), αλλιώς είναι η τρέχουσα.
// Επιστρέφει την Πέμπτη της εβδομάδας, ή null όταν δεν είμαστε σίγουροι (τότε δεν χρησιμοποιείται).
const SAME = 0.6;
const DIFFERENT = 0.2;

export function pickFlixWeek(films, guideMovies, todayIso) {
  const guideSlots = new Set();
  for (const m of guideMovies) {
    for (const [iso, slots] of Object.entries(m.showtimes)) {
      for (const s of slots) guideSlots.add(`${iso}|${titleKey(m.title)}|${s.time}`);
    }
  }
  const guideDays = new Set([...guideSlots].map((k) => k.split('|')[0]));

  // Τι ποσοστό των προβολών του flix (αν ήταν η εβδομάδα της thursday) υπάρχει και στο thessalonikiguide.
  const score = (thursday) => {
    let compared = 0;
    let matched = 0;
    for (const m of flixMovies(films, { id: '', name: '', tickets: null }, thursday)) {
      for (const [iso, slots] of Object.entries(m.showtimes)) {
        if (!guideDays.has(iso)) continue;
        for (const s of slots) {
          compared++;
          if (guideSlots.has(`${iso}|${titleKey(m.title)}|${s.time}`)) matched++;
        }
      }
    }
    return compared ? matched / compared : null;
  };

  const current = thursdayOf(todayIso);
  const now = score(current);
  if (now !== null) {
    if (now >= SAME) return current;
    if (now <= DIFFERENT) return addDays(current, 7);
    return null;
  }
  const before = score(addDays(current, -7));
  if (before !== null && before <= DIFFERENT) return current;
  return null;
}

// Ενώνει thessalonikiguide + flix: μένουν οι μέρες του thessalonikiguide, το flix συμπληρώνει
// μόνο όσες μέρες λείπουν. Η ίδια ταινία μένει μία (ίδιο id σε όλες τις μέρες).
export function fillMissingDays(guideMovies, extraMovies) {
  const guideDays = new Set(guideMovies.flatMap((m) => Object.keys(m.showtimes)));
  const merged = guideMovies.map((m) => ({ ...m, showtimes: { ...m.showtimes } }));
  const byKey = new Map(merged.map((m) => [titleKey(m.title), m]));
  for (const em of extraMovies) {
    const extra = Object.entries(em.showtimes).filter(([iso]) => !guideDays.has(iso));
    if (!extra.length) continue;
    const target = byKey.get(titleKey(em.title));
    if (target) {
      for (const [iso, slots] of extra) target.showtimes[iso] = slots;
      if (!target.originalTitle && em.originalTitle) target.originalTitle = em.originalTitle;
    } else {
      const movie = { ...em, showtimes: Object.fromEntries(extra) };
      merged.push(movie);
      byKey.set(titleKey(em.title), movie);
    }
  }
  return merged;
}
