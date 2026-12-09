import * as cheerio from 'cheerio';
import { CINEMAS } from './cinemas.js';
import { dayLabelToIso, normalizeTime, timeSortKey, todayInAthens } from './dates.js';
import { getFilmfestivalMovies } from './filmfestival.js';
import { attachTmdb } from './tmdb.js';
import { specialMovies } from './specialScreenings.js';
import { fillMissingDays, flixMovies, flixUrl, parseFlixPage, pickFlixWeek } from './flix.js';
import { loadMoreImport, moreMovies, moreRowsFor } from './more.js';
import { fetchOfficial, looseKey, officialMovies } from './official.js';

// Πόσο συχνά ξαναδιαβάζουμε το πρόγραμμα από την πηγή (δευτερόλεπτα).
export const SCHEDULE_REVALIDATE = 3600;

// Μόνο αν ο τίτλος είναι ΟΛΟΣ κεφαλαίος τον κάνουμε "Title Case".
// Οι τίτλοι της πηγής είναι συνήθως ήδη σωστοί και δεν τους αγγίζουμε.
function tidyTitle(raw) {
  const title = raw.replace(/\s+/g, ' ').trim();
  if (title !== title.toUpperCase()) return title;
  return title
    .toLowerCase()
    .replace(/(^|[\s(])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());
}

// Διαβάζει τη σελίδα ενός κινηματογράφου και επιστρέφει τις ταινίες του.
// Κάθε ταινία έχει showtimes: { "2026-11-12": [{ time: "17:30", hall: "Αίθουσα 1" }, ...] }
export function parseCinemaPage(html, cinema, todayIso = todayInAthens()) {
  const $ = cheerio.load(html);
  const movies = [];

  $('article').each((_, article) => {
    const rawTitle = $(article).find('h3[itemprop="name"] a').first().text();
    if (!rawTitle.trim()) return;
    const title = tidyTitle(rawTitle);

    const img = $(article).find('img.wp-post-image').first();
    let image = img.attr('data-lazy-src') || img.attr('src') || $(article).find('img').first().attr('src') || null;
    // Η πηγή δίνει μικρό thumbnail (π.χ. -120x180.jpg). Ζητάμε την κανονική εικόνα.
    if (image) image = image.replace(/-\d+x\d+\.(jpe?g|png|webp)$/i, '.$1');

    const showtimes = {};

    // Μια ταινία μπορεί να έχει πολλούς πίνακες (έναν ανά αίθουσα). Τους διαβάζουμε όλους.
    $(article).find('table.python-table').each((_, table) => {
      const hall = $(table).find('td[colspan]').first().text().trim() || null;
      const days = $(table).find('tr.fw-700 td').map((_, td) => $(td).text().trim()).get();
      const timesRow = $(table).find('tr').last();

      timesRow.find('td').each((idx, td) => {
        const iso = days[idx] ? dayLabelToIso(days[idx], todayIso) : null;
        if (!iso) return;
        // Κάθε κελί έχει μία γραμμή ανά "slot" ("–" όταν δεν υπάρχει προβολή).
        // Κρατάμε ΟΛΕΣ τις ώρες, όχι μόνο την πρώτη.
        const text = ($(td).html() || '').replace(/<[^>]+>/g, '\n');
        const times = (text.match(/\d{1,2}[:.]\d{2}/g) || []).map(normalizeTime).filter(Boolean);
        for (const time of times) {
          (showtimes[iso] ||= []).push({ time, hall });
        }
      });
    });

    for (const iso of Object.keys(showtimes)) {
      showtimes[iso].sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time));
    }
    if (Object.keys(showtimes).length === 0) return;

    movies.push({
      id: `${cinema.id}:${title}`,
      cinemaId: cinema.id,
      cinema: cinema.name,
      ticketsUrl: cinema.tickets,
      title,
      image,
      youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} trailer ελληνικα`)}`,
      showtimes,
    });
  });

  return movies;
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    next: { revalidate: SCHEDULE_REVALIDATE },
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CinemaSKG/1.0; +https://cinema-skg.vercel.app)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

const daysOf = (movies) => [...new Set(movies.flatMap((m) => Object.keys(m.showtimes)))].sort();

