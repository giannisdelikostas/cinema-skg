import * as cheerio from 'cheerio';
import { normalizeTime, timeSortKey } from './dates.js';
import { titleKey } from './flix.js';

// Πρόγραμμα από τα επίσημα sites των multiplex. Είναι ακριβέστερα από το thessalonikiguide
// (π.χ. σωστή ταινία ανά αίθουσα) και ανεβάζουν τη νέα εβδομάδα νωρίτερα, οπότε για αυτούς τους
// κινηματογράφους είναι η κύρια πηγή· thessalonikiguide/flix συμπληρώνουν μόνο μέρες που λείπουν.
//
// Κάθε πηγή επιστρέφει "ωμές" ταινίες: { title, originalTitle?, image?, dubbed, showtimes: { iso: [{ time, hall }] } }
// και η officialMovies() τις ενώνει (μεταγλωττισμένη + με υπότιτλους = μία ταινία) και τους δίνει
// τον τίτλο που ήδη ξέρουμε από τις άλλες πηγές.
//
// cinema.official = { type: 'odeon', slug } | { type: 'village', page, id, halls } | { type: 'cineplexx', id, halls }

const UA = 'Mozilla/5.0 (compatible; CinemaSKG/1.0; +https://cinema-skg.vercel.app)';
const REVALIDATE = 3600;
const DAYS_AHEAD = 8;

