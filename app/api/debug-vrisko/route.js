// ΠΡΟΣΩΡΙΝΟ: έλεγχος αν το vrisko.gr απαντά στη Vercel. Θα αφαιρεθεί.
export const dynamic = 'force-dynamic';
export async function GET() {
  const url = 'https://www.vrisko.gr/cinema/aithouses/bakoyra/thessaloniki/';
  const out = [];
  for (const ua of ['Mozilla/5.0 (compatible; CinemaSKG/1.0; +https://cinema-skg.vercel.app)', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36']) {
    try {
      const res = await fetch(url, { cache: 'no-store', redirect: 'manual', headers: { 'User-Agent': ua, 'Accept-Language': 'el-GR,el;q=0.9' }, signal: AbortSignal.timeout(15000) });
      const text = await res.text();
      out.push({ ua: ua.slice(0, 40), status: res.status, location: res.headers.get('location'), server: res.headers.get('server'), length: text.length, blocks: (text.match(/cinema-movie-inner-container/g) || []).length, title: (text.match(/<title>([^<]*)/) || [])[1] });
    } catch (e) {
      out.push({ ua: ua.slice(0, 40), error: String(e) });
    }
  }
  return Response.json(out);
}
