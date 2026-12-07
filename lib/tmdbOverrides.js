// Χειροκίνητες διορθώσεις για το TMDB.
// Όταν η αυτόματη αναζήτηση βρίσκει λάθος ταινία (ίδιος τίτλος, άλλη ταινία), γράψε εδώ
// τον τίτλο ΑΚΡΙΒΩΣ όπως φαίνεται στο Cinema SKG και το σωστό TMDB id.
// Το id είναι ο αριθμός στη διεύθυνση της ταινίας στο themoviedb.org,
// π.χ. themoviedb.org/movie/1516518-otec  →  1516518
// Κεφαλαία/πεζά και τόνοι δεν παίζουν ρόλο.
export const TMDB_OVERRIDES = {
  'Πατέρας': 1516518, // Otec (2025), όχι το "The Father" με τον Anthony Hopkins
  'Πατέρας (Father / Otec)': 1516518,
  'Μινώταυρος': 848700,
  'Μινώταυρος (Minotaur)': 848700,
  'Ένας Γιος (A Son / Un hijo)': 1396368, // Un hijo (2026) του Nacho La Casa, όχι το "Son of a Gun" // Minotaure (2026) του Zvyagintsev, όχι οι παλιότεροι "Minotaur"
};
