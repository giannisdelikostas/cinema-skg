# more-sync

Διαβάζει το πρόγραμμα των κινηματογράφων από το more.com (με τον Google Chrome του υπολογιστή)
και το στέλνει στο site. Το site το χρησιμοποιεί μόνο για μέρες που δεν έχουν ακόμα το
thessalonikiguide και το flix (συνήθως η επόμενη εβδομάδα από Πέμπτη).

Ποιες σελίδες διαβάζει τις ορίζει το site (`lib/more.js` → `MORE_PAGES`).

## Εγκατάσταση (μία φορά)

Χρειάζεται Node.js και Google Chrome (υπάρχουν ήδη).

```
cd C:\Users\giann\cinema-app\scripts\more-sync
npm install
powershell -ExecutionPolicy Bypass -File new-secret.ps1
                              (φτιάχνει .env + μυστικό στο πρόχειρο -> Vercel: MORE_IMPORT_SECRET, Production + Preview)
node more-sync.mjs --dry      (δοκιμή: μόνο διάβασμα)
node more-sync.mjs            (διάβασμα + αποστολή)
powershell -ExecutionPolicy Bypass -File install-task.ps1
```

Το αποτέλεσμα κάθε εκτέλεσης γράφεται στο `more-sync.log`.
Τρέχει κάθε μέρα 17:30 και 23:00. Ο υπολογιστής πρέπει να είναι ανοιχτός· αν ήταν κλειστός
ή σε αναστολή στην ώρα του, τρέχει μόλις ανοίξει (ποτέ δεν ξυπνά τον υπολογιστή).
