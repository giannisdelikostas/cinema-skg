// Όλοι οι κινηματογράφοι της εφαρμογής, με τη σειρά που εμφανίζονται στα tabs.
// source: η σελίδα από όπου διαβάζουμε το πρόγραμμα (thessalonikiguide.gr, εκτός αν οριστεί type).
// flix: ο αριθμός της αίθουσας στο flix.gr (flix.gr/theatres/<flix>), δεύτερη πηγή που
// συμπληρώνει όσες μέρες λείπουν από το thessalonikiguide (π.χ. το νέο πρόγραμμα της Πέμπτης).
// address/phone: για τα κουμπιά Οδηγίες/Κλήση. prices: τιμές από το επίσημο site κάθε κινηματογράφου·
// days (0 = Κυριακή … 6 = Σάββατο) = η προσφορά ισχύει εκείνες τις μέρες και τονίζεται στο παράθυρο ταινίας.
export const CINEMAS = [
  {
    id: 'APOLLON',
    name: 'ΑΠΟΛΛΩΝ',
    slug: 'apollon',
    lat: 40.6198546,
    lng: 22.9546564,
    logo: '/logo-apollon.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/apollon/',
    tickets: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/apollon/',
    flix: 447,
    address: 'Σαρανταπόρου 4, Θεσσαλονίκη 546 40',
    phone: '2310828642',
    // Τιμές θερινής περιόδου (kolossaion.com/προσφορές). Τον χειμώνα παίζει κυρίως ειδικές/δωρεάν προβολές.
    pricesNote: 'Τιμές θερινής περιόδου',
    prices: [
      { label: 'Γενική είσοδος', price: '7€' },
      { label: 'Μειωμένο (φοιτητικό, μαθητικό, ανεργίας, 65+, ΑμεΑ, εκπαιδευτικοί)', price: '5€' },
      { label: 'Δευτέρα & Τρίτη', price: '5€', days: [1, 2] },
    ],
  },
  {
    id: 'NATALI',
    name: 'ΝΑΤΑΛΙ',
    slug: 'natali',
    lat: 40.6215845,
    lng: 22.9525659,
    logo: '/logo-natali.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/natali/',
    tickets: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/natali/',
    address: 'Λεωφ. Μεγάλου Αλεξάνδρου 3, Θεσσαλονίκη',
    phone: '2310829457',
    prices: [
      { label: 'Γενική είσοδος', price: '8€' },
      { label: 'Μειωμένο (φοιτητικό, μαθητικό, ανεργίας, 65+, ΑμεΑ)', price: '6€' },
      { label: 'Δευτέρα & Τρίτη', price: '6€', days: [1, 2] },
    ],
  },
  {
    id: 'ELLINIS',
    name: 'ΕΛΛΗΝΙΣ',
    slug: 'ellinis',
    lat: 40.6258834,
    lng: 22.954104,
    logo: '/logo-ellinis.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/ellinis/',
    tickets: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/ellinis-1-2/',
    address: 'Λεωφ. Στρατού 11 (δίπλα στο Βελλίδειο), Θεσσαλονίκη',
    phone: '2310280828',
    prices: [
      { label: 'Γενική είσοδος', price: '8€' },
      { label: 'Μειωμένο (φοιτητικό, μαθητικό, ανεργίας, 65+, ΑμεΑ, εκπαιδευτικοί)', price: '6€' },
      { label: 'Πέμπτη 1+1', price: '4€ το άτομο', days: [4] },
    ],
  },
  {
    id: 'ALEX',
    name: 'CINE ΑΛΕΞ',
    slug: 'cine-alex',
    lat: 40.6364952,
    lng: 22.9492107,
    logo: '/logo-alex.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/cine-alex/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/cine-alex-1/',
    address: 'Ολύμπου 106 & Αγίας Σοφίας, Θεσσαλονίκη',
    phone: '2310269403',
  },
  {
    id: 'OLYMPION',
    name: 'ΟΛΥΜΠΙΟΝ',
    slug: 'olympion',
    lat: 40.6327495,
    lng: 22.9420281,
    logo: '/logo-olympion.png',
    // Το Ολύμπιον διαβάζεται από το επίσημο site του Φεστιβάλ (το thessalonikiguide συχνά το έχει άδειο).
    type: 'filmfestival',
    source: 'https://filmfestival.gr/el/whats-on/',
    tickets: 'https://www.more.com/gr-el/venues/filmfestival/',
    address: 'Πλατεία Αριστοτέλους 10, Θεσσαλονίκη 546 23',
    phone: '2310378400',
    // filmfestival.gr/tff/eisithria (ισχύουν για Ολύμπιον και Παύλος Ζάννας)
    prices: [
      { label: 'Γενική είσοδος', price: '7,5€' },
      { label: 'Τρίτη', price: '6€', days: [2] },
      { label: 'Πέμπτη 1+1', price: '2 εισιτήρια με 1', days: [4] },
      { label: 'Φοιτητικό, ανεργίας, 65+', price: '6€' },
      { label: 'ΑμεΑ', price: '5€' },
      { label: 'Προβολές Ταινιοθήκης Θεσσαλονίκης', price: '5€' },
      { label: 'Kids Love Cinema', price: '3€' },
    ],
  },
  {
    id: 'BAKOURA',
    name: 'ΒΑΚΟΥΡΑ',
    slug: 'vakoura',
    lat: 40.6315617,
    lng: 22.9503445,
    logo: '/logo-bakoura.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/vakoura/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-bakoura/',
    flix: 45,
    address: 'Ιωάννου Μιχαήλ 8, Θεσσαλονίκη',
    phone: '2310233665',
    // kolossaion.com/προσφορές
    prices: [
      { label: 'Γενική είσοδος', price: '8€' },
      { label: 'Φοιτητικό, παιδικό, ανεργίας, 65+', price: '6€' },
      { label: 'Δευτέρα', price: '6€', days: [1] },
      { label: 'Τετάρτη & Πέμπτη 1+1', price: '4€ το άτομο', days: [3, 4] },
      { label: 'Κυριακή μέχρι τις 17:00', price: '4€', days: [0] },
    ],
  },
  {
    id: 'MAKEDONIKON',
    name: 'ΜΑΚΕΔΟΝΙΚΟΝ',
    slug: 'makedonikon',
    lat: 40.629767,
    lng: 22.9516441,
    logo: '/logo-makedonikon.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/makedonikon/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/festival/kinimatografos-makedonikon/',
    flix: 48,
    address: 'Φιλικής Εταιρείας 24 (Εθνικής Αμύνης & Αλεξ. Σβώλου), Θεσσαλονίκη',
    phone: '2310261727',
    // kolossaion.com/προσφορές
    prices: [
      { label: 'Γενική είσοδος', price: '8€' },
      { label: 'Μειωμένο (φοιτητικό, μαθητικό, ανεργίας, 65+, ΑμεΑ)', price: '6€' },
      { label: 'Δευτέρα', price: '6€', days: [1] },
      { label: 'Τετάρτη & Πέμπτη 1+1', price: '4€ το άτομο', days: [3, 4] },
      { label: 'Κυριακή μέχρι τις 17:00', price: '4€', days: [0] },
    ],
  },
  {
    id: 'KOLOSSAION',
    name: 'ΚΟΛΟΣΣΑΙΟΝ',
    slug: 'kolossaion',
    lat: 40.6004739,
    lng: 22.9538885,
    logo: '/logo-kolossaion.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/kolossaion/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-kolossaion/',
    flix: 47,
    address: 'Βασιλίσσης Όλγας 150, Θεσσαλονίκη',
    phone: '2310834996',
    // kolossaion.com/προσφορές
    prices: [
      { label: 'Γενική είσοδος', price: '8€' },
      { label: 'Μειωμένο (φοιτητικό, μαθητικό, ανεργίας, 65+, ΑμεΑ, εκπαιδευτικοί)', price: '6€' },
      { label: 'Δευτέρα & Πέμπτη 1+1', price: '4€ το άτομο', days: [1, 4] },
    ],
  },
  // --- Multiplex (από 2026-12-09). Πρόγραμμα από thessalonikiguide + flix, όπως οι υπόλοιποι.
  {
    id: 'ODEON_PLATEIA',
    official: { type: 'odeon', slug: 'odeon-plateia' },
    name: 'ODEON ΠΛΑΤΕΙΑ',
    slug: 'odeon-plateia',
    multiplex: true,
    logo: '/logo-odeon-plateia.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/odeon-plateia/',
    tickets: 'https://newsite.odeon.gr/odeon-plateia/schedule',
    flix: 11,
    lat: 40.6334818,
    lng: 22.942506,
    address: 'Τσιμισκή 43, Θεσσαλονίκη 546 23',
    phone: '2310290290',
  },
  {
    id: 'VILLAGE_COSMOS',
    official: { type: 'village', page: 'village-med-cosmos', id: 22, halls: { 6: 'VMAX', 9: 'Kids', 10: 'Comfort' } },
    name: 'VILLAGE COSMOS',
    slug: 'village-cosmos',
    multiplex: true,
    logo: '/logo-village-cosmos.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/village-cosmos/',
    tickets: 'https://www.villagecinemas.gr/el/kinimatografoi/village-med-cosmos/',
    flix: 34,
    lat: 40.5561217,
    lng: 22.9919534,
    address: 'Mediterranean Cosmos, 11ο χλμ Θεσσαλονίκης–Μουδανιών, Πυλαία',
    phone: '2102704800',
  },
  {
    id: 'VILLAGE_MAKEDONIA',
    official: { type: 'village', page: 'village-makedonia-mall', id: 34 },
    name: 'VILLAGE ΜΑΚΕΔΟΝΙΑ',
    slug: 'village-makedonia-mall',
    multiplex: true,
    logo: '/logo-village-makedonia.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/odeon-makedonia/',
    tickets: 'https://www.villagecinemas.gr/el/kinimatografoi/village-makedonia-mall/',
    flix: 23,
    lat: 40.578252,
    lng: 22.9748422,
    address: 'Μακεδονία Mall, Τομπάζη 15, Πυλαία',
    phone: '2102704800',
  },
  {
    id: 'CINEPLEXX',
    official: { type: 'cineplexx', id: 1161 },
    name: 'CINEPLEXX ONE',
    slug: 'cineplexx-one-salonica',
    multiplex: true,
    logo: '/logo-cineplexx.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/one-salonica/',
    tickets: 'https://www.cineplexx.gr/cinemas/Cineplexx-ONE-Salonica?date=all',
    flix: 620,
    lat: 40.646355,
    lng: 22.9208269,
    address: 'One Salonica, Γιαννιτσών 61 & Κωλέττη 34, Θεσσαλονίκη 546 27',
    phone: '2310515351',
    // cineplexx.gr/info/price-list/Cineplexx-ONE-Salonica (ισχύουν έως 23/12/2026)
    pricesNote: 'Ισχύουν έως 23/12· από 24/12 οι τιμές αυξάνονται λίγο. 3D και θέσεις VIP +2€.',
    prices: [
      { label: 'Γενική είσοδος', price: '8,50€' },
      { label: 'Τρίτη (Cinema Day)', price: '4€', days: [2] },
      { label: 'Φοιτητικό / στρατιωτικό', price: '5€' },
      { label: 'ΑμεΑ', price: '4€' },
      { label: 'IMAX', price: '11€' },
    ],
  },
];

export const cinemaById = (id) => CINEMAS.find((c) => c.id === id) || null;

// Google Maps: αναζήτηση με όνομα + διεύθυνση (ανοίγει την εφαρμογή χαρτών στο κινητό).
export const mapsUrl = (cinema) =>
  cinema?.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cinema.name} ${cinema.address}`)}` : null;

export const telUrl = (cinema) => (cinema?.phone ? `tel:+30${cinema.phone}` : null);

// "2310828642" -> "2310 828642"
export const formatPhone = (phone) => String(phone).replace(/^(\d{4})(\d+)$/, '$1 $2');

// Οι προσφορές που ισχύουν μια συγκεκριμένη μέρα ("YYYY-MM-DD").
export function offersOn(cinema, iso) {
  if (!cinema?.prices || !iso) return [];
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return cinema.prices.filter((p) => p.days?.includes(weekday));
}

// Σελίδα κινηματογράφου: /kinimatografos/<slug> (μόνο λατινικά).
export const cinemaBySlug = (slug) => CINEMAS.find((c) => c.slug === slug) || null;
export const cinemaPath = (cinema) => `/kinimatografos/${cinema.slug}`;