async function fetchCinema(cinema, todayIso) {
  if (cinema.type === 'filmfestival') {
    try {
      const movies = await getFilmfestivalMovies(cinema, todayIso, fetchHtml);
      return { ok: true, movies, sources: { filmfestival: daysOf(movies) } };
    } catch (error) {
      console.error(`Αποτυχία για ${cinema.id}:`, error.message);
      return { ok: false, movies: [], sources: {} };
    }
  }

  // thessalonikiguide + (όπου υπάρχει) flix.gr + (multiplex) επίσημο site, παράλληλα.
  const [guide, flix, official] = await Promise.allSettled([
    fetchHtml(cinema.source).then((html) => parseCinemaPage(html, cinema, todayIso)),
    cinema.flix ? fetchHtml(flixUrl(cinema.flix)).then(parseFlixPage) : Promise.resolve(null),
    cinema.official ? fetchOfficial(cinema, todayIso) : Promise.resolve(null),
  ]);
  if (guide.status === 'rejected') console.error(`Αποτυχία thessalonikiguide για ${cinema.id}:`, guide.reason?.message);
  if (flix.status === 'rejected') console.error(`Αποτυχία flix για ${cinema.id}:`, flix.reason?.message);
  if (official.status === 'rejected') console.error(`Αποτυχία επίσημου site για ${cinema.id}:`, official.reason?.message);
  const officialRaw = official.status === 'fulfilled' && official.value?.length ? official.value : null;

  const guideMovies = guide.status === 'fulfilled' ? guide.value : [];
  const films = flix.status === 'fulfilled' ? flix.value : null;
  const sources = { thessalonikiguide: daysOf(guideMovies) };

  let movies = guideMovies;
  if (films?.length) {
    // Ποια εβδομάδα (Πέμπτη–Τετάρτη) δείχνει το flix; Αν δεν είμαστε σίγουροι, δεν το χρησιμοποιούμε.
    const thursday = pickFlixWeek(films, guideMovies, todayIso);
    const extra = thursday ? flixMovies(films, cinema, thursday) : [];
    movies = fillMissingDays(guideMovies, extra);
    sources.flix = { week: thursday, days: daysOf(extra) };
  }

  // ok: τουλάχιστον μία πηγή απάντησε (για το "μην αδειάσεις τη σελίδα αν πέσουν όλες").
  return { ok: guide.status === 'fulfilled' || films !== null || Boolean(officialRaw), movies, sources, officialRaw };
}

// Multiplex: το επίσημο site είναι η κύρια πηγή· thessalonikiguide/flix μόνο για μέρες που δεν έχει.
// knownTitles: τίτλοι των άλλων πηγών, για να έχει η ίδια ταινία τον ίδιο τίτλο παντού.
function addOfficial(result, cinema, knownTitles, otherOfficial) {
  if (!result.officialRaw) return result;
  const primary = officialMovies(result.officialRaw, cinema, knownTitles, otherOfficial);
  const movies = fillMissingDays(primary, result.movies);
  const { officialRaw, ...rest } = result;
  return { ...rest, ok: true, movies, sources: { ...result.sources, official: daysOf(primary) } };
}

// more.com (από το script στον υπολογιστή, βλ. lib/more.js): συμπληρώνει μόνο μέρες που λείπουν.
function addMore(result, cinema, stored, todayIso, knownTitles) {
  const entry = moreRowsFor(stored, cinema.id);
  if (!entry) return result;
  const extra = moreMovies(entry.rows, cinema, todayIso, knownTitles);
  const before = new Set(daysOf(result.movies));
  const movies = fillMissingDays(result.movies, extra);
  const added = daysOf(movies).filter((d) => !before.has(d));
  return { ...result, ok: true, movies, sources: { ...result.sources, more: { fetchedAt: entry.fetchedAt, days: added } } };
}

