import { POSTER_OVERRIDES, TMDB_OVERRIDES } from './tmdbOverrides.js';

// Κοινές συναρτήσεις για το TMDB (χρησιμοποιούνται από το /api/tmdb και από το πρόγραμμα).
// Το κλειδί ορίζεται ως Environment Variable TMDB_API_KEY (Vercel → Settings → Environment Variables).

const TMDB = 'https://api.themoviedb.org/3';
export const ONE_DAY = 60 * 60 * 24;
export const tmdbConfigured = () => Boolean(process.env.TMDB_API_KEY);

export const posterUrl = (path, size = 'w500') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : null);

// Η αφίσα μιας ταινίας, με τις χειροκίνητες διορθώσεις του POSTER_OVERRIDES.
export const posterPathFor = (id, path) => POSTER_OVERRIDES[id] || path || null;

export async function tmdb(path, params = {}) {
  const query = new URLSearchParams({ api_key: process.env.TMDB_API_KEY, ...params });
  const res = await fetch(`${TMDB}${path}?${query}`, {
    next: { revalidate: ONE_DAY },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return res.json();
}

const plain = (s) => String(s).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const OVERRIDES = new Map(Object.entries(TMDB_OVERRIDES).map(([title, id]) => [plain(title), id]));

// Καθαρίζει έναν τίτλο για αναζήτηση, χωρίς να "κόβει" γράμματα μέσα σε λέξεις.
function cleanPart(text) {
  return text
    .replace(/\b(GR|SUB|ENG)\b/gi, '')
    .replace(/(^|\s)(μεταγλ|μεταγλωττισμένη|υποτ|υποτιτλισμένη)\.?(?=\s|$)/giu, ' ')
    .split(/\s[-–—/|]\s/)[0] // μόνο διαχωριστικό με κενά γύρω του, όχι ενωτικό μέσα σε λέξη
    .replace(/\s+/g, ' ')
    .trim();
}

// Επώνυμο σκηνοθέτη χωρίς τόνους/κεφαλαία, για σύγκριση ("Andrey Zvyagintsev" ~ "Andrei Zvyagintsev").
const surname = (name) => plain(name).replace(/[^A-ZΑ-Ω\s-]/g, '').split(/\s+/).filter(Boolean).pop() || '';

async function directorsOf(movieId) {
  const credits = await tmdb(`/movie/${movieId}/credits`);
  return (credits.crew || []).filter((c) => c.job === 'Director').map((c) => c.name);
}

// Όλα τα ονόματα μιας ταινίας από τον τίτλο του προγράμματος:
// "Ένας Γιος (A Son / Un hijo)" -> ["A Son", "Un hijo", "Ένας Γιος"]
export function titleNames(title, originalTitle) {
  const parts = [];
  const paren = title.replace(/\s*(μεταγλ|υποτ)[^\s)]*\.?\s*$/iu, '').match(/\(([^)]+)\)\s*$/);
  if (paren) parts.push(...paren[1].split(/\s*[/|]\s*/));
  if (originalTitle) parts.push(...originalTitle.split(/\s*[/|]\s*/));
  parts.push(title.replace(/\([^)]*\)/g, ' '));
  return [...new Set(parts.map(cleanPart).filter((p) => p.length > 1))];
}

