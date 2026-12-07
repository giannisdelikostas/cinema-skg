// Ειδικές προβολές που ΔΕΝ υπάρχουν στις πηγές (thessalonikiguide, flix, more.com),
// π.χ. δωρεάν προβολές. Προστίθενται στο πρόγραμμα όπως όλες οι άλλες.
// Όσες έχουν περάσει κρύβονται αυτόματα, δεν χρειάζεται να σβηστούν.
//
// Πεδία: cinemaId (από lib/cinemas.js), date "YYYY-MM-DD", time "HH:MM", title,
// tmdbId (σωστή αφίσα/πληροφορίες), year, free (δωρεάν), series (όνομα κύκλου), note (προαιρετικό).

const APOLLON_XMAS = { cinemaId: 'APOLLON', free: true, series: 'Christmas Under the Stars' };

export const SPECIAL_SCREENINGS = [
  { ...APOLLON_XMAS, date: '2026-12-05', time: '17:30', title: "Donald's Snow Fight", year: 1942, tmdbId: 55461 },
  { ...APOLLON_XMAS, date: '2026-12-05', time: '18:00', title: 'The Apartment', year: 1960, tmdbId: 284 },
  { ...APOLLON_XMAS, date: '2026-12-06', time: '17:30', title: 'The Snowman', year: 1982, tmdbId: 13396 },
  { ...APOLLON_XMAS, date: '2026-12-06', time: '18:00', title: 'The Holiday', year: 2006, tmdbId: 1581, note: '20th Anniversary Screening' },
  { ...APOLLON_XMAS, date: '2026-12-11', time: '18:00', title: "Mickey's Christmas Carol", year: 1983, tmdbId: 14813 },
  { ...APOLLON_XMAS, date: '2026-12-11', time: '18:30', title: "National Lampoon's Christmas Vacation", year: 1989, tmdbId: 5825 },
  { ...APOLLON_XMAS, date: '2026-12-11', time: '20:15', title: 'Die Hard', year: 1988, tmdbId: 562 },
  { ...APOLLON_XMAS, date: '2026-12-12', time: '17:30', title: "Pluto's Christmas Tree", year: 1952, tmdbId: 61080 },
  { ...APOLLON_XMAS, date: '2026-12-12', time: '18:00', title: 'Home Alone', year: 1990, tmdbId: 771 },
  { ...APOLLON_XMAS, date: '2026-12-12', time: '20:00', title: 'Edward Scissorhands', year: 1990, tmdbId: 162 },
  { ...APOLLON_XMAS, date: '2026-12-13', time: '18:00', title: 'The Polar Express', year: 2004, tmdbId: 5255 },
  { ...APOLLON_XMAS, date: '2026-12-18', time: '18:00', title: 'Arthur Christmas', year: 2011, tmdbId: 51052 },
  { ...APOLLON_XMAS, date: '2026-12-18', time: '19:45', title: 'The Nightmare Before Christmas', year: 1993, tmdbId: 9479 },
  { ...APOLLON_XMAS, date: '2026-12-19', time: '17:30', title: 'A Charlie Brown Christmas', year: 1965, tmdbId: 13187 },
  { ...APOLLON_XMAS, date: '2026-12-19', time: '18:00', title: 'Love Actually', year: 2003, tmdbId: 508 },
  { ...APOLLON_XMAS, date: '2026-12-20', time: '18:00', title: 'Home Alone 2: Lost in New York', year: 1992, tmdbId: 772 },
  { ...APOLLON_XMAS, date: '2026-12-26', time: '17:30', title: 'The Grinch', year: 2018, tmdbId: 360920 },
  { ...APOLLON_XMAS, date: '2026-12-26', time: '19:00', title: 'When Harry Met Sally...', year: 1989, tmdbId: 639 },
  { ...APOLLON_XMAS, date: '2026-12-27', time: '18:00', title: "It's a Wonderful Life", year: 1946, tmdbId: 1585, note: '80th Anniversary Screening' },
];
