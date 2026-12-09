import SiteShell from '@/app/components/SiteShell';
import CinemaMap from '@/app/components/CinemaMap';
import { CINEMAS, cinemaPath } from '@/lib/cinemas';
import { getCatalog } from '@/lib/catalog';

export const revalidate = 3600;

export const metadata = {
  title: 'Κινηματογράφοι Θεσσαλονίκης – Χάρτης & προγράμματα | Cinema SKG',
  description: 'Όλοι οι κινηματογράφοι της Θεσσαλονίκης σε έναν χάρτη: θερινά, χειμερινά και multiplex, με διευθύνσεις, τιμές και το πρόγραμμα του καθενός.',
  alternates: { canonical: '/kinimatografoi' },
};

async function filmCounts() {
  try {
    const { films } = await getCatalog();
    const counts = new Map();
    for (const f of films) for (const m of f.movies) counts.set(m.cinemaId, (counts.get(m.cinemaId) ?? 0) + 1);
    return counts;
  } catch {
    return new Map();
  }
}

function Card({ cinema, count }) {
  return (
    <li className="min-w-0">
      <a href={cinemaPath(cinema)} className="flex items-center gap-4 p-4 rounded-2xl border border-[#1E222C] bg-[#151922]/60 hover:border-[#FACC15] transition-colors">
        <img src={cinema.logo} alt="" className="w-14 h-14 rounded-full object-cover border border-[#2A2F3A]" />
        <div className="min-w-0">
          <p className="font-extrabold tracking-wide">{cinema.name}</p>
          {cinema.address && <p className="text-sm text-[#94A3B8] truncate">{cinema.address}</p>}
          <p className="text-xs text-[#FACC15] mt-1">{count ? `${count} ${count === 1 ? 'ταινία' : 'ταινίες'}` : 'Χωρίς πρόγραμμα αυτή τη στιγμή'}</p>
        </div>
      </a>
    </li>
  );
}

export default async function CinemasIndex() {
  const counts = await filmCounts();
  const groups = [
    { title: 'Κινηματογράφοι της πόλης', list: CINEMAS.filter((c) => !c.multiplex) },
    { title: 'Multiplex', list: CINEMAS.filter((c) => c.multiplex) },
  ];
  return (
    <SiteShell active="cinemas">
      <h1 className="text-3xl md:text-5xl font-extrabold">
        Κινηματογράφοι <span className="text-[#FACC15]">Θεσσαλονίκης</span>
      </h1>
      <p className="mt-2 text-[#94A3B8]">Πάτα ένα σημάδι στον χάρτη ή μια κάρτα για το πρόγραμμα, τις τιμές και οδηγίες.</p>

      <div className="mt-6 rounded-3xl overflow-hidden border border-[#1E222C]">
        <CinemaMap cinemas={CINEMAS.filter((c) => c.lat)} height={460} />
      </div>

      {groups.map((g) => (
        <section key={g.title} className="mt-10">
          <h2 className="text-xl md:text-2xl font-extrabold mb-4">{g.title}</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.list.map((c) => <Card key={c.id} cinema={c} count={counts.get(c.id)} />)}
          </ul>
        </section>
      ))}
    </SiteShell>
  );
}