// Χωρίς σκηνοθέτη για έλεγχο: από ΟΛΕΣ τις αναζητήσεις κρατάμε τα αποτελέσματα των οποίων ο τίτλος
// (ελληνικός ή πρωτότυπος) είναι ΑΚΡΙΒΩΣ ένα από τα ονόματα της ταινίας. Προτιμάμε όποιο ταιριάζει
// με τα περισσότερα ονόματα και μετά το πιο πρόσφατο (οι κινηματογράφοι παίζουν κυρίως καινούργιες
// ταινίες). Αν δεν υπάρχει κανένα, το πρώτο αποτέλεσμα της πρώτης αναζήτησης, όπως πριν.
// (π.χ. "Μινώταυρος (Minotaur)": το "MINOTAUR" του 2024 ταιριάζει μόνο στο αγγλικό, ενώ ο
// "Μινώταυρος" του 2026 βρίσκεται με την ελληνική αναζήτηση και είναι πιο πρόσφατος.)
function pickResult(searches, names, year = null) {
  const wanted = new Set(names.map(plain));
  const maxDate = `${new Date().getUTCFullYear() + 1}-12-31`;
  const candidates = new Map();
  for (const { results } of searches) {
    for (const r of results) {
      if (candidates.has(r.id) || !r.release_date || r.release_date > maxDate) continue;
      const matches = new Set([plain(r.title || ''), plain(r.original_title || '')].filter((t) => wanted.has(t))).size;
      // Γνωστό έτος (π.χ. επανέκδοση "Anastasia (1997)" από το more.com): μετράει σαν επιπλέον ταίριασμα.
      const sameYear = year && r.release_date.startsWith(String(year)) ? 1 : 0;
      if (matches) candidates.set(r.id, { r, matches: matches + sameYear });
    }
  }
  const best = [...candidates.values()].sort((a, b) => b.matches - a.matches || b.r.release_date.localeCompare(a.r.release_date))[0];
  return best?.r ?? searches[0]?.results[0] ?? null;
}

// Βρίσκει την ταινία στο TMDB. Επιστρέφει { id, posterPath } ή null.
//  1) χειροκίνητη διόρθωση (lib/tmdbOverrides.js)
//  2) αν ξέρουμε σκηνοθέτη (π.χ. από το Φεστιβάλ): η ταινία των αποτελεσμάτων που έχει αυτόν τον σκηνοθέτη
//  3) αλλιώς αναζήτηση τίτλου (πρώτα ο πρωτότυπος/αγγλικός, μετά ο ελληνικός)
export async function findMovie(title, { originalTitle, director, tmdbId, year } = {}) {
  // Γνωστό tmdbId (π.χ. από τις ειδικές προβολές) ή χειροκίνητη διόρθωση: χωρίς αναζήτηση.
  const override = tmdbId ?? OVERRIDES.get(plain(title)) ?? (originalTitle ? OVERRIDES.get(plain(originalTitle)) : undefined);
  if (override) {
    const details = await tmdb(`/movie/${override}`, { language: 'el-GR' });
    return { id: override, greekTitle: details.title || null, posterPath: posterPathFor(override, details.poster_path) };
  }

  // Ψάχνουμε με κάθε όνομα (π.χ. "A Son", "Un hijo", "Ένας Γιος"), το πολύ 4 αναζητήσεις.
  // Οι απαντήσεις του TMDB κρατιούνται 1 μέρα, οπότε δεν επαναλαμβάνονται σε κάθε ανανέωση.
  const names = titleNames(title, originalTitle);
  const searches = [];
  for (const query of names.slice(0, 4)) {
    const data = await tmdb('/search/movie', { query, include_adult: 'false', language: 'el-GR' });
    const results = data.results || [];
    if (results.length) searches.push({ query, results });
  }

  if (director) {
    const wanted = surname(director);
    const checked = new Set();
    for (const { results } of searches) {
      for (const candidate of results.slice(0, 6)) {
        if (checked.has(candidate.id)) continue;
        checked.add(candidate.id);
        try {
          if ((await directorsOf(candidate.id)).some((name) => surname(name) === wanted)) {
            return { id: candidate.id, greekTitle: candidate.title || null, posterPath: posterPathFor(candidate.id, candidate.poster_path) };
          }
        } catch {
          // αγνοούμε: δοκιμάζουμε το επόμενο
        }
      }
    }
  }

  const hit = pickResult(searches, names, year);
  return hit ? { id: hit.id, greekTitle: hit.title || null, posterPath: posterPathFor(hit.id, hit.poster_path) } : null;
}

