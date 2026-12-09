import { command, readKey, storeConfigured } from './hotStore.js';
import { timeSortKey } from './dates.js';
import { titleKey } from './flix.js';

// Πρόγραμμα από το more.com. Η Vercel δεν μπορεί να διαβάσει το more.com (μπλοκάρει τους servers),
// οπότε ένα μικρό script στον υπολογιστή του Γιάννη (scripts/more-sync) ανοίγει τις σελίδες των
// κινηματογράφων δύο φορές τη μέρα και στέλνει τις γραμμές τους στο /api/more-import.
// Εδώ τις κρατάμε (Upstash) και τις κάνουμε ταινίες. Στο πρόγραμμα συμπληρώνουν ΜΟΝΟ τις μέρες
// που δεν έχουν ούτε το thessalonikiguide ούτε το flix (συνήθως η επόμενη εβδομάδα από Πέμπτη).

const KEY = 'cinema-skg:more';
// Αν το script σταματήσει να στέλνει (π.χ. ο υπολογιστής είναι κλειστός μέρες), δεν δείχνουμε παλιά δεδομένα.
const MAX_AGE_DAYS = 4;

// Οι σελίδες more.com που διαβάζει το script. Όσες δεν έχουν προβολές (π.χ. Κολοσσαίον, που πουλάει
// μόνο τηλεφωνικά) απλώς δεν φέρνουν τίποτα· αν αρχίσουν να ανεβάζουν πρόγραμμα, θα μπει αυτόματα.
export const MORE_PAGES = {
  BAKOURA: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-bakoura/',
  MAKEDONIKON: 'https://www.more.com/gr-el/tickets/cinema/festival/kinimatografos-makedonikon/',
  OLYMPION: 'https://www.more.com/gr-el/venues/filmfestival/',
  KOLOSSAION: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-kolossaion/',
  APOLLON: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/apollon/',
};

// ---------- αποθήκευση ----------

// { fetchedAt, cinemas: { BAKOURA: { fetchedAt, rows: [{ date, time, title, venue }] } } }
export async function saveMoreImport(pages, fetchedAt) {
  const raw = await command(['GET', KEY]);
  const stored = raw ? JSON.parse(raw) : { cinemas: {} };
  for (const { cinemaId, rows } of pages) stored.cinemas[cinemaId] = { fetchedAt, rows };
  stored.fetchedAt = fetchedAt;
  await command(['SET', KEY, JSON.stringify(stored)]);
  return stored;
}

export const MORE_TAG = 'more-import';

export async function loadMoreImport() {
  if (!storeConfigured()) return null;
  try {
    const raw = await readKey(KEY, MORE_TAG);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error('more.com: αποτυχία ανάγνωσης από Upstash:', error.message);
    return null;
  }
}

// ---------- ανάλυση γραμμών ----------