async function get(url, as = 'text') {
  const res = await fetch(url, {
    next: { revalidate: REVALIDATE },
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': UA, 'Accept-Language': 'el-GR,el;q=0.9' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return as === 'json' ? res.json() : res.text();
}

function addDays(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const MONTHS = ['ιαν', 'φεβ', 'μαρ', 'απρ', 'μαι', 'ιουν', 'ιουλ', 'αυγ', 'σεπ', 'οκτ', 'νοε', 'δεκ'];
const bare = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// "Πέμπτη, 10 Δεκεμβρίου" -> "2026-12-10" (το έτος από το σήμερα· Δεκέμβριος -> Ιανουάριος σωστά)
function greekDateToIso(text, todayIso) {
  const m = bare(text).match(/(\d{1,2})\s+([α-ω]+)/);
  if (!m) return null;
  const month = MONTHS.findIndex((p) => m[2].startsWith(p));
  if (month < 0) return null;
  let year = Number(todayIso.slice(0, 4));
  if (month + 1 < Number(todayIso.slice(5, 7)) - 6) year += 1;
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(Number(m[1])).padStart(2, '0')}`;
}

const push = (film, iso, time, hall) => {
  const slots = (film.showtimes[iso] ||= []);
  if (!slots.some((s) => s.time === time && s.hall === hall)) slots.push({ time, hall });
};

// "ΑΙΘ. 4" / "ΑΙΘ 06" / 4 -> "Αίθουσα 4 VMAX" (με τη μορφή της αίθουσας αν την ξέρουμε)
const hallName = (num, halls = {}) => (num ? `Αίθουσα ${Number(num)}${halls[Number(num)] ? ` ${halls[Number(num)]}` : ''}` : '');

// ---------- Odeon (newsite.odeon.gr): μία σελίδα HTML ανά μέρα ----------

function parseOdeonDay(html, iso, films, halls) {
  const $ = cheerio.load(html);
  $('li.movie').each((_, li) => {
    const title = $(li).find('.movie-title').first().text().trim();
    if (!title) return;
    const image = $(li).find('img').first().attr('src') || null;
    $(li).find('a.show-time').each((__, a) => {
      const time = normalizeTime($(a).find('.time').text());
      if (!time) return;
      const num = $(a).find('.hall').text().match(/\d+/)?.[0];
      const dubbed = /\bDUB\b/i.test($(a).find('.info').text());
      const key = `${title}|${dubbed}`;
      if (!films.has(key)) films.set(key, { title, image, dubbed, showtimes: {} });
      push(films.get(key), iso, time, hallName(num, halls));
    });
  });
}

async function odeon({ slug, halls }, todayIso) {
  const base = `https://newsite.odeon.gr/${slug}/schedule`;
  const first = await get(base);
  const $ = cheerio.load(first);
  const days = [];
  $('li.schedule-day a[href]').each((_, a) => {
    const iso = greekDateToIso($(a).attr('title') || '', todayIso);
    if (iso && iso >= todayIso) days.push({ iso, url: new URL($(a).attr('href'), base).href, today: $(a).parent().hasClass('today') });
  });
  const films = new Map();
  const pages = await Promise.allSettled(days.map((d) => (d.today ? Promise.resolve(first) : get(d.url))));
  pages.forEach((p, i) => {
    if (p.status === 'fulfilled') parseOdeonDay(p.value, days[i].iso, films, halls);
  });
  return [...films.values()];
}

// ---------- Village (villagecinemas.gr): όλες οι προβολές σε JSON μέσα στη σελίδα ----------

async function village({ page, id, halls }, todayIso) {
  const html = await get(`https://www.villagecinemas.gr/el/kinimatografoi/${page}/`);
  const start = html.indexOf('var nowPlayingData');
  if (start < 0) throw new Error('Village: δεν βρέθηκαν δεδομένα');
  const open = html.indexOf('{', start);
  const close = html.indexOf('</script>', open);
  const data = JSON.parse(html.slice(open, html.lastIndexOf('}', close) + 1));
  const records = new Map((data.records || []).map((r) => [r.id, r]));
  const last = addDays(todayIso, DAYS_AHEAD);
  const films = new Map();
  for (const s of data.screens || []) {
    if (String(s.cinemaId) !== String(id)) continue;
    const iso = String(s.sessionBusinessDate || s.showtime).slice(0, 10);
    if (iso < todayIso || iso > last) continue;
    const rec = records.get(s.scheduledFilmId);
    if (!rec) continue;
    const time = normalizeTime(String(s.showtime).slice(11, 16));
    if (!time) continue;
    const dubbed = rec.transl === true || /μεταγλ/i.test(bare(rec.title));
    if (!films.has(rec.id)) {
      films.set(rec.id, { title: rec.title, originalTitle: rec.subTitle || null, image: rec.thumb || rec.img || null, dubbed, showtimes: {} });
    }
    const num = String(s.screenName).match(/\d+/)?.[0];
    const fmt = s.isImax ? 'IMAX' : null;
    push(films.get(rec.id), iso, time, fmt && num && !halls?.[Number(num)] ? `Αίθουσα ${Number(num)} ${fmt}` : hallName(num, halls));
  }
  return [...films.values()];
}

// ---------- Cineplexx (app.cineplexx.gr): JSON API ανά μέρα ----------

async function cineplexx({ id, halls }, todayIso) {
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(todayIso, i));
  const films = new Map();
  const results = await Promise.allSettled(
    days.map((iso) => get(`https://app.cineplexx.gr/api/v1/cinemasweb/${id}/movies?date=${iso}`, 'json'))
  );
  results.forEach((r, i) => {
    if (r.status !== 'fulfilled' || !Array.isArray(r.value)) return;
    const iso = days[i];
    for (const m of r.value) {
      for (const s of m.sessions || []) {
        const time = normalizeTime(String(s.showtime).slice(11, 16));
        if (!time) continue;
        const tech = (s.technologies || []).flat().join(' ');
        const dubbed = /μεταγ/i.test(tech);
        const key = `${m.id}|${dubbed}`;
        if (!films.has(key)) {
          films.set(key, {
            title: m.titleCalculated || m.title,
            originalTitle: m.titleOriginalCalculated || null,
            image: m.posterImage || null,
            dubbed,
            showtimes: {},
          });
        }
        const fmt = /imax/i.test(tech) ? 'IMAX' : /vip/i.test(tech) ? 'VIP' : null;
        const num = s.screenNumber;
        push(films.get(key), iso, time, fmt && !halls?.[num] ? `Αίθουσα ${num} ${fmt}` : hallName(num, halls));
      }
    }
  });
  return [...films.values()];
}

const SOURCES = { odeon, village, cineplexx };

export async function fetchOfficial(cinema, todayIso) {
  const source = SOURCES[cinema.official?.type];
  return source ? source(cinema.official, todayIso) : null;
}

// ---------- ένωση & τίτλοι ----------

// "(GR) ΤΟ ΜΑΓΕΜΕΝΟ ΒΑΣΙΛΕΙΟ ΤΟΥ ΧΕΞ (μεταγλωττισμένο)" -> "ΤΟ ΜΑΓΕΜΕΝΟ ΒΑΣΙΛΕΙΟ ΤΟΥ ΧΕΞ"
// "(FR) ΑΣΤΕΡΙΞ: ΤΟ ΒΑΣΙΛΕΙΟ ΤΗΣ ΝΟΥΒΙΑΣ με υπότιτλους" -> "ΑΣΤΕΡΙΞ: ΤΟ ΒΑΣΙΛΕΙΟ ΤΗΣ ΝΟΥΒΙΑΣ"
// Λατινικά γράμματα που μοιάζουν με ελληνικά μέσα σε ελληνικό τίτλο ("ΕΤΟΣ ΜΗΔΕΝ: H ΓΕΝΝΗΣΗ" με λατινικό H).
const LOOKALIKE = { A: 'Α', B: 'Β', E: 'Ε', H: 'Η', I: 'Ι', K: 'Κ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Ρ', T: 'Τ', X: 'Χ', Y: 'Υ', Z: 'Ζ' };
function fixLookalikes(title) {
  const greek = (title.match(/[Α-Ωα-ωΆ-ώ]/g) || []).length;
  const latin = (title.replace(/\([^)]*\)/g, '').match(/[A-Za-z]/g) || []).length;
  if (greek <= latin) return title;
  return title.replace(/(^|[^A-Za-z])([ABEHIKMNOPTXYZ])(?=[^A-Za-z]|$)/g, (_, pre, word) => pre + [...word].map((c) => LOOKALIKE[c]).join(''));
}

