// Οι πηγές γράφουν την αίθουσα με διάφορους τρόπους, μερικές φορές μαζί με σημειώσεις:
// "Αίθουσα 1", "Αίθουσα 1 – Είσοδος 4€ *", "Παύλος Ζάννας", "Ολύμπιον", "(Μεταγλ.)",
// "Δωρεάν προβολή – …". Από εκεί κρατάμε μόνο ό,τι αφορά τον θεατή.
//   name:   για το παράθυρο ταινίας ("Αίθ. 1", "Π. Ζάννας")
//   short:  για τις ώρες πάνω στην αφίσα ("Α1", "Α1 - IMAX", "Ζάννας", "Ολύμπιον")
//   dubbed: μεταγλωττισμένη προβολή
export function hallInfo(raw) {
  const text = String(raw || '');
  const dubbed = /μεταγλ/i.test(text);
  const subtitled = /υποτ/i.test(text);
  // Multiplex: "Αίθουσα 6 Vmax", "Αίθουσα 10 Comfort", "Αίθουσα 09 KIDS", "Αίθουσα 1 IMAX"
  // Χωρίς τόνους, ώστε να πιάνει και το "ΑΙΘΟΥΣΑ 10 COMFORT" του flix.
  const bare = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const numbered = bare.match(/αιθουσα\s*0*(\d+)\s*([A-Za-z][A-Za-z0-9 ]*?)?\s*(?:\(|–|-|$)/i);
  if (numbered) {
    const format = numbered[2] ? numbered[2].trim() : '';
    const pretty = format ? ` ${format.length <= 4 ? format.toUpperCase() : format[0].toUpperCase() + format.slice(1).toLowerCase()}` : '';
    return { name: `Αίθ. ${numbered[1]}${pretty}`, short: `Α${numbered[1]}${pretty ? ` -${pretty}` : ''}`, dubbed, subtitled, format: format || null };
  }
  if (/ζάνν?α|ζαννα/i.test(text)) return { name: 'Π. Ζάννας', short: 'Ζάννας', dubbed, subtitled };
  if (/^\s*ολ[υύ]μπιον\s*$/i.test(text)) return { name: 'Ολύμπιον', short: 'Ολύμπιον', dubbed, subtitled };
  return { name: null, short: null, dubbed, subtitled };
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
