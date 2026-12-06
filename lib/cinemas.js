// Όλοι οι κινηματογράφοι της εφαρμογής, με τη σειρά που εμφανίζονται στα tabs.
// source: η σελίδα από όπου διαβάζουμε το πρόγραμμα (thessalonikiguide.gr, εκτός αν οριστεί type).
// vrisko: η σελίδα της αίθουσας στο vrisko.gr (vrisko.gr/cinema/aithouses/<vrisko>/thessaloniki/),
// δεύτερη πηγή που συμπληρώνει όσες μέρες λείπουν από το thessalonikiguide.
export const CINEMAS = [
  {
    id: 'APOLLON',
    name: 'ΑΠΟΛΛΩΝ',
    logo: '/logo-apollon.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/apollon/',
    tickets: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/apollon/',
    vrisko: 'apollon-therinos',
  },
  {
    id: 'NATALI',
    name: 'ΝΑΤΑΛΙ',
    logo: '/logo-natali.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/natali/',
    tickets: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/natali/',
  },
  {
    id: 'ELLINIS',
    name: 'ΕΛΛΗΝΙΣ',
    logo: '/logo-ellinis.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/ellinis/',
    tickets: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/ellinis-1-2/',
  },
  {
    id: 'ALEX',
    name: 'CINE ΑΛΕΞ',
    logo: '/logo-alex.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/cine-alex/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/cine-alex-1/',
  },
  {
    id: 'OLYMPION',
    name: 'ΟΛΥΜΠΙΟΝ',
    logo: '/logo-olympion.png',
    // Το Ολύμπιον διαβάζεται από το επίσημο site του Φεστιβάλ (το thessalonikiguide συχνά το έχει άδειο).
    type: 'filmfestival',
    source: 'https://filmfestival.gr/el/whats-on/',
    tickets: 'https://www.more.com/gr-el/venues/filmfestival/',
  },
  {
    id: 'BAKOURA',
    name: 'ΒΑΚΟΥΡΑ',
    logo: '/logo-bakoura.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/vakoura/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-bakoura/',
    vrisko: 'bakoyra',
  },
  {
    id: 'MAKEDONIKON',
    name: 'ΜΑΚΕΔΟΝΙΚΟΝ',
    logo: '/logo-makedonikon.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/makedonikon/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/festival/kinimatografos-makedonikon/',
    vrisko: 'makedoniko',
  },
  {
    id: 'KOLOSSAION',
    name: 'ΚΟΛΟΣΣΑΙΟΝ',
    logo: '/logo-kolossaion.png',
    source: 'https://www.thessalonikiguide.gr/cinemas/kolossaion/',
    tickets: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-kolossaion/',
    vrisko: 'kolossaion',
  },
];
