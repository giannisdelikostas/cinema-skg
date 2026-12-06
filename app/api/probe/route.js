// ΠΡΟΣΩΡΙΝΟ: έλεγχος αν το flix.gr απαντά στη Vercel.
export const dynamic = 'force-dynamic';
export async function GET() {
  const out = [];
  for (const url of ['https://flix.gr/theatres/45', 'https://flix.gr/robots.txt']) {
    try {
      const res = await fetch(url, { cache: 'no-store', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CinemaSKG/1.0; +https://cinema-skg.vercel.app)' }, signal: AbortSignal.timeout(15000) });
      const text = await res.text();
      out.push({ url, status: res.status, server: res.headers.get('server'), length: text.length, timetables: (text.match(/class="timetable"/g) || []).length, robots: url.endsWith('robots.txt') ? text.slice(0, 600) : undefined });
    } catch (e) {
      out.push({ url, error: String(e) });
    }
  }
  return Response.json(out);
}
