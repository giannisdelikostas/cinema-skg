import { revalidatePath, revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'node:crypto';
import { MORE_PAGES, MORE_TAG, saveMoreImport } from '@/lib/more';
import { storeConfigured } from '@/lib/hotStore';

// Παραλαβή προγράμματος από το script more-sync (scripts/more-sync) που τρέχει στον υπολογιστή.
//   GET  -> ποιες σελίδες more.com να διαβάσει (για να μη χρειάζεται αλλαγή στο script όταν προσθέτουμε σινεμά)
//   POST -> { fetchedAt, pages: [{ cinemaId, rows: [{ date, time, title, venue }] }] }
//           με header "Authorization: Bearer <MORE_IMPORT_SECRET>"
export const dynamic = 'force-dynamic';

const MAX_ROWS = 400;
const str = (v) => (typeof v === 'string' ? v.slice(0, 300) : '');

function authorized(request) {
  const secret = process.env.MORE_IMPORT_SECRET;
  if (!secret) return false;
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET() {
  return Response.json({ pages: Object.entries(MORE_PAGES).map(([cinemaId, url]) => ({ cinemaId, url })) });
}

export async function POST(request) {
  if (!authorized(request)) return Response.json({ error: 'Μη εξουσιοδοτημένο' }, { status: 401 });
  if (!storeConfigured()) return Response.json({ error: 'Το Upstash δεν έχει συνδεθεί' }, { status: 500 });

  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.pages)) return Response.json({ error: 'Λάθος μορφή' }, { status: 400 });

  // Κρατάμε μόνο γνωστούς κινηματογράφους και σελίδες που έφεραν γραμμές (μια άδεια σελίδα, π.χ.
  // μπλοκαρισμένη, δεν σβήνει τα προηγούμενα δεδομένα).
  const pages = body.pages
    .filter((p) => p && MORE_PAGES[p.cinemaId] && Array.isArray(p.rows) && p.rows.length)
    .map((p) => ({
      cinemaId: p.cinemaId,
      rows: p.rows.slice(0, MAX_ROWS).map((r) => ({ date: str(r?.date), time: str(r?.time), title: str(r?.title), venue: str(r?.venue) })),
    }));
  if (!pages.length) return Response.json({ ok: true, saved: 0, note: 'Καμία σελίδα με προβολές' });

  const fetchedAt = new Date().toISOString();
  await saveMoreImport(pages, fetchedAt);
  // Η αρχική και το /api/movies ξαναφτιάχνονται με τα νέα δεδομένα στο επόμενο άνοιγμα.
  revalidateTag(MORE_TAG, { expire: 0 });
  revalidatePath('/');
  revalidatePath('/api/movies');
  return Response.json({ ok: true, saved: pages.map((p) => ({ cinemaId: p.cinemaId, rows: p.rows.length })), fetchedAt });
}
