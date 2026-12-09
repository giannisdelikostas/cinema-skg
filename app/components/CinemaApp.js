'use client';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import ComingSoon from './ComingSoon';
import WeekSlider from './WeekSlider';
import { CINEMAS, cinemaById, cinemaPath, formatPhone, mapsUrl, offersOn, telUrl } from '@/lib/cinemas';
import { athensNowKey, isoToFullDayLabel, isoToShortDate, timeSortKey, todayInAthens } from '@/lib/dates';
import { filmKey, filmPath, movieKey, sharePath, slug } from '@/lib/films';
import { hallInfo, multiHallCinemas } from '@/lib/halls';
import ProjectorBeam from './ProjectorBeam';

const subscribeNoop = () => () => {};
// Ενημέρωση της "τρέχουσας ώρας" κάθε 30", για να γκριζάρουν οι προβολές που ξεκίνησαν.
const subscribeMinute = (callback) => {
  const id = setInterval(callback, 30000);
  return () => clearInterval(id);
};
const ALL = 'ALL';

const logoFor = (cinemaId) => CINEMAS.find((c) => c.id === cinemaId)?.logo || '';
const nameFor = (cinemaId) => CINEMAS.find((c) => c.id === cinemaId)?.name || '';
// Στο "Όλοι": οι προβολές του Ολύμπιον που γίνονται όλες στην αίθουσα Παύλος Ζάννας γράφουν "Π. ΖΑΝΝΑΣ".
const cinemaBadge = (m, slots) =>
  slots.length && slots.every((s) => hallInfo(s.hall).name === 'Π. Ζάννας') ? 'Π. ΖΑΝΝΑΣ' : m.cinema;

// Οι ταινίες ενός κινηματογράφου (ή όλων) για μια μέρα, ταξινομημένες κατά την πρώτη προβολή.
const moviesFor = (movies, tab, day) =>
  movies
    .filter((m) => (tab === ALL || m.cinemaId === tab) && m.showtimes[day])
    .sort(
      (a, b) =>
        timeSortKey(a.showtimes[day][0].time) - timeSortKey(b.showtimes[day][0].time) ||
        a.title.localeCompare(b.title, 'el')
    );

// ---------- Σύνδεσμοι για κοινοποίηση ----------
// Η διεύθυνση της σελίδας κρατάει τι βλέπει ο χρήστης, π.χ.
//   /?day=2026-12-07&cinema=bakoura&movie=bakoura-rose
//   /?soon=avengers-doomsday
// ώστε όποιος ανοίξει το link να δει την ίδια μέρα, τον ίδιο κινηματογράφο και την ίδια ταινία.
// Η σειρά "Νέες ταινίες αυτή την εβδομάδα" είναι κρυμμένη προς το παρόν (μένει μόνο το σήμα ΝΕΑ
// στις αφίσες). Για να ξαναεμφανιστεί: true.
const SHOW_NEW_THIS_WEEK = false;
const soonKey = (m) => slug(m.title);
const URL_PARAMS = ['day', 'cinema', 'movie', 'soon'];
// Η διεύθυνση όπως ήταν όταν άνοιξε η σελίδα (μετά την αλλάζουμε εμείς).
let initialSearch = null;
const readInitialSearch = () => (initialSearch ??= window.location.search);
const noSearchOnServer = () => '';

// Το "φως του προβολέα" από το εικονίδιο της εφαρμογής.
// ---------- Multiplex: κρυμμένα από προεπιλογή ----------
// Το site εστιάζει στους κινηματογράφους της πόλης· τα multiplex εμφανίζονται με τον διακόπτη "Multiplex"
// (η επιλογή μένει στη συσκευή) ή όταν ένα link δείχνει σε multiplex.
const MULTIPLEX = new Set(CINEMAS.filter((c) => c.multiplex).map((c) => c.id));
const MULTIPLEX_KEY = 'cinemaskg-show-multiplex';
const MULTIPLEX_EVENT = 'cinemaskg-multiplex';
const subscribeMultiplex = (cb) => {
  window.addEventListener('storage', cb);
  window.addEventListener(MULTIPLEX_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(MULTIPLEX_EVENT, cb);
  };
};
const readMultiplexPref = () => {
  try {
    return localStorage.getItem(MULTIPLEX_KEY) === '1';
  } catch {
    return false;
  }
};
const saveMultiplexPref = (on) => {
  try {
    localStorage.setItem(MULTIPLEX_KEY, on ? '1' : '0');
  } catch {
    // ιδιωτική περιήγηση κ.λπ.: απλώς δεν θυμόμαστε την επιλογή
  }
  window.dispatchEvent(new Event(MULTIPLEX_EVENT));
};

