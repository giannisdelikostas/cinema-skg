# Cinema SKG

Το πρόγραμμα των κινηματογράφων της Θεσσαλονίκης σε μία σελίδα — https://cinema-skg.vercel.app

Δίνει βάρος στους κινηματογράφους της πόλης (Ολύμπιον, Βακούρα, Μακεδονικόν, Κολοσσαίον, Απόλλων κ.ά.).
Τα multiplex (ODEON Πλατεία, Village Cosmos, Village Μακεδονία, Cineplexx) εμφανίζονται στην αρχική μόνο με
τον διακόπτη «Multiplex».

## Τι έχει το site

- **Αρχική:** πρόγραμμα ανά μέρα και κινηματογράφο, μία κάρτα ανά ταινία, παράθυρο ταινίας με ώρες, αίθουσες,
  τιμές, οδηγίες/κλήση, ημερολόγιο και κοινοποίηση. «Ταινίες της εβδομάδας» (υπολογιστής) και «Προσεχώς».
- **Σελίδα ταινίας:** `/tainia/<όνομα>` — όλες οι προβολές της ταινίας σε όλους τους κινηματογράφους.
- **Σελίδα κινηματογράφου:** `/kinimatografos/<όνομα>` — πρόγραμμα, τιμές, χάρτης.
- **Χάρτης:** `/kinimatografoi` — όλοι οι κινηματογράφοι σε χάρτη (OpenStreetMap, χωρίς κλειδί).
- **Εφαρμογή (PWA):** εγκαθίσταται στο κινητό από τον browser.
- **Για τη Google:** `sitemap.xml`, `robots.txt`, structured data (JSON-LD) για ταινίες, προβολές και κινηματογράφους.

## Από πού έρχεται το πρόγραμμα

Το πρόγραμμα ξαναδιαβάζεται κάθε ώρα. Για κάθε μέρα κρατάμε την καλύτερη πηγή και οι υπόλοιπες
συμπληρώνουν μόνο μέρες που λείπουν.

| Πηγή | Για ποιους | Σημειώσεις |
| --- | --- | --- |
| thessalonikiguide.gr | κινηματογράφοι της πόλης | Η κύρια πηγή· ανεβάζει τη νέα εβδομάδα (από Πέμπτη) αργά. |
| flix.gr | οι περισσότεροι | Εβδομαδιαίο πρόγραμμα χωρίς ημερομηνίες· συμπληρώνει κενά. |
| filmfestival.gr | Ολύμπιον, Π. Ζάννας | Ημερολόγιο του Φεστιβάλ (JSON). |
| Επίσημα sites | ODEON, Village, Cineplexx | Η κύρια πηγή για τα multiplex (ακριβέστερη, με τη νέα εβδομάδα νωρίς). |
| more.com | Βακούρα, Μακεδονικόν, Ολύμπιον | Το διαβάζει script στον υπολογιστή (δες παρακάτω)· έχει τη νέα εβδομάδα νωρίς. |
| `data/specialScreenings.js` | χειροκίνητα | Ειδικές/δωρεάν προβολές που δεν υπάρχουν αλλού. |

Τις πληροφορίες ταινίας (αφίσα, περίληψη, βαθμολογία, ηθοποιοί) τις δίνει το TMDB.
Στο `https://cinema-skg.vercel.app/api/movies` φαίνεται το πρόγραμμα σε JSON και, στο `sources`,
ποια πηγή έδωσε ποιες μέρες σε κάθε κινηματογράφο.

## Ρύθμιση (μία φορά)

Στο Vercel → Project → Settings → **Environment Variables** (Production + Preview), μετά Redeploy:

| Μεταβλητή | Τι είναι |
| --- | --- |
| `TMDB_API_KEY` | Κλειδί του TMDB (v3). Ποτέ μέσα στον κώδικα. |
| `ADMIN_PASSWORD` | Ο κωδικός της σελίδας `/admin`. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis· μπαίνουν αυτόματα από Vercel → Storage → Upstash for Redis. |
| `MORE_IMPORT_SECRET` | Κοινό μυστικό με το script του more.com (ίδιο και στο `scripts/more-sync/.env`). |

**Τοπικά:** φτιάξε ένα αρχείο `.env.local` με τις ίδιες μεταβλητές. Τα αρχεία `.env*` δεν ανεβαίνουν στο GitHub.

## Συνηθισμένες δουλειές

