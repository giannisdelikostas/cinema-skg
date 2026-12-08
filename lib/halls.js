// Οι πηγές γράφουν την αίθουσα με διάφορους τρόπους, μερικές φορές μαζί με σημειώσεις:
// "Αίθουσα 1", "Αίθουσα 1 – Είσοδος 4€ *", "Παύλος Ζάννας", "Ολύμπιον", "(Μεταγλ.)",
// "Δωρεάν προβολή – …". Από εκεί κρατάμε μόνο ό,τι αφορά τον θεατή.
//   name:   για το παράθυρο ταινίας ("Αίθ. 1", "Π. Ζάννας")
//   short:  για τις ώρες πάνω στην αφίσα ("Α1", "Ζάννας")
//   dubbed: μεταγλωττισμένη προβολή
export function hallInfo(raw) {
  const text = String(raw || '');
  const dubbed = /μεταγλ/i.test(text);
  const numbered = text.match(/Αίθουσα\s*(\d+)/i);
  if (numbered) return { name: `Αίθ. ${numbered[1]}`, short: `Α${numbered[1]}`, dubbed };
  if (/ζάνν?α|ζαννα/i.test(text)) return { name: 'Π. Ζάννας', short: 'Ζάννας', dubbed };
  if (/^\s*ολ[υύ]μπιον\s*$/i.test(text)) return { name: 'Ολύμπιον', short: 'Ολύμπ.', dubbed };
  return { name: null, short: null, dubbed };
}

// Ποιοι κινηματογράφοι έχουν πάνω από μία αίθουσα στο πρόγραμμα (μόνο σε αυτούς δείχνουμε αίθουσα).
export function multiHallCinemas(movies) {
  const halls = new Map();
  for (const m of movies) {
    for (const slots of Object.values(m.showtimes)) {
      for (const s of slots) {
        const { name } = hallInfo(s.hall);
        if (!name) continue;
        if (!halls.has(m.cinemaId)) halls.set(m.cinemaId, new Set());
        halls.get(m.cinemaId).add(name);
      }
    }
  }
  return new Set([...halls].filter(([, names]) => names.size > 1).map(([id]) => id));
}
