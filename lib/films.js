// Κλειδιά ταινιών, κοινά για server και browser.

// Η ίδια ταινία σε πολλούς κινηματογράφους: ελληνικός τίτλος χωρίς παρένθεση, τόνους και σημεία.
export const filmKey = (title) =>
  String(title).replace(/\([^)]*\)/g, ' ').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-ZΑ-Ω0-9]+/g, ' ').trim();

export const slug = (text) =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

// Μία ταινία σε έναν κινηματογράφο, π.χ. "bakoura-rose" (χρησιμοποιείται στα links κοινοποίησης).
export const movieKey = (m) => `${m.cinemaId.toLowerCase()}-${slug(m.title)}`;

// Ελληνικά -> λατινικά (greeklish), για διευθύνσεις μόνο με λατινικούς χαρακτήρες.
// (Οι σελίδες με ελληνικά στη διεύθυνση δεν αποθηκεύονται σωστά στην cache της Vercel.)
const GREEKLISH = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x',
  ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o',
};
const greeklish = (text) => text.replace(/ου/g, 'ou').replace(/[α-ως]/g, (c) => GREEKLISH[c] ?? c);

// Κλειδί για τα links κοινοποίησης, μόνο λατινικά: π.χ. "bakoura-ovolos".
export const shareKey = (m) => `${m.cinemaId.toLowerCase()}-${greeklish(slug(m.title)).replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')}`;

// Σελίδα κοινοποίησης μιας προβολής: /m/<ταινία>/<μέρα>. Έχει δική της προεπισκόπηση (αφίσα, ώρες).
export const sharePath = (m, day) => `/m/${shareKey(m)}/${day}`;

// Σελίδα ταινίας: /tainia/<slug>. Μία σελίδα για την ταινία σε όλους τους κινηματογράφους,
// με κλειδί τον ελληνικό τίτλο (ίδιο με το filmKey) σε λατινικά: "Βεεμωθ! (Behemoth!)" -> "veemoth".
export const filmSlug = (title) =>
  greeklish(slug(String(title).replace(/\([^)]*\)/g, ' ').replace(/\s+μεταγλ\.?\s*$/i, '')))
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'tainia';
export const filmPath = (title) => `/tainia/${filmSlug(title)}`;