**HOT ΠΡΟΣΕΧΩΣ (σελίδα `/admin`):** συνδέσου με τον κωδικό και διάλεξε με τον διακόπτη ποιες ταινίες του
[filmy.gr – Προσεχώς](https://www.filmy.gr/to-be-released-in-greece/) εμφανίζονται. Αν το TMDB βρει λάθος ταινία,
γράψε το σωστό TMDB id ή επικόλλησε το link της ταινίας από το themoviedb.org. Ταινίες που δεν είναι στο filmy
μπαίνουν στο `data/upcomingMovies.js`. Κάθε ταινία φεύγει μόνη της όταν κυκλοφορήσει.

**Ειδική/δωρεάν προβολή:** πρόσθεσέ τη στο `data/specialScreenings.js` (κινηματογράφος, μέρα, ώρα, τίτλος,
TMDB id). Αν κάποια πηγή δείχνει την ίδια προβολή (ίδια μέρα και ώρα), εμφανίζεται μόνο η δική μας.

**Λάθος ταινία ή αφίσα από το TMDB:** διόρθωση στο `lib/tmdbOverrides.js` (σωστό id ανά τίτλο ή σωστή αφίσα ανά id).

**Νέος κινηματογράφος:** στο `lib/cinemas.js` (όνομα, logo στο `public/`, σελίδα thessalonikiguide, flix id,
διεύθυνση, τηλέφωνο, συντεταγμένες, τιμές).

## Το script του more.com

Το more.com δεν αφήνει servers να το διαβάσουν, οπότε το διαβάζει ένα script στον υπολογιστή (Windows)
κάθε μέρα στις 17:30 και 23:00 και στέλνει τις προβολές στο site. Οδηγίες εγκατάστασης και χειροκίνητης
εκτέλεσης: [`scripts/more-sync/README.md`](scripts/more-sync/README.md).

## Τοπική εκτέλεση

```bash
npm install
npm run dev
```

Άνοιξε http://localhost:3000

## Πού είναι τι

| Αρχείο | Τι κάνει |
| --- | --- |
| `lib/cinemas.js` | Οι κινηματογράφοι: όνομα, logo, πηγές, εισιτήρια, διεύθυνση, τηλέφωνο, συντεταγμένες, τιμές, multiplex. |
| `lib/schedule.js` | Μαζεύει το πρόγραμμα από όλες τις πηγές και το ενώνει. |
| `lib/flix.js` | flix.gr και συμπλήρωση των μερών που λείπουν. |
| `lib/filmfestival.js` | Ολύμπιον / Π. Ζάννας από το filmfestival.gr. |
| `lib/official.js` | Τα επίσημα sites των multiplex (ODEON, Village, Cineplexx). |
| `lib/more.js` | Οι προβολές που στέλνει το script του more.com. |
| `lib/specialScreenings.js`, `data/specialScreenings.js` | Ειδικές/δωρεάν προβολές. |
| `lib/tmdb.js`, `lib/tmdbDetails.js`, `lib/tmdbOverrides.js` | TMDB: αναζήτηση, λεπτομέρειες ταινίας, χειροκίνητες διορθώσεις. |
| `lib/catalog.js` | Οι ταινίες ομαδοποιημένες (για τις σελίδες ταινιών και το sitemap). |
| `lib/halls.js` | Ονόματα αιθουσών (Αίθ. 6 VMAX, Π. Ζάννας, μεταγλ./υποτ.). |
| `lib/films.js`, `lib/dates.js` | Κλειδιά/links ταινιών και ημερομηνίες/ώρες (ώρα Ελλάδας, μεταμεσονύχτιες). |
| `lib/newFilms.js` | Το σήμα «ΝΕΑ» στις αφίσες. |
| `lib/structuredData.js`, `lib/share.js` | JSON-LD και links κοινοποίησης. |
| `lib/hot.js`, `lib/hotStore.js`, `lib/filmy.js`, `lib/adminAuth.js` | HOT ΠΡΟΣΕΧΩΣ, filmy.gr, αποθήκευση στο Upstash, σύνδεση admin. |
| `app/page.js`, `app/components/CinemaApp.js` | Η αρχική σελίδα (server) και το UI της. |
| `app/components/*` | Slider εβδομάδας, Προσεχώς, χάρτης, κοινό header/footer, PWA. |
| `app/tainia/`, `app/kinimatografos/`, `app/kinimatografoi/` | Σελίδες ταινιών, κινηματογράφων και ο χάρτης. |
| `app/m/` | Σελίδες κοινοποίησης με εικόνα προεπισκόπησης. |
| `app/api/movies`, `app/api/tmdb`, `app/api/ics`, `app/api/more-import` | Πρόγραμμα σε JSON, TMDB, αρχείο ημερολογίου, παραλαβή από το more.com. |
| `app/admin/` | Η σελίδα διαχείρισης του HOT ΠΡΟΣΕΧΩΣ. |
| `app/sitemap.js`, `app/robots.js`, `app/manifest.js`, `public/sw.js` | Sitemap, robots, PWA. |
| `scripts/more-sync/` | Το script του more.com για τον υπολογιστή. |

## Πώς γίνονται οι αλλαγές

Κάθε αλλαγή γίνεται σε νέο branch → pull request → το Vercel φτιάχνει preview για έλεγχο →
merge στο `main` → ανεβαίνει αυτόματα στο live site. Το `main` προστατεύεται από διαγραφή και force push.
