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
    logo: '/logo-alex.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/cine-alex/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/cine-alex-1/',
    address: 'Ολύμπου 106 & Αγίας Σοφίας, Θεσσαλονίκη',
    phone: '2310269403',
  },
  {
    id: 'OLYMPION',
    name: 'ΟΛΥΜΠΙΟΝ',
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
    logo: '/logo-makedonikon.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/makedonikon/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/festival/kinimatografos-makedonikon/',
    flix: 48,
    address: 'Φιλικής Εταιρείας 44 (Εθνικής Αμύνης & Αλεξ. Σβώλου), Θεσσαλονίκη',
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