export default function CinemaApp({ movies: allMovies, days, todayIso, hotMovies = [], newFilms = [] }) {
  // Η σελίδα μπορεί να έχει φτιαχτεί πριν από λίγη ώρα (cache). Στον browser
  // ξαναϋπολογίζουμε το "σήμερα", ώστε μετά τα μεσάνυχτα να κρυφτεί η χθεσινή μέρα.
  // (Στο πρώτο render χρησιμοποιείται το todayIso του server, για να μην υπάρχει hydration error.)
  const today = useSyncExternalStore(subscribeNoop, () => todayInAthens(), () => todayIso);

  const visibleDays = useMemo(() => {
    const upcoming = days.filter((d) => d >= today);
    return upcoming.length ? upcoming : days;
  }, [days, today]);

  // Τι ζητάει η διεύθυνση της σελίδας (link κοινοποίησης). Στον server και στο πρώτο render είναι κενό.
  const search = useSyncExternalStore(subscribeNoop, readInitialSearch, noSearchOnServer);
  const multiplexPref = useSyncExternalStore(subscribeMultiplex, readMultiplexPref, () => false);
  const urlWantsMultiplex = useMemo(() => {
    const cinema = new URLSearchParams(search).get('cinema')?.toLowerCase();
    const movie = new URLSearchParams(search).get('movie')?.toLowerCase() ?? '';
    return [...MULTIPLEX].some((id) => id.toLowerCase() === cinema || movie.startsWith(`${id.toLowerCase()}-`));
  }, [search]);
  const showMultiplex = multiplexPref || urlWantsMultiplex;
  // Όλο το υπόλοιπο app δουλεύει με αυτή τη λίστα: χωρίς multiplex όταν ο διακόπτης είναι κλειστός.
  const movies = useMemo(
    () => (showMultiplex ? allMovies : allMovies.filter((m) => !MULTIPLEX.has(m.cinemaId))),
    [allMovies, showMultiplex]
  );
  const fromUrl = useMemo(() => {
    const params = new URLSearchParams(search);
    const cinemaParam = params.get('cinema')?.toLowerCase();
    const tab = CINEMAS.find((c) => c.id.toLowerCase() === cinemaParam)?.id ?? null;
    const movie = params.get('movie');
    let day = visibleDays.includes(params.get('day')) ? params.get('day') : null;
    // Αν η ταινία δεν παίζεται εκείνη τη μέρα (π.χ. παλιό link), πάμε στην επόμενη μέρα που παίζεται.
    if (movie && !moviesFor(movies, tab ?? ALL, day ?? visibleDays[0]).some((m) => movieKey(m) === movie)) {
      day = visibleDays.find((d) => moviesFor(movies, tab ?? ALL, d).some((m) => movieKey(m) === movie)) ?? day;
    }
    return { day, tab, movie, soon: params.get('soon') };
  }, [search, movies, visibleDays]);

  const [pickedDay, setPickedDay] = useState(null);
  const selectedDay = pickedDay && visibleDays.includes(pickedDay) ? pickedDay : fromUrl.day ?? visibleDays[0];

  // Κρύβουμε τους κινηματογράφους που δεν έχουν καθόλου πρόγραμμα (π.χ. θερινά τον χειμώνα).
  const cinemasWithData = useMemo(
    () => CINEMAS.filter((c) => movies.some((m) => m.cinemaId === c.id)),
    [movies]
  );
  // Το tab "ΟΛΑ" (όλοι οι κινηματογράφοι μαζί) είναι το προεπιλεγμένο.
  const [pickedTab, setPickedTab] = useState(null);
  const wantedTab = pickedTab ?? fromUrl.tab ?? ALL;
  const activeTab = !showMultiplex && MULTIPLEX.has(wantedTab) ? ALL : wantedTab;
  const toggleMultiplex = () => {
    if (showMultiplex && MULTIPLEX.has(activeTab)) setPickedTab(ALL);
    saveMultiplexPref(!showMultiplex);
  };
  const isAll = activeTab === ALL;

  const filteredMovies = useMemo(() => moviesFor(movies, activeTab, selectedDay), [movies, activeTab, selectedDay]);

  // Δείχνουμε την αίθουσα μόνο στους κινηματογράφους που έχουν πάνω από μία (π.χ. Βακούρα, Ολύμπιον/Π. Ζάννας).
  // Πάνω στις αφίσες μόνο όταν έχει επιλεγεί ένας κινηματογράφος (στο "Όλοι" δεν χωράει).
  const multiHall = useMemo(() => multiHallCinemas(movies), [movies]);
  const showHalls = !isAll && multiHall.has(activeTab);

  // "Νέες ταινίες αυτή την εβδομάδα" (υπολογίζονται στον server, lib/newFilms.js).
  const newSet = useMemo(() => new Set(newFilms), [newFilms]);
  const isNew = useCallback((m) => newSet.has(filmKey(m.title)), [newSet]);

  // Τρέχουσα ώρα (ανανεώνεται κάθε 30"), για να γκριζάρουν οι προβολές που ξεκίνησαν.
  const nowKey = useSyncExternalStore(subscribeMinute, athensNowKey, () => null);

  const hasShowsOn = (cinemaId) => movies.some((m) => m.cinemaId === cinemaId && m.showtimes[selectedDay]);

  // Αν ο κινηματογράφος δεν παίζει τη μέρα που επιλέχθηκε: ποια είναι η επόμενη μέρα με προβολές;
  const nextDayForTab = useMemo(
    () =>
      visibleDays.find(
        (d) => d > selectedDay && movies.some((m) => (isAll || m.cinemaId === activeTab) && m.showtimes[d])
      ) ?? null,
    [visibleDays, selectedDay, movies, activeTab, isAll]
  );

  // ---------- Modal ----------
  // modal = { kind: 'now' | 'soon', list: [...], index }
  const [modal, setModal] = useState(null);
  const [tmdbInfo, setTmdbInfo] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const requestId = useRef(0);

  const loadTmdb = useCallback(async (item) => {
    // Κάθε αίτημα παίρνει αριθμό. Αν ο χρήστης πατήσει γρήγορα "επόμενο",
    // αγνοούμε τις παλιές απαντήσεις που φτάνουν αργότερα.
    const myId = ++requestId.current;
    setModalLoading(true);
    setTmdbInfo(null);
    let info;
    try {
      const params = new URLSearchParams();
      if (item.tmdbId) params.set('id', item.tmdbId);
      else {
        params.set('title', item.title);
        if (item.originalTitle) params.set('original', item.originalTitle);
        if (item.director) params.set('director', item.director);
      }
      const res = await fetch(`/api/tmdb?${params}`);
      info = res.ok ? await res.json() : { error: true };
    } catch {
      info = { error: true };
    }
    if (myId !== requestId.current) return;
    setTmdbInfo(info);
    setModalLoading(false);
  }, []);

  const openModal = useCallback(
    (kind, list, index, groups = null) => {
      setModal({ kind, list, index, groups });
      loadTmdb(list[index]);
    },
    [loadTmdb]
  );

  const closeModal = useCallback(() => {
    requestId.current++;
    setModal(null);
  }, []);

  const navigateModal = useCallback(
    (direction) => {
      if (!modal) return;
      const { list } = modal;
      const index = (modal.index + direction + list.length) % list.length;
      setModal({ ...modal, index });
      loadTmdb(list[index]);
    },
    [modal, loadTmdb]
  );

  // Esc κλείνει, βελάκια αλλάζουν ταινία.
  useEffect(() => {
    if (!modal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') navigateModal(-1);
      if (e.key === 'ArrowRight') navigateModal(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, closeModal, navigateModal]);

  const openComingSoonModal = (list, index) => openModal('soon', list, index);

  const current = modal ? modal.list[modal.index] : null;
  // Οι κινηματογράφοι όπου παίζεται η ταινία του παραθύρου (όταν ανοίχτηκε από κάρτα του "Όλοι").
  const currentGroup = modal?.groups?.[modal.index] ?? null;
  const switchCinema = (m) => setModal((prev) => (prev ? { ...prev, list: prev.list.map((x, i) => (i === prev.index ? m : x)) } : prev));
  // Στο παράθυρο ταινίας: οι ώρες της μέρας που βλέπουμε. Αν η ταινία δεν παίζεται εκείνη τη μέρα
  // (π.χ. ανοίχτηκε από τις "Ταινίες της εβδομάδας"), οι ώρες της επόμενης μέρας που παίζεται.
  const modalDay =
    current?.showtimes && !current.showtimes[selectedDay]
      ? Object.keys(current.showtimes).filter((d) => d >= today).sort()[0] ?? null
      : selectedDay;

  // ---------- Κατάσταση στη διεύθυνση (για κοινοποίηση) ----------
  // 1) Μέρα και κινηματογράφος έρχονται από τη διεύθυνση παραπάνω (fromUrl).
  //    Εδώ ανοίγουμε, μία φορά, την ταινία του link (αν υπάρχει).
  const urlReady = useRef(false);
  useEffect(() => {
    if (urlReady.current || search !== readInitialSearch()) return;
    urlReady.current = true;
    if (fromUrl.movie) {
      const list = moviesFor(movies, fromUrl.tab ?? ALL, fromUrl.day ?? visibleDays[0]);
      const index = list.findIndex((m) => movieKey(m) === fromUrl.movie);
      // Άνοιγμα μία φορά, από εξωτερική πηγή (τη διεύθυνση) — δεν προκαλεί επαναλαμβανόμενα renders.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (index >= 0) openModal('now', list, index);
    } else if (fromUrl.soon) {
      const list = hotMovies.filter((m) => !m.date || m.date >= today);
      const index = list.findIndex((m) => soonKey(m) === fromUrl.soon);
      if (index >= 0) openModal('soon', list, index);
    }
  }, [search, fromUrl, movies, visibleDays, hotMovies, today, openModal]);

  // 2) Σε κάθε αλλαγή: ενημερώνουμε τη διεύθυνση χωρίς νέα εγγραφή στο ιστορικό του browser.
  useEffect(() => {
    if (!urlReady.current) return;
    const params = new URLSearchParams(window.location.search);
    URL_PARAMS.forEach((key) => params.delete(key));
    if (pickedDay !== null || fromUrl.day || (current && modal.kind === 'now')) params.set('day', selectedDay);
    if (!isAll) params.set('cinema', activeTab.toLowerCase());
    if (current) params.set(modal.kind === 'now' ? 'movie' : 'soon', modal.kind === 'now' ? movieKey(current) : soonKey(current));
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, '', next);
    }
  }, [search, pickedDay, fromUrl.day, selectedDay, activeTab, isAll, current, modal]);

  // Κουμπί κοινοποίησης στο παράθυρο ταινίας: στο κινητό ανοίγει το μενού κοινοποίησης,
  // στον υπολογιστή αντιγράφει το link.
  const [copied, setCopied] = useState(false);
  const shareCurrent = async () => {
    if (!current) return;
    // Ταινία που παίζεται: link με δική του προεπισκόπηση (αφίσα, ώρες). Προσεχώς: η τρέχουσα διεύθυνση.
    const url = modal.kind === 'now' && modalDay ? `${window.location.origin}${sharePath(current, modalDay)}` : window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${current.title} · Cinema SKG`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ο χρήστης ακύρωσε ή ο browser δεν επιτρέπει αντιγραφή: δεν κάνουμε τίποτα
    }
  };

  // ---------- Σχέδιο C: "Τοίχος με αφίσες" ----------
  const isToday = selectedDay === today;

  // ---------- Μενού ----------
  // "Απόψε" = οι σημερινές προβολές (γυρίζει τη μέρα στο σήμερα), "Πρόγραμμα"/"Κινηματογράφοι" = το
  // πρόγραμμα της μέρας που έχει επιλεγεί, "Προσεχώς" = οι πρεμιέρες. Φωτίζεται αυτό που βλέπει ο χρήστης.
  const [inComingSoon, setInComingSoon] = useState(false);
  useEffect(() => {
    const el = document.getElementById('coming-soon');
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInComingSoon(entry.isIntersecting), { rootMargin: '-45% 0px -45% 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const activeNav = inComingSoon ? 'soon' : isToday ? 'tonight' : 'program';
  const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const goTonight = (e) => {
    e.preventDefault();
    setPickedDay(visibleDays[0]);
    scrollToId('programma');
  };
  const goSection = (id) => (e) => {
    e.preventDefault();
    scrollToId(id);
  };
  const startedSlot = (time) => isToday && nowKey !== null && timeSortKey(time) < nowKey;

  // Οι ταινίες της μέρας: όσες έχουν ακόμα προβολή μπροστά πρώτα, όσες τελείωσαν (για σήμερα) στο τέλος.
  const gridMovies = useMemo(() => {
    const done = (m) => m.showtimes[selectedDay].every((s) => startedSlot(s.time));
    return [...filteredMovies.filter((m) => !done(m)), ...filteredMovies.filter(done)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredMovies, selectedDay, isToday, nowKey]);

  // Στο "Όλοι": μία κάρτα ανά ταινία (η ίδια ταινία σε πολλά multiplex = μία κάρτα με όλους τους κινηματογράφους).
  // Η πρώτη ταινία κάθε ομάδας είναι αυτή με την πιο κοντινή επόμενη προβολή.
  const gridCards = useMemo(() => {
    if (!isAll) return gridMovies.map((m) => ({ key: m.id, movies: [m] }));
    const groups = new Map();
    for (const m of gridMovies) {
      // Ίδια ταινία = ίδιο TMDB id (π.χ. "DUNE" του Village = "Dune: Μέρος Πρώτο" του Cineplexx), αλλιώς ίδιος τίτλος.
      const key = m.free ? m.id : m.tmdbId ? `tmdb:${m.tmdbId}` : filmKey(m.title);
      if (!groups.has(key)) groups.set(key, { key, movies: [] });
      groups.get(key).movies.push(m);
    }
    return [...groups.values()];
  }, [gridMovies, isAll]);

  // "Ταινίες της εβδομάδας" (υπολογιστής): κινηματογραφική εβδομάδα Πέμπτη–Τετάρτη, από σήμερα
  // μέχρι την Τετάρτη. Την Πέμπτη αλλάζει το πρόγραμμα, οπότε ξεκινά νέα εβδομάδα.
  const weekEnd = useMemo(() => {
    const [y, m, d] = today.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    const toWednesday = (3 - date.getUTCDay() + 7) % 7; // Τετάρτη = 3
    return new Date(Date.UTC(y, m - 1, d + toWednesday)).toISOString().slice(0, 10);
  }, [today]);
  const weekMovies = useMemo(() => {
    const inWeek = (m) => Object.keys(m.showtimes).filter((d) => d >= today && d <= weekEnd);
    const byFilm = new Map();
    for (const m of movies) {
      if (!isAll && m.cinemaId !== activeTab) continue;
      const days = inWeek(m);
      if (!days.length) continue;
      const shows = days.reduce((n, d) => n + m.showtimes[d].length, 0);
      // Η ίδια ταινία σε πολλούς κινηματογράφους εμφανίζεται μία φορά (με βάση τον ελληνικό τίτλο).
      const key = filmKey(m.title);
      const seen = byFilm.get(key);
      if (seen) seen.shows += shows;
      else byFilm.set(key, { movie: m, shows });
    }
    // Πρώτα όσες έχουν τις περισσότερες προβολές μέσα στην εβδομάδα.
    return [...byFilm.values()].sort((a, b) => b.shows - a.shows || a.movie.title.localeCompare(b.movie.title, 'el')).map((e) => e.movie);
  }, [movies, isAll, activeTab, today, weekEnd]);
  const weekRange = today === weekEnd ? isoToFullDayLabel(today) : `${isoToFullDayLabel(today)} – ${isoToFullDayLabel(weekEnd)}`;

  // Οι νέες ταινίες της εβδομάδας (όλοι οι κινηματογράφοι ή ο επιλεγμένος), μία φορά η καθεμία:
  // η εγγραφή με την πιο κοντινή επόμενη προβολή.
  const newMovies = useMemo(() => {
    const byFilm = new Map();
    for (const m of movies) {
      if (!isNew(m) || (!isAll && m.cinemaId !== activeTab)) continue;
      const next = Object.keys(m.showtimes).filter((d) => d >= today).sort()[0];
      if (!next) continue;
      const key = filmKey(m.title);
      const seen = byFilm.get(key);
      if (!seen || next < seen.next) byFilm.set(key, { movie: m, next });
    }
    return [...byFilm.values()].sort((a, b) => a.next.localeCompare(b.next) || a.movie.title.localeCompare(b.movie.title, 'el')).map((e) => e.movie);
  }, [movies, isNew, isAll, activeTab, today]);

  const cinemasCount = new Set(filteredMovies.map((m) => m.cinemaId)).size;
  const dayWord = isToday ? 'Σήμερα' : isoToFullDayLabel(selectedDay);
  const openFromGrid = (card) => {
    const index = Math.max(0, gridCards.indexOf(card));
    openModal('now', gridCards.map((c) => c.movies[0]), index, gridCards.map((c) => c.movies));
  };

  return (
    <div id="top" className="min-h-screen bg-[#0B0D12] text-[#F1F5F9] pb-28 md:pb-0 selection:bg-[#FACC15] selection:text-[#0B0D12]">
      <header className="sticky top-0 z-40 bg-[#0B0D12]/95 backdrop-blur border-b border-[#1E222C]">
        <div className="max-w-7xl mx-auto px-5 md:px-10 py-3 md:py-4 flex items-center justify-between gap-4">
          {/* Κανονικό <a>: φορτώνει ξανά την αρχική από την αρχή (σήμερα, όλοι οι κινηματογράφοι, χωρίς ?day=…). */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" aria-label="Cinema SKG, αρχική σελίδα" className="flex items-center gap-2 md:gap-3 text-lg md:text-2xl font-extrabold tracking-[0.18em] whitespace-nowrap">
            <ProjectorBeam className="w-9 h-6 md:w-12 md:h-8 shrink-0" />
            <span>CINEMA<span className="text-[#FACC15]"> SKG</span></span>
          </a>
          <nav aria-label="Κύριο μενού" className="hidden md:flex gap-1 p-1 rounded-full bg-[#151922] border border-[#2A2F3A]">
            {[
              ['tonight', '#apopse', 'Απόψε', goTonight],
              ['program', '#programma', 'Πρόγραμμα', goSection('programma')],
              ['soon', '#coming-soon', 'Προσεχώς', goSection('coming-soon')],
            ].map(([key, href, label, onClick]) => (
              <a key={key} href={href} onClick={onClick} aria-current={activeNav === key ? 'true' : undefined}
                className={`min-h-10 flex items-center px-5 rounded-full text-sm transition-colors ${activeNav === key ? 'bg-[#FACC15] text-[#0B0D12] font-extrabold' : 'text-[#CBD5E1] hover:text-white font-semibold'}`}>
                {label}
              </a>
            ))}
          </nav>
          <DayPicker days={visibleDays} today={today} selectedDay={selectedDay} onSelect={setPickedDay} />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 md:px-10 pt-5 md:pt-8 flex flex-col gap-6 md:gap-9">
        <WeekSlider key={activeTab} movies={weekMovies}
          heading={isAll ? 'Ταινίες της εβδομάδας' : `Ταινίες της εβδομάδας · ${nameFor(activeTab)}`}
          subheading={weekRange}
          onOpen={(index) => openModal('now', weekMovies, index)} />

        {SHOW_NEW_THIS_WEEK && newMovies.length > 0 && <NewThisWeek movies={newMovies} today={today} onOpen={(index) => openModal('now', newMovies, index)} />}

        <section id="programma" aria-label="Κινηματογράφοι" className="scroll-mt-24 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex md:hidden gap-3.5 overflow-x-auto no-scrollbar -mx-5 px-5">
            <CinemaCircle label="Όλα" short="ΟΛΑ" active={isAll} onClick={() => setPickedTab(ALL)} />
            {cinemasWithData.map((c) => (
              <CinemaCircle key={c.id} label={c.name} logo={c.logo} active={activeTab === c.id} dim={!hasShowsOn(c.id)} onClick={() => setPickedTab(c.id)} />
            ))}
          </div>
          <MultiplexSwitch on={showMultiplex} onToggle={toggleMultiplex} className="md:hidden self-start" />
          <h2 id="apopse" className="scroll-mt-24 text-sm md:text-[15px] font-semibold text-[#94A3B8] md:order-first">
            {filteredMovies.length > 0 ? (
              <>{dayWord} παίζονται <span className="text-[#F1F5F9]">{gridCards.length} {gridCards.length === 1 ? 'ταινία' : 'ταινίες'}</span>{isAll && ` σε ${cinemasCount} ${cinemasCount === 1 ? 'κινηματογράφο' : 'κινηματογράφους'}`}</>
            ) : (
              <>{dayWord}</>
            )}
          </h2>
          <div className="hidden md:flex flex-wrap gap-2">
            <CinemaPill label="Όλοι" active={isAll} onClick={() => setPickedTab(ALL)} />
            {cinemasWithData.map((c) => (
              <CinemaPill key={c.id} label={c.name} logo={c.logo} active={activeTab === c.id} dim={!hasShowsOn(c.id)} onClick={() => setPickedTab(c.id)} />
            ))}
            <MultiplexSwitch on={showMultiplex} onToggle={toggleMultiplex} />
          </div>
        </section>

        {gridMovies.length > 0 ? (
          <section aria-label="Ταινίες" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-3 gap-y-5 md:gap-x-5 md:gap-y-8">
            {gridCards.map((card) => {
              const m = card.movies[0];
              const many = card.movies.length > 1;
              // Πολλοί κινηματογράφοι: όλες οι ώρες μαζί (χωρίς διπλές), με σειρά ώρας.
              const slots = many
                ? [...new Map(card.movies.flatMap((x) => x.showtimes[selectedDay]).map((s) => [s.time, s])).values()]
                    .sort((a, b) => timeSortKey(a.time) - timeSortKey(b.time))
                : m.showtimes[selectedDay];
              const title = many ? card.movies.map((x) => x.title).sort((a, b) => Number(b.includes('(')) - Number(a.includes('(')) || b.length - a.length)[0] : m.title;
              return (
                <PosterCard key={card.key} movie={{ ...m, title, poster: m.poster || card.movies.find((x) => x.poster)?.poster }} slots={slots}
                  cinemas={many ? card.movies.map((x) => x.cinemaId) : null} showCinema={isAll} showHalls={showHalls}
                  isNew={card.movies.some(isNew)} isStarted={startedSlot} onOpen={() => openFromGrid(card)} />
              );
            })}
          </section>
        ) : (
          <div className="text-center py-20 md:py-28 rounded-[28px] border border-dashed border-[#2A2F3A] flex flex-col items-center gap-6 px-6">
            <p className="text-2xl md:text-4xl font-extrabold text-[#CBD5E1]">
              {!movies.length ? 'Δεν υπάρχει πρόγραμμα' : nextDayForTab ? (isToday ? 'Χωρίς προβολές σήμερα' : 'Χωρίς προβολές αυτή τη μέρα') : 'Κλειστά'}
            </p>
            {nextDayForTab && (
              <button type="button" onClick={() => setPickedDay(nextDayForTab)}
                className="min-h-12 px-6 rounded-2xl bg-[#FACC15] text-[#0B0D12] font-extrabold hover:bg-[#FDE047] cursor-pointer">
                Επόμενες προβολές: {isoToFullDayLabel(nextDayForTab)} →
              </button>
            )}
          </div>
        )}
      </main>

      <ComingSoon movies={hotMovies} today={today} onOpenModal={openComingSoonModal} />

      <footer className="max-w-7xl mx-auto px-5 md:px-10 py-14 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-[#1E222C] text-sm text-[#94A3B8]">
        <span>© {today.slice(0, 4)} Cinema SKG · Όλη η Θεσσαλονίκη στη μεγάλη οθόνη</span>
        <a href="/kinimatografoi" className="text-[#CBD5E1] hover:text-[#FACC15] font-semibold">Όλοι οι κινηματογράφοι στον χάρτη →</a>
        <span>by <a href="https://www.instagram.com/alli.mia.selida.gia.tainies/" target="_blank" rel="noopener noreferrer" className="text-[#CBD5E1] hover:text-[#FACC15]">alli.mia.selida.gia.tainies</a></span>
      </footer>

      <nav aria-label="Κύριο μενού" className="md:hidden fixed left-3 right-3 z-40 grid grid-cols-3 gap-1 p-1.5 rounded-3xl bg-[#151922]/95 backdrop-blur border border-[#2A2F3A]"
        style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        <a href="#apopse" onClick={goTonight} aria-current={activeNav === 'tonight' ? 'true' : undefined} className={`min-h-[52px] rounded-[18px] flex flex-col items-center justify-center gap-0.5 text-xs transition-colors ${activeNav === 'tonight' ? 'bg-[#FACC15] text-[#0B0D12] font-extrabold' : 'text-[#CBD5E1] font-semibold'}`}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9l5 3-5 3z" /></svg>
          Απόψε
        </a>
        <a href="#programma" onClick={goSection('programma')} aria-current={activeNav === 'program' ? 'true' : undefined} className={`min-h-[52px] rounded-[18px] flex flex-col items-center justify-center gap-0.5 text-xs transition-colors ${activeNav === 'program' ? 'bg-[#FACC15] text-[#0B0D12] font-extrabold' : 'text-[#CBD5E1] font-semibold'}`}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4" /></svg>
          Κινηματογράφοι
        </a>
        <a href="#coming-soon" onClick={goSection('coming-soon')} aria-current={activeNav === 'soon' ? 'true' : undefined} className={`min-h-[52px] rounded-[18px] flex flex-col items-center justify-center gap-0.5 text-xs transition-colors ${activeNav === 'soon' ? 'bg-[#FACC15] text-[#0B0D12] font-extrabold' : 'text-[#CBD5E1] font-semibold'}`}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" /></svg>
          Προσεχώς
        </a>
      </nav>

      {modal && current && (
        <div role="dialog" aria-modal="true" aria-label={current.title}
          className="fixed inset-0 z-[100] overflow-y-auto bg-black/90 backdrop-blur-xl" onClick={closeModal}>
          {modal.list.length > 1 && (
            <>
              <button aria-label="Προηγούμενη ταινία" onClick={(e) => { e.stopPropagation(); navigateModal(-1); }} className="fixed left-3 md:left-10 top-1/2 -translate-y-1/2 w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#151922] border border-[#2A2F3A] flex items-center justify-center hover:bg-[#FACC15] hover:text-[#0B0D12] transition-colors z-[110] cursor-pointer">←</button>
              <button aria-label="Επόμενη ταινία" onClick={(e) => { e.stopPropagation(); navigateModal(1); }} className="fixed right-3 md:right-10 top-1/2 -translate-y-1/2 w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#151922] border border-[#2A2F3A] flex items-center justify-center hover:bg-[#FACC15] hover:text-[#0B0D12] transition-colors z-[110] cursor-pointer">→</button>
            </>
          )}

          <div className="flex min-h-full items-center justify-center p-4 md:p-6 cursor-default">
            {/* Κινητό/tablet: όλα το ένα κάτω από το άλλο. Υπολογιστής (lg): δύο στήλες, κινηματογράφος & ώρες πάνω από την αφίσα | στοιχεία,
                χωρίς κάθετο scroll (μόνο η τρίτη στήλη κυλάει αν η περίληψη είναι πολύ μεγάλη). */}
            <div className="bg-[#151922] border border-[#2A2F3A] rounded-[28px] p-6 md:p-10 max-w-lg w-full relative my-8 lg:my-0 lg:max-w-[min(72rem,calc(100vw-13rem))] lg:max-h-[calc(100vh-3rem)] lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-12" onClick={(e) => e.stopPropagation()}>
              <button aria-label="Κλείσιμο" onClick={closeModal} className="absolute top-5 right-5 bg-[#0B0D12] border border-[#2A2F3A] w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#F43F5E] hover:text-white transition-colors z-20 cursor-pointer">✕</button>
              <button type="button" aria-label={copied ? 'Το link αντιγράφηκε' : 'Κοινοποίηση ταινίας'} title={copied ? 'Το link αντιγράφηκε' : 'Κοινοποίηση'} onClick={shareCurrent}
                className={`absolute top-5 left-5 lg:left-auto lg:right-[4.5rem] w-11 h-11 rounded-full flex items-center justify-center transition-colors z-20 cursor-pointer border border-[#2A2F3A] ${copied ? 'bg-[#22C55E] text-[#0B0D12]' : 'bg-[#0B0D12] hover:bg-[#FACC15] hover:text-[#0B0D12]'}`}>
                {copied ? (
                  <span aria-hidden="true" className="font-bold text-lg">✓</span>
                ) : (
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                )}
              </button>

              {/* Στον υπολογιστή η αριστερή στήλη: κινηματογράφος, μέρα & ώρες και από κάτω η αφίσα. Στο κινητό το "contents" δεν αλλάζει τίποτα. */}
              <div className="contents lg:flex lg:flex-col lg:gap-5 lg:col-start-1 lg:row-start-1 lg:row-span-3 lg:min-h-0">
              <div className="flex flex-col items-center mb-6 text-center lg:mb-0 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-3 lg:text-left">
                {modal.kind === 'now' ? (
                  <>
                    <img src={logoFor(current.cinemaId)} alt="" className="w-12 h-12 rounded-full border border-[#2A2F3A] object-cover mb-3 lg:w-10 lg:h-10 lg:mb-0" />
                    <p className="text-[#FACC15] font-extrabold tracking-[0.18em] text-xs uppercase mb-2 lg:mb-0">{nameFor(current.cinemaId)}</p>
                    {currentGroup && currentGroup.length > 1 && (
                      <div className="w-full mb-3 lg:mb-0 lg:mt-3 lg:basis-full">
                        <p className="text-xs font-semibold text-[#94A3B8] mb-2">Παίζεται σε {currentGroup.length} κινηματογράφους:</p>
                        <div className="flex flex-wrap justify-center lg:justify-start gap-1.5">
                          {currentGroup.map((g) => (
                            <button key={g.id} type="button" onClick={() => switchCinema(g)} aria-pressed={g.id === current.id}
                              className={`min-h-9 flex items-center gap-1.5 pl-1 pr-3 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                                g.id === current.id ? 'bg-[#FACC15] text-[#0B0D12] border-[#FACC15]' : 'border-[#2A2F3A] text-[#CBD5E1] hover:border-[#FACC15]'
                              }`}>
                              <img src={logoFor(g.cinemaId)} alt="" className="w-7 h-7 rounded-full object-cover bg-white" />
                              {nameFor(g.cinemaId)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {current.free && (
                      <p className="mb-2 lg:mb-0 lg:mt-3 px-3 py-1 rounded-full bg-[#22C55E]/15 text-[#4ADE80] text-xs font-extrabold tracking-wide">
                        ΔΩΡΕΑΝ ΠΡΟΒΟΛΗ{current.series ? ` · ${current.series}` : ''}
                      </p>
                    )}
                    {current.notes?.[modalDay] && <p className="text-sm font-semibold text-[#CBD5E1] mb-2 lg:mb-0 lg:mt-3 lg:basis-full">{current.notes[modalDay]}</p>}
                    {modalDay && modalDay !== selectedDay && (
                      <p className="text-sm font-semibold text-[#CBD5E1] mb-2 lg:mb-0 lg:mt-3 lg:basis-full">Επόμενη προβολή: {isoToFullDayLabel(modalDay)}</p>
                    )}
                    <div className="flex flex-wrap justify-center lg:justify-start gap-2 lg:mt-3 lg:basis-full">
                      {(current.showtimes[modalDay] || []).map((s, i) => (
                        <span key={`${s.time}-${i}`} className={`px-3 py-1.5 rounded-full text-sm font-extrabold tabular-nums ${modalDay === selectedDay && startedSlot(s.time) ? 'bg-white/10 text-white/50 line-through' : 'bg-[#FACC15] text-[#0B0D12]'}`}>
                          {s.time}{multiHall.has(current.cinemaId) && hallInfo(s.hall).name ? ` · ${hallInfo(s.hall).name}` : ''}{hallInfo(s.hall).dubbed ? ' · Μεταγλ.' : hallInfo(s.hall).subtitled ? ' · Υποτ.' : ''}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-[#FACC15] font-extrabold tracking-[0.18em] text-xs uppercase mb-2 lg:basis-full">Ημερομηνία πρεμιέρας</p>
                    <p className="text-3xl font-extrabold">{current.date ? isoToShortDate(current.date) : 'Σύντομα'}</p>
                  </>
                )}
              </div>

              <div className="w-full max-w-[240px] mx-auto mb-6 rounded-[20px] overflow-hidden border border-[#2A2F3A] aspect-[2/3] relative bg-[#1E222C] lg:mx-0 lg:mb-0 lg:w-auto lg:max-w-full lg:h-0 lg:flex-1 lg:min-h-[240px] lg:max-h-[420px] lg:self-start">
                {modal.kind === 'now' && (current.poster || current.image) && (
                  <img src={current.poster || current.image} alt={current.title} className="absolute inset-0 w-full h-full object-cover" />
                )}
                {!modalLoading && (tmdbInfo?.posterHd || tmdbInfo?.poster) && (
                  <img key={tmdbInfo.posterHd || tmdbInfo.poster} src={tmdbInfo.posterHd || tmdbInfo.poster} alt={current.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-500"
                    onLoad={(e) => e.currentTarget.classList.remove('opacity-0')} />
                )}
              </div>
              </div>

              <h2 className="text-3xl md:text-4xl font-extrabold mb-6 leading-tight text-center lg:text-left lg:col-start-2 lg:row-start-1 lg:pr-28">{current.title}</h2>

              <div className="flex flex-col gap-4 mb-8 lg:mb-0 lg:mt-6 lg:self-start lg:col-start-2 lg:row-start-3">
                <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
                  {current.youtubeUrl && (
                    <a href={current.youtubeUrl} target="_blank" rel="noopener noreferrer" className="min-h-11 flex items-center px-5 rounded-2xl border border-[#2A2F3A] font-semibold hover:border-[#FACC15]">Trailer</a>
                  )}
                  {modal.kind === 'now' && modalDay && (
                    <CalendarButton key={`${current.id}-${modalDay}`} movie={current} day={modalDay} runtime={Number(tmdbInfo?.runtime) || null}
                      isStarted={(t) => modalDay === selectedDay && startedSlot(t)} />
                  )}
                  {current.ticketsUrl && (
                    <a href={current.ticketsUrl} target="_blank" rel="noopener noreferrer" className="min-h-11 flex items-center px-5 rounded-2xl bg-[#FACC15] text-[#0B0D12] font-extrabold hover:bg-[#FDE047]">Εισιτήρια</a>
                  )}
                  {modal.kind === 'now' && (
                    <a href={filmPath(current.title)} className="min-h-11 flex items-center px-5 rounded-2xl border border-[#2A2F3A] font-semibold hover:border-[#FACC15]">Όλες οι προβολές</a>
                  )}
                </div>
                {modal.kind === 'now' && <CinemaInfo key={current.cinemaId} cinema={cinemaById(current.cinemaId)} day={modalDay} today={today} free={current.free} />}
              </div>

              <div className="lg:col-start-2 lg:row-start-2 lg:max-h-[calc(100vh-27rem)] lg:overflow-y-auto lg:pr-4">
              {modalLoading ? (
                <div className="py-16 text-center text-[#94A3B8] animate-pulse text-sm font-semibold">Φόρτωση…</div>
              ) : tmdbInfo?.error ? (
                <div className="py-12 text-center text-[#94A3B8] text-sm font-semibold border border-[#2A2F3A] rounded-2xl">Δεν βρέθηκαν πληροφορίες</div>
              ) : tmdbInfo ? (
                <div className="space-y-6 text-[#CBD5E1]">
                  <dl className="grid grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-4 border-y border-[#2A2F3A] py-6 text-center lg:text-left lg:py-5">
                    <div><dt className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#94A3B8] mb-1">Βαθμολογία</dt><dd className="text-xl font-extrabold text-[#FACC15]">★ {tmdbInfo.rating && tmdbInfo.rating !== '-' ? tmdbInfo.rating : 'TBD'}</dd></div>
                    <div><dt className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#94A3B8] mb-1">Έτος</dt><dd className="text-xl font-bold text-white">{tmdbInfo.year}</dd></div>
                    <div><dt className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#94A3B8] mb-1">Διάρκεια</dt><dd className="text-xl font-bold text-white">{tmdbInfo.runtime}′</dd></div>
                    <div><dt className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#94A3B8] mb-1">Είδος</dt><dd className="text-sm font-semibold text-white leading-tight line-clamp-2">{tmdbInfo.genres}</dd></div>
                  </dl>
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#94A3B8] mb-2">Περίληψη</p>
                    <p className="leading-relaxed text-[15px]">{tmdbInfo.overview}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#94A3B8] mb-2">Πρωταγωνιστούν</p>
                    <p className="text-[14px] font-semibold">{tmdbInfo.cast}</p>
                  </div>
                </div>
              ) : null}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Επιλογή μέρας: κουμπί που ανοίγει λίστα με τις μέρες (στα χρώματα του site, με ολόκληρο το όνομα της μέρας).
function DayPicker({ days, today, selectedDay, onSelect }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const tomorrow = (() => {
    const [y, m, d] = today.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  })();
  const label = (d) =>
    d === today ? `Σήμερα, ${isoToFullDayLabel(d)}` : d === tomorrow ? `Αύριο, ${isoToFullDayLabel(d)}` : isoToFullDayLabel(d);
  // Στο κινητό το κουμπί δεν χωράει ολόκληρο το όνομα δίπλα στο λογότυπο: "Σήμερα 9/12", "Αύριο 10/12", "Παρ 11/12".
  const shortLabel = (d) => {
    const [weekday, date] = isoToFullDayLabel(d).split(' ');
    return `${d === today ? 'Σήμερα' : d === tomorrow ? 'Αύριο' : weekday.slice(0, 3)} ${date}`;
  };

  // Κλείνει με κλικ έξω από τη λίστα ή με Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`Μέρα: ${label(selectedDay)}`} onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 min-h-11 pl-3.5 sm:pl-4 pr-3 sm:pr-3.5 rounded-full border bg-[#151922] text-sm font-semibold cursor-pointer transition-colors ${open ? 'border-[#FACC15]' : 'border-[#2A2F3A] hover:border-[#FACC15]'}`}>
        <span className="whitespace-nowrap sm:hidden" aria-hidden="true">{shortLabel(selectedDay)}</span>
        <span className="whitespace-nowrap hidden sm:inline" aria-hidden="true">{label(selectedDay)}</span>
        <svg aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <ul role="listbox" aria-label="Μέρες"
          className="absolute right-0 top-full mt-2 z-50 min-w-full w-max max-h-[70vh] overflow-y-auto p-1.5 rounded-2xl bg-[#151922] border border-[#2A2F3A] shadow-2xl shadow-black/60">
          {days.map((d) => {
            const active = d === selectedDay;
            return (
              <li key={d} role="option" aria-selected={active}>
                <button type="button" onClick={() => { onSelect(d); setOpen(false); }}
                  className={`w-full min-h-11 flex items-center justify-between gap-6 px-4 rounded-xl text-left text-sm cursor-pointer transition-colors ${
                    active ? 'bg-[#FACC15] text-[#0B0D12] font-extrabold' : 'text-[#E2E8F0] font-semibold hover:bg-[#1E222C]'
                  }`}>
                  {label(d)}
                  {active && (
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Κινητό: κύκλος με το λογότυπο του κινηματογράφου.
function CinemaCircle({ label, logo, short, active, dim = false, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`flex-shrink-0 w-[64px] flex flex-col items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${active ? 'text-[#FACC15]' : dim ? 'text-[#64748B]' : 'text-[#CBD5E1]'}`}>
      <span className={`w-14 h-14 rounded-full overflow-hidden flex items-center justify-center border-2 bg-[#11141B] text-[13px] font-extrabold ${active ? 'border-[#FACC15]' : 'border-[#2A2F3A]'} ${dim ? 'opacity-50' : ''}`}>
        {logo ? <img src={logo} alt="" className="w-full h-full object-cover" /> : short}
      </span>
      <span className="truncate max-w-full">{label}</span>
    </button>
  );
}

// Υπολογιστής: "χάπι" με λογότυπο και όνομα.
// Διακόπτης "Multiplex": προσθέτει/αφαιρεί τα ODEON, Village και Cineplexx από το πρόγραμμα.
function MultiplexSwitch({ on, onToggle, className = '' }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle}
      title="Εμφάνιση των multiplex (ODEON, Village, Cineplexx)"
      className={`min-h-10 flex items-center gap-2.5 pl-2 pr-4 rounded-full border text-sm font-semibold cursor-pointer transition-colors ${
        on ? 'border-[#FACC15] text-[#F1F5F9]' : 'border-dashed border-[#2A2F3A] text-[#94A3B8] hover:border-[#FACC15] hover:text-[#F1F5F9]'
      } ${className}`}>
      <span aria-hidden="true" className={`relative w-9 h-5 rounded-full transition-colors ${on ? 'bg-[#FACC15]' : 'bg-[#2A2F3A]'}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#0B0D12] transition-transform ${on ? 'translate-x-4' : ''}`} />
      </span>
      Multiplex
    </button>
  );
}

function CinemaPill({ label, logo, active, dim = false, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`min-h-10 flex items-center gap-2 pl-1.5 pr-4 rounded-full border text-[13px] font-semibold cursor-pointer transition-colors ${
        active ? 'border-[#FACC15] bg-[#151922] text-[#FACC15]' : `border-[#2A2F3A] hover:border-[#64748B] ${dim ? 'text-[#64748B]' : 'text-[#CBD5E1]'}`
      } ${logo ? '' : 'pl-4'}`}>
      {logo && <img src={logo} alt="" className={`w-7 h-7 rounded-full object-cover ${dim ? 'opacity-50' : ''}`} />}
      {label}
    </button>
  );
}

// Μία ταινία στον "τοίχο": αφίσα με τις ώρες πάνω της, τίτλος από κάτω.
// Πόσες ώρες χωράνε πάνω στην αφίσα· οι υπόλοιπες γίνονται "+N" (π.χ. multiplex με 14 προβολές).
const MAX_CHIPS = 4;

function PosterCard({ movie: m, slots, cinemas = null, showCinema, showHalls, isNew = false, isStarted, onOpen }) {
  const allStarted = slots.every((s) => isStarted(s.time));
  // Με πολλές προβολές δείχνουμε τις επόμενες (όχι όσες έχουν ήδη ξεκινήσει) και "+N" για τις υπόλοιπες.
  const upcoming = slots.filter((s) => !isStarted(s.time));
  let shown = slots;
  let more = 0;
  if (slots.length > MAX_CHIPS) {
    if (!upcoming.length) shown = slots.slice(-2);
    else if (upcoming.length <= MAX_CHIPS) shown = upcoming;
    else {
      shown = upcoming.slice(0, MAX_CHIPS - 1);
      more = upcoming.length - shown.length;
    }
  }
  return (
    <article className={`flex flex-col gap-2 ${allStarted ? 'opacity-50' : ''}`}>
      <button type="button" onClick={onOpen} aria-label={`Πληροφορίες για ${m.title}`}
        className="group relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#1E222C] border border-[#1E222C] hover:border-[#FACC15] transition-colors cursor-pointer text-left">
        {(m.poster || m.image) && (
          <img src={m.poster || m.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        )}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 to-transparent" />
        {showCinema && cinemas ? (
          <span className="absolute top-2 left-2 flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full bg-[#0B0D12]/80" title={cinemas.map(nameFor).join(', ')}>
            <span className="flex -space-x-2">
              {cinemas.slice(0, 3).map((id) => (
                <img key={id} src={logoFor(id)} alt="" className="w-6 h-6 rounded-full object-cover border-2 border-[#0B0D12] bg-white" />
              ))}
            </span>
            <span className="text-[11px] font-semibold text-white">{cinemas.length} κιν.</span>
            <span className="sr-only">Παίζεται σε: {cinemas.map(nameFor).join(', ')}</span>
          </span>
        ) : showCinema && (
          <span className={`absolute top-2 left-2 truncate px-2 py-1 rounded-lg bg-[#0B0D12]/80 text-[11px] font-semibold text-white ${m.free ? 'max-w-[calc(100%-88px)]' : isNew ? 'max-w-[calc(100%-64px)]' : 'max-w-[calc(100%-16px)]'}`}>{cinemaBadge(m, slots)}</span>
        )}
        {m.free ? (
          <span className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-[#22C55E] text-[#0B0D12] text-[11px] font-extrabold tracking-wide">ΔΩΡΕΑΝ</span>
        ) : isNew && (
          <span className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-[#FACC15] text-[#0B0D12] text-[11px] font-extrabold tracking-wide">ΝΕΑ</span>
        )}
        <span className="absolute left-2 right-2 bottom-2 flex flex-wrap gap-1.5">
          {shown.map((s, i) => (
            <span key={`${s.time}-${i}`} className={`px-2 py-1 rounded-full text-[12px] md:text-[13px] font-extrabold tabular-nums ${isStarted(s.time) ? 'bg-white/20 text-white/60 line-through' : 'bg-[#FACC15] text-[#0B0D12]'}`}>
              {s.time}{showHalls && hallInfo(s.hall).short ? ` · ${hallInfo(s.hall).short}` : ''}
            </span>
          ))}
          {more > 0 && (
            <span className="px-2 py-1 rounded-full text-[12px] md:text-[13px] font-extrabold bg-[#0B0D12]/80 text-[#FACC15] border border-[#FACC15]/60">+{more}</span>
          )}
        </span>
      </button>
      <h3 className="text-[15px] md:text-base font-semibold leading-snug">
        <button type="button" onClick={onOpen} className="text-left hover:text-[#FACC15] cursor-pointer">{m.title}</button>
      </h3>
    </article>
  );
}

// "Στο ημερολόγιο": αρχείο .ics για μία προβολή (το φτιάχνει το /api/ics). Με μία ώρα κατεβαίνει αμέσως,
// με πολλές ώρες ο χρήστης διαλέγει ποια.
function CalendarButton({ movie, day, runtime, isStarted }) {
  const [open, setOpen] = useState(false);
  const slots = (movie.showtimes[day] || []).filter((s) => !isStarted(s.time));
  const times = [...new Set(slots.map((s) => s.time))];
  if (!times.length) return null;
  const href = (time) =>
    `/api/ics?${new URLSearchParams({ title: movie.title, cinema: movie.cinemaId, day, time, ...(runtime ? { runtime: String(runtime) } : {}) })}`;
  const icon = (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4M12 13v5M9.5 15.5h5" />
    </svg>
  );
  const base = 'min-h-11 flex items-center gap-2 px-4 rounded-2xl border border-[#2A2F3A] font-semibold hover:border-[#FACC15]';
  if (times.length === 1) {
    return <a href={href(times[0])} className={base} aria-label={`Προσθήκη της προβολής των ${times[0]} στο ημερολόγιο`}>{icon}Ημερολόγιο</a>;
  }
  return (
    <>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`${base} cursor-pointer ${open ? 'border-[#FACC15] text-[#FACC15]' : ''}`}>
        {icon}{open ? 'Ποια ώρα;' : 'Ημερολόγιο'}
      </button>
      {open && times.map((t) => (
        <a key={t} href={href(t)} aria-label={`Προσθήκη της προβολής των ${t} στο ημερολόγιο`}
          className="min-h-11 flex items-center px-4 rounded-2xl border border-[#FACC15] text-[#FACC15] font-extrabold tabular-nums hover:bg-[#FACC15] hover:text-[#0B0D12]">
          {t}
        </a>
      ))}
    </>
  );
}

// Στοιχεία κινηματογράφου στο παράθυρο ταινίας: διεύθυνση, Οδηγίες, Κλήση, προσφορά της μέρας, τιμές.
function CinemaInfo({ cinema, day, today, free }) {
  if (!cinema || (!cinema.address && !cinema.prices)) return null;
  const maps = mapsUrl(cinema);
  const tel = telUrl(cinema);
  const offers = free || !day ? [] : offersOn(cinema, day);
  const button = 'min-h-10 flex items-center gap-1.5 px-3.5 rounded-xl whitespace-nowrap border border-[#2A2F3A] text-sm font-semibold hover:border-[#FACC15] hover:text-[#FACC15]';
  return (
    <div className="rounded-2xl border border-[#2A2F3A] bg-[#0B0D12]/50 p-4 flex flex-col gap-3 text-left">
      <div className="flex flex-wrap items-center gap-3">
        {cinema.address && <p className="flex-1 min-w-[11rem] text-sm text-[#CBD5E1] leading-snug">{cinema.address}</p>}
        <div className="flex flex-wrap gap-2">
          {maps && (
            <a href={maps} target="_blank" rel="noopener noreferrer" className={button}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              Οδηγίες
            </a>
          )}
          {tel && (
            <a href={tel} className={button} aria-label={`Κλήση στο ${formatPhone(cinema.phone)}`} title={formatPhone(cinema.phone)}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg>
              Κλήση
            </a>
          )}
          {cinema.slug && (
            <a href={cinemaPath(cinema)} className={button}>Ο κινηματογράφος</a>
          )}
        </div>
      </div>
      {offers.length > 0 && (
        <p className="text-sm font-semibold text-[#FACC15]">
          {day === today ? 'Ισχύει σήμερα' : `Ισχύει για ${isoToFullDayLabel(day)}`}: {offers.map((o) => `${o.label} · ${o.price}`).join(' / ')}
        </p>
      )}
      {!free && cinema.prices?.length > 0 && (
        <details className="group text-sm">
          <summary className="min-h-8 flex items-center gap-1.5 cursor-pointer list-none font-semibold text-[#CBD5E1] hover:text-white [&::-webkit-details-marker]:hidden">
            Τιμές εισιτηρίων
            <svg aria-hidden="true" className="transition-transform group-open:rotate-180" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {cinema.prices.map((p) => (
              <li key={p.label} className="flex justify-between gap-4">
                <span className="text-[#94A3B8]">{p.label}</span>
                <span className="font-bold text-white whitespace-nowrap">{p.price}</span>
              </li>
            ))}
          </ul>
          {cinema.pricesNote && <p className="mt-2 text-xs text-[#94A3B8]">{cinema.pricesNote}</p>}
        </details>
      )}
    </div>
  );
}

// "Νέες ταινίες αυτή την εβδομάδα": οριζόντια σειρά με μικρές αφίσες, πατώντας ανοίγει το παράθυρο ταινίας.
function NewThisWeek({ movies, today, onOpen }) {
  return (
    <section aria-labelledby="new-this-week" className="flex flex-col gap-3">
      <h2 id="new-this-week" className="text-lg md:text-xl font-extrabold">
        Νέες ταινίες <span className="text-[#FACC15]">αυτή την εβδομάδα</span>
      </h2>
      <div className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 pb-1">
        {movies.map((m, i) => {
          const next = Object.keys(m.showtimes).filter((d) => d >= today).sort()[0];
          return (
            <button key={m.id} type="button" onClick={() => onOpen(i)} className="group flex-shrink-0 w-28 md:w-36 flex flex-col gap-1.5 text-left cursor-pointer">
              <span className="relative block aspect-[2/3] rounded-xl overflow-hidden bg-[#1E222C] border border-[#1E222C] group-hover:border-[#FACC15] transition-colors">
                {(m.poster || m.image) && <img src={m.poster || m.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />}
              </span>
              <span className="text-[13px] md:text-sm font-semibold leading-snug line-clamp-2 group-hover:text-[#FACC15]">{m.title}</span>
              {next && <span className="text-[11px] text-[#94A3B8]">{next === today ? 'Σήμερα' : isoToFullDayLabel(next)}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