// Η ίδια ταινία σε πολλά multiplex: ένας τίτλος παντού, ο καλύτερος που βρέθηκε (με πεζά, με
// πρωτότυπο τίτλο σε παρένθεση). Αλλάζουν μόνο οι τίτλοι που ήρθαν από επίσημα sites.
const titleScore = (t) => (/\p{Ll}/u.test(t.replace(/\([^)]*\)/g, '')) ? 4 : 0) + (t.includes('(') ? 2 : 0) + t.length / 1000;
function unifyOfficialTitles(results) {
  const best = new Map();
  for (const r of results) {
    for (const m of r.movies) {
      const k = looseKey(m.title);
      const cur = best.get(k);
      if (!cur || titleScore(m.title) > titleScore(cur.title)) best.set(k, { title: m.title, originalTitle: m.originalTitle });
    }
  }
  return results.map((r) => {
    if (!r.sources?.official) return r;
    return {
      ...r,
      movies: r.movies.map((m) => {
        const b = best.get(looseKey(m.title));
        return b && b.title !== m.title ? { ...m, title: b.title, originalTitle: m.originalTitle || b.originalTitle || null } : m;
      }),
    };
  });
}

// Όλο το πρόγραμμα: ταινίες + λίστα ημερών. Οι 8 σελίδες διαβάζονται παράλληλα.
export async function getSchedule() {
  const todayIso = todayInAthens();
  const [fetched, stored] = await Promise.all([Promise.all(CINEMAS.map((c) => fetchCinema(c, todayIso))), loadMoreImport()]);
  // Οι τίτλοι όλων των κινηματογράφων, για να αναγνωρίζεται η ίδια ταινία στο more.com.
  const knownTitles = fetched.flatMap((r) => r.movies.map((m) => m.title));
  const officialTitles = fetched.flatMap((r) => (r.officialRaw || []).map((f) => f.title));
  const merged = CINEMAS.map((c, i) => addOfficial(fetched[i], c, knownTitles, officialTitles));
  const results = unifyOfficialTitles(CINEMAS.map((c, i) => addMore(merged[i], c, stored, todayIso, knownTitles)));
  // Αφίσες υψηλής ανάλυσης από το TMDB (οι αφίσες των πηγών είναι μικρές).
  // + οι ειδικές προβολές (π.χ. δωρεάν) από το data/specialScreenings.js.
  // Αν μια πηγή δείχνει κι αυτή μια ειδική προβολή (ίδιος κινηματογράφος, μέρα και ώρα), κρατάμε μόνο
  // τη δική μας (με το ΔΩΡΕΑΝ, τη σειρά και τη σημείωση) — αλλιώς βγαίνει δύο φορές.
  const specials = specialMovies(todayIso);
  const specialSlots = new Set(
    specials.flatMap((m) => Object.entries(m.showtimes).flatMap(([d, slots]) => slots.map((s) => `${m.cinemaId}|${d}|${s.time}`)))
  );
  const sourceMovies = results
    .flatMap((r) => r.movies)
    .map((m) => {
      const showtimes = {};
      for (const [d, slots] of Object.entries(m.showtimes)) {
        const kept = slots.filter((s) => !specialSlots.has(`${m.cinemaId}|${d}|${s.time}`));
        if (kept.length) showtimes[d] = kept;
      }
      return { ...m, showtimes };
    })
    .filter((m) => Object.keys(m.showtimes).length);
  const movies = await attachTmdb([...sourceMovies, ...specials]);

  // Αν ΟΛΕΣ οι σελίδες απέτυχαν (π.χ. η πηγή είναι down), ρίχνουμε error ώστε η Vercel
  // να συνεχίσει να σερβίρει το προηγούμενο καλό πρόγραμμα αντί για άδεια σελίδα.
  // Στο build δεν το κάνουμε, για να μη σπάει το deploy.
  if (results.every((r) => !r.ok) && process.env.NEXT_PHASE !== 'phase-production-build') {
    throw new Error('Δεν ήταν δυνατή η ανάγνωση κανενός κινηματογράφου');
  }

  const days = daysOf(movies);
  // Ποια πηγή έφερε ποιες μέρες, ανά κινηματογράφο (φαίνεται στο /api/movies).
  const sources = Object.fromEntries(CINEMAS.map((c, i) => [c.id, results[i].sources]));

  return { movies, days, todayIso, sources, updatedAt: new Date().toISOString() };
}