// Τίτλοι μόνο με κεφαλαία (τα επίσημα sites των multiplex: "ΕΤΟΣ ΜΗΔΕΝ: H ΓΕΝΝΗΣΗ ΤΟΥ ΧΡΙΣΤΟΥ") δεν έχουν
// τόνους· τότε δείχνουμε τον ελληνικό τίτλο του TMDB (+ τον πρωτότυπο σε παρένθεση, όπως οι άλλες πηγές).
function betterTitle(m, hit) {
  const greekPart = m.title.replace(/\([^)]*\)/g, '').trim();
  if (/\p{Ll}/u.test(greekPart) || !hit.greekTitle || !/[Α-Ωα-ω]/.test(hit.greekTitle)) return m.title;
  const original = m.originalTitle && /[A-Za-z]/.test(m.originalTitle) && plain(m.originalTitle) !== plain(hit.greekTitle) ? m.originalTitle : null;
  return original ? `${hit.greekTitle} (${original})` : hit.greekTitle;
}

// Προσθέτει σε κάθε ταινία του προγράμματος tmdbId και αφίσα TMDB (αν βρεθεί).
// Κάθε ταινία ψάχνεται μία φορά και το αποτέλεσμα κρατιέται για 1 μέρα.
export async function attachTmdb(movies) {
  if (!tmdbConfigured()) return movies;
  const keyOf = (m) => [m.title, m.originalTitle || '', m.director || '', m.tmdbId || '', m.year || ''].join('|');
  const unique = new Map(movies.map((m) => [keyOf(m), m]));
  const found = new Map(
    await Promise.all(
      [...unique].map(async ([key, m]) => {
        try {
          return [key, await findMovie(m.title, { originalTitle: m.originalTitle, director: m.director, tmdbId: m.tmdbId, year: m.year })];
        } catch (error) {
          console.error(`TMDB: αποτυχία για "${m.title}":`, error.message);
          return [key, null];
        }
      })
    )
  );
  return movies.map((m) => {
    const hit = found.get(keyOf(m));
    if (!hit) return m;
    return { ...m, title: betterTitle(m, hit), tmdbId: hit.id, poster: posterUrl(hit.posterPath), posterThumb: posterUrl(hit.posterPath, 'w185') };
  });
}

// Αντιστοίχιση ταινίας του filmy.gr με το TMDB: πρώτα πρωτότυπος τίτλος + έτος (πιο ακριβές),
// μετά χωρίς έτος, μετά ελληνικός τίτλος. Επιστρέφει { id, title, year, posterPath } ή null.
export async function matchFilm({ originalTitle, greekTitle, year }) {
  const attempts = [];
  if (originalTitle && year) attempts.push({ query: originalTitle, year: String(year) });
  if (originalTitle) attempts.push({ query: originalTitle });
  if (greekTitle && greekTitle !== originalTitle) attempts.push({ query: greekTitle });

  for (const attempt of attempts) {
    const data = await tmdb('/search/movie', { include_adult: 'false', language: 'el-GR', ...attempt });
    const first = data.results?.[0];
    if (first) {
      return {
        id: first.id,
        title: first.title || first.original_title,
        year: first.release_date ? Number(first.release_date.slice(0, 4)) : null,
        posterPath: posterPathFor(first.id, first.poster_path),
      };
    }
  }
  return null;
}

// Στοιχεία ταινίας με γνωστό id (για τις χειροκίνητες διορθώσεις στο admin).
export async function movieById(id) {
  const d = await tmdb(`/movie/${id}`, { language: 'el-GR' });
  return {
    id: Number(id),
    title: d.title || d.original_title,
    year: d.release_date ? Number(d.release_date.slice(0, 4)) : null,
    posterPath: posterPathFor(Number(id), d.poster_path),
  };
}

// Για κάθε ταινία: η χειροκίνητη διόρθωση (αν υπάρχει) αλλιώς η αυτόματη αντιστοίχιση.
// Οι αναζητήσεις κρατιούνται 1 μέρα, οπότε το TMDB δεν "βομβαρδίζεται".
export async function resolveFilms(films, overrides = {}) {
  if (!tmdbConfigured()) return new Map();
  const entries = await Promise.all(
    films.map(async (film) => {
      try {
        const forcedId = overrides[film.key];
        return [film.key, forcedId ? await movieById(forcedId) : await matchFilm(film)];
      } catch (error) {
        console.error(`TMDB: αποτυχία για "${film.originalTitle}":`, error.message);
        return [film.key, null];
      }
    })
  );
  return new Map(entries);
}