function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// "Τετ, 9/12" / "Τετ 9/12" -> "2026-12-09" (το έτος από τη σημερινή μέρα· Δεκέμβριος -> Ιανουάριος σωστά).
export function moreDateToIso(text, todayIso) {
  const m = String(text).match(/(\d{1,2})\/(\d{1,2})/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const [ty, tm] = todayIso.split('-').map(Number);
  let year = ty;
  if (month < tm - 6) year += 1; // π.χ. σήμερα Δεκέμβριος, γραμμή Ιανουαρίου
  if (month > tm + 6) year -= 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// "17:45" / "Τρ. προς Τετ. 00:01" -> "17:45" / "00:01". "Κάρτα 3 Προβολών" -> null (πακέτο, όχι προβολή).
export function moreTime(text) {
  const m = String(text).match(/(\d{1,2}):(\d{2})\s*$/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

// "Cinema Βακούρα - Αίθουσα 1 - Θεσσαλονίκη" -> "Αίθουσα 1"
// "Olympion - Thessaloniki" -> "Ολύμπιον", "Pavlos Zannas - Thessaloniki" -> "Παύλος Ζάννας"
export function moreHall(venue) {
  const text = String(venue || '');
  if (/zannas|ζάννα/i.test(text)) return 'Παύλος Ζάννας';
  if (/olympion|ολύμπιον/i.test(text)) return 'Ολύμπιον';
  const m = text.match(/Αίθουσα\s*\d+/i);
  return m ? m[0] : null;
}

// Η σελίδα του Φεστιβάλ στο more.com έχει και άλλους χώρους (π.χ. λιμάνι): κρατάμε μόνο Ολύμπιον/Ζάννας.
const venueBelongs = (cinemaId, venue) => cinemaId !== 'OLYMPION' || /olympion|zannas|ολύμπιον|ζάννα/i.test(String(venue || ''));

const CREDIT = /\s+(?:του|της|των)\s+[^|()]+$/u; // " του Tony Gilroy", " της Beth de Araújo"
const isLatin = (s) => /[A-Za-z]/.test(s) && !/[Ͱ-Ͽ]/.test(s);

// Καθαρίζει τον τίτλο του more.com. Επιστρέφει { title, year, dubbed, candidates }:
//   "Βεεμώθ! | Behemoth! του Tony Gilroy"     -> "Βεεμώθ! (Behemoth!)"
//   "Αστερίξ: … (μεταγλ.)"                     -> dubbed
//   "Dune: Μέρος Πρώτο | Dune: Part One (2021)" -> year 2021
//   "Rose του Markus Schleinzer"               -> "Rose"
// Το " του …" στο τέλος ενός ελληνικού τίτλου μπορεί να είναι σκηνοθέτης ("Οβολός του Κώστα Χαραλάμπους")
// ή μέρος του τίτλου ("Τα Κάλαντα του Σκρουτζ"). Γι' αυτό δίνουμε και candidates: ο τίτλος με και χωρίς
// αυτό το κομμάτι, και διαλέγουμε όποιον ταιριάζει με ταινία που ήδη ξέρουμε (βλ. moreMovies).
export function parseMoreTitle(raw) {
  let text = String(raw)
    .replace(/[\u{1F000}-\u{1FFFF}☀-➿️]/gu, '') // emoji (🎄)
    .replace(/\s+-\s+Πρεμιέρα\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  const dubbed = /\(μεταγλ\.?\)/i.test(text);
  text = text.replace(/\s*\(μεταγλ\.?\)/gi, '').trim();

  const yearMatch = text.match(/\((\d{4})\)/);
  const year = yearMatch ? Number(yearMatch[1]) : null;

  const parts = text.split(/\s+\|\s+/);
  let greek = parts[0];
  let original = parts.length > 1 ? parts.slice(1).join(' | ') : null;

  // Ο σκηνοθέτης είναι πάντα στο τέλος. Στο λατινικό κομμάτι (ή μετά το έτος) τον βγάζουμε πάντα.
  const stripYear = (s) => s.replace(/\s*\(\d{4}\)/, '').trim();
  if (original) {
    original = stripYear(original.replace(CREDIT, ''));
    greek = stripYear(greek);
    const alternatives = [greek];
    const title = original && original !== greek ? `${greek} (${original})` : greek;
    return { title, year, dubbed, originalTitle: original || null, candidates: alternatives };
  }

  if (year) greek = greek.replace(/\(\d{4}\)\s*(?:του|της|των)\s+.+$/u, `(${year})`);
  const withoutCredit = greek.replace(CREDIT, '').trim();
  // Λατινικός τίτλος + λατινικός ή ελληνικός σκηνοθέτης: το "του …" δεν είναι ποτέ μέρος του τίτλου.
  const latinTitle = isLatin(withoutCredit.replace(/\(\d{4}\)/, ''));
  const full = stripYear(greek);
  const short = stripYear(withoutCredit);
  // Χωρίς ταινία που να ταιριάζει: "του" + δύο ή περισσότερα ονόματα με κεφαλαίο = σκηνοθέτης
  // ("του Κώστα Χαραλάμπους"), μία λέξη = μέρος του τίτλου ("του Σκρουτζ").
  const credit = greek.slice(withoutCredit.length).trim().split(/\s+/).slice(1);
  const looksLikeName = credit.length >= 2 && credit.every((w) => /^\p{Lu}/u.test(w) || /^(de|di|da|van|von|del|la|le)$/i.test(w));
  return {
    title: latinTitle || looksLikeName ? short : full,
    year,
    dubbed,
    originalTitle: latinTitle ? short : null,
    candidates: latinTitle ? [short] : [full, short].filter((v, i, a) => v && a.indexOf(v) === i),
  };
}

// Οι γραμμές ενός κινηματογράφου -> ταινίες (ίδια μορφή με του thessalonikiguide/flix).
// knownTitles: τίτλοι που ξέρουμε ήδη (από όλους τους κινηματογράφους), για να ταιριάξει η ίδια ταινία.
export function moreMovies(rows, cinema, todayIso, knownTitles = []) {
  const known = new Map(knownTitles.map((t) => [titleKey(t), t]));
  const films = new Map();
  for (const row of rows || []) {
    const time = moreTime(row.time);
    let iso = moreDateToIso(row.date, todayIso);
    if (!time || !iso || !row.title || !venueBelongs(cinema.id, row.venue)) continue;
    // Μεταμεσονύχτιες (π.χ. "Τρ. προς Τετ. 00:01" με ημερομηνία Τετάρτη): ανήκουν στη βραδιά της Τρίτης.
    if (Number(time.slice(0, 2)) < 5) iso = addDays(iso, -1);
    if (iso < todayIso) continue;

    const parsed = parseMoreTitle(row.title);
    const match = parsed.candidates.map((c) => known.get(titleKey(c))).find(Boolean);
    let title = match || parsed.title;
    if (parsed.dubbed && !/μεταγλ/i.test(title)) title = `${title} μεταγλ.`;

    const key = titleKey(title) + (parsed.dubbed ? '|dub' : '');
    if (!films.has(key)) {
      films.set(key, {
        id: `${cinema.id}:${title}`,
        cinemaId: cinema.id,
        cinema: cinema.name,
        ticketsUrl: cinema.tickets,
        title,
        originalTitle: parsed.originalTitle,
        ...(parsed.year ? { year: parsed.year } : {}),
        image: null,
        youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} trailer ελληνικα`)}`,
        showtimes: {},
      });
    }
    const hall = moreHall(row.venue);
    const slots = (films.get(key).showtimes[iso] ||= []);
    if (!slots.some((s) => s.time === time && s.hall === hall)) slots.push({ time, hall });
  }
  const movies = [...films.values()];
  for (const m of movies) {
    for (const iso of Object.keys(m.showtimes)) m.showtimes[iso].sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));
  }
  return movies;
}

// Τα δεδομένα ενός κινηματογράφου, αν είναι αρκετά πρόσφατα.
export function moreRowsFor(stored, cinemaId, now = Date.now()) {
  const entry = stored?.cinemas?.[cinemaId];
  if (!entry?.rows?.length) return null;
  if (now - Date.parse(entry.fetchedAt) > MAX_AGE_DAYS * 864e5) return null;
  return entry;
}