export function cleanOfficialTitle(raw) {
  return fixLookalikes(String(raw))
    .replace(/^\s*\((?:GR|EN|ENG|FR|ES|IT|DE|JP|ORIG)\)\s*/i, '')
    .replace(/\(?\s*(?:μεταγλωττισμ[εέ]ν[οη]|μεταγλ\.?|με υπ[οό]τιτλους|υποτιτλισμ[εέ]ν[οη]|dubbed|subtitled)\s*\)?\.?/giu, ' ')
    .replace(/\s+\./g, '.')
    .replace(/[.\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const hasLower = (s) => /\p{Ll}/u.test(s);

// Πιο χαλαρό κλειδί: χωρίς άρθρα/συνδέσμους, ώστε "ΑΣΤΕΡΙΞ ΚΑΙ ΤΟ ΒΑΣΙΛΕΙΟ…" = "ΑΣΤΕΡΙΞ: ΤΟ ΒΑΣΙΛΕΙΟ…".
const STOP = new Set(['Ο', 'Η', 'ΤΟ', 'ΟΙ', 'ΤΑ', 'ΤΟΥ', 'ΤΗΣ', 'ΤΩΝ', 'ΤΟΝ', 'ΤΗΝ', 'ΚΑΙ', 'ΣΤΟ', 'ΣΤΗ', 'ΣΤΗΝ', 'ΣΤΑ', 'ΣΤΟΝ', 'THE', 'A', 'AND', 'OF']);
export const looseKey = (title) => titleKey(title).split(' ').filter((w) => !STOP.has(w)).join(' ');

// knownTitles: τίτλοι από thessalonikiguide/flix (όλων των κινηματογράφων), ώστε η ίδια ταινία να
// έχει τον ίδιο, σωστά γραμμένο τίτλο παντού. Επιστρέφει ταινίες έτοιμες για το πρόγραμμα.
export function officialMovies(raw, cinema, knownTitles = [], otherOfficial = []) {
  const known = new Map();
  for (const t of knownTitles) if (!known.has(looseKey(t))) known.set(looseKey(t), t);
  // Πεζά-κεφαλαία από άλλο επίσημο site (π.χ. το Odeon γράφει "Το Μαγικό Δέντρο στο Δάσος").
  for (const t of otherOfficial.map(cleanOfficialTitle)) if (hasLower(t) && !known.has(looseKey(t))) known.set(looseKey(t), t);

  const byKey = new Map();
  for (const f of raw) {
    const clean = cleanOfficialTitle(f.title);
    const key = looseKey(clean);
    if (!key) continue;
    let title = known.get(key) || clean;
    if (!known.has(key) && f.originalTitle && looseKey(f.originalTitle) !== key && /[A-Za-z]/.test(f.originalTitle)) {
      title = `${clean} (${f.originalTitle})`;
    }
    if (!byKey.has(key)) {
      byKey.set(key, {
        id: `${cinema.id}:${title}`,
        cinemaId: cinema.id,
        cinema: cinema.name,
        ticketsUrl: cinema.tickets,
        title,
        originalTitle: f.originalTitle || null,
        image: f.image || null,
        youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${clean} trailer ελληνικα`)}`,
        showtimes: {},
        _dub: new Set(),
        _sub: new Set(),
      });
    }
    const movie = byKey.get(key);
    if (!movie.originalTitle && f.originalTitle) movie.originalTitle = f.originalTitle;
    if (!movie.image && f.image) movie.image = f.image;
    for (const [iso, slots] of Object.entries(f.showtimes)) {
      for (const s of slots) {
        (f.dubbed ? movie._dub : movie._sub).add(`${iso} ${s.time} ${s.hall}`);
        push(movie, iso, s.time, s.hall);
      }
    }
  }

  // Σημειώνουμε μεταγλ./υποτ. στην αίθουσα (το διαβάζει το hallInfo). "Υποτ." μόνο όταν η ταινία
  // παίζεται ΚΑΙ μεταγλωττισμένη, αλλιώς θα το έγραφε σε κάθε ξένη ταινία.
  return [...byKey.values()].map(({ _dub, _sub, ...movie }) => {
    for (const [iso, slots] of Object.entries(movie.showtimes)) {
      movie.showtimes[iso] = slots
        .map((s) => {
          const k = `${iso} ${s.time} ${s.hall}`;
          if (_dub.has(k)) return { ...s, hall: `${s.hall} (Μεταγλ.)`.trim() };
          if (_dub.size && _sub.has(k)) return { ...s, hall: `${s.hall} (Υποτ.)`.trim() };
          return s;
        })
        .sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));
    }
    return movie;
  });
}
