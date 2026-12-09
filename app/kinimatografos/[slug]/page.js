import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteShell from '@/app/components/SiteShell';
import CinemaMap from '@/app/components/CinemaMap';
import { CINEMAS, cinemaBySlug, cinemaPath, formatPhone, mapsUrl, offersOn, telUrl } from '@/lib/cinemas';
import { isoToFullDayLabel } from '@/lib/dates';
import { filmPath } from '@/lib/films';
import { hallInfo } from '@/lib/halls';
import { getCatalog } from '@/lib/catalog';
import { jsonLdString, SITE_URL } from '@/lib/structuredData';

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => CINEMAS.map((c) => ({ slug: c.slug }));

const DAYS_SHOWN = 7;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const cinema = cinemaBySlug(slug);
  if (!cinema) return {};
  const title = `${cinema.name} – Πρόγραμμα & ώρες προβολής`;
  const description = `Τι παίζει σήμερα ο κινηματογράφος ${cinema.name} στη Θεσσαλονίκη: ταινίες, ώρες προβολής, τιμές εισιτηρίων, διεύθυνση και χάρτης.`;
  return {
    title: `${title} | Cinema SKG`,
    description,
    alternates: { canonical: cinemaPath(cinema) },
    openGraph: { title, description, siteName: 'Cinema SKG', locale: 'el_GR', url: cinemaPath(cinema), images: [{ url: cinema.logo }] },
  };
}

async function loadSchedule() {
  try {
    return await getCatalog();
  } catch {
    return null;
  }
}

export default async function CinemaPage({ params }) {
  const { slug } = await params;
  const cinema = cinemaBySlug(slug);
  if (!cinema) notFound();

  const catalog = await loadSchedule();
  const today = catalog?.todayIso;
  // Οι ταινίες αυτού του κινηματογράφου, μαζί με το slug της σελίδας τους.
  const rows = (catalog?.films ?? []).flatMap((f) =>
    f.movies.filter((m) => m.cinemaId === cinema.id).map((m) => ({ film: f, movie: m }))
  );
  const days = [...new Set(rows.flatMap((r) => Object.keys(r.movie.showtimes)))]
    .filter((d) => !today || d >= today)
    .sort()
    .slice(0, DAYS_SHOWN);
  const offersToday = offersOn(cinema, today);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MovieTheater',
    name: cinema.name,
    url: `${SITE_URL}${cinemaPath(cinema)}`,
    image: `${SITE_URL}${cinema.logo}`,
    ...(cinema.address ? { address: cinema.address } : {}),
    ...(cinema.phone ? { telephone: `+30${cinema.phone}` } : {}),
    ...(cinema.lat ? { geo: { '@type': 'GeoCoordinates', latitude: cinema.lat, longitude: cinema.lng } } : {}),
  };

  const action = 'min-h-11 flex items-center px-5 rounded-2xl border border-[#2A2F3A] font-semibold hover:border-[#FACC15] hover:text-[#FACC15]';

  return (
    <SiteShell active="cinemas">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

      <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <img src={cinema.logo} alt="" className="w-20 h-20 md:w-24 md:h-24 rounded-full object-cover border-2 border-[#FACC15]" />
            <div>
              <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">{cinema.name}</h1>
              {cinema.address && <p className="mt-1 text-[#CBD5E1]">{cinema.address}</p>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {mapsUrl(cinema) && <a href={mapsUrl(cinema)} target="_blank" rel="noopener noreferrer" className={action}>Οδηγίες</a>}
            {telUrl(cinema) && <a href={telUrl(cinema)} className={action}>Κλήση {formatPhone(cinema.phone)}</a>}
            {cinema.tickets && (
              <a href={cinema.tickets} target="_blank" rel="noopener noreferrer"
                className="min-h-11 flex items-center px-5 rounded-2xl bg-[#FACC15] text-[#0B0D12] font-extrabold hover:bg-[#FDE047]">
                Εισιτήρια
              </a>
            )}
          </div>

          {cinema.prices?.length > 0 && (
            <section aria-labelledby="prices" className="rounded-2xl border border-[#1E222C] bg-[#151922]/60 p-5">
              <h2 id="prices" className="font-extrabold text-lg">Τιμές εισιτηρίων</h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {cinema.prices.map((p) => (
                  <li key={p.label} className="flex justify-between gap-4">
                    <span className="text-[#CBD5E1]">
                      {p.label}
                      {offersToday.includes(p) && <span className="ml-2 px-1.5 py-0.5 rounded bg-[#22C55E] text-[#0B0D12] text-[11px] font-extrabold">ΣΗΜΕΡΑ</span>}
                    </span>
                    <span className="font-extrabold tabular-nums">{p.price}</span>
                  </li>
                ))}
              </ul>
              {cinema.pricesNote && <p className="mt-3 text-xs text-[#94A3B8]">{cinema.pricesNote}</p>}
            </section>
          )}
        </div>

        {cinema.lat && (
          <div className="rounded-2xl overflow-hidden border border-[#1E222C]">
            <CinemaMap cinemas={[cinema]} height={320} zoom={16} linkToPages={false} />
          </div>
        )}
      </div>

      <section aria-labelledby="programme" className="mt-12">
        <h2 id="programme" className="text-2xl md:text-3xl font-extrabold">Πρόγραμμα</h2>
        {!days.length && (
          <p className="mt-4 text-[#94A3B8]">
            Δεν υπάρχει ανακοινωμένο πρόγραμμα αυτή τη στιγμή. Δες το <Link href="/" className="text-[#FACC15] underline">πρόγραμμα όλων των κινηματογράφων</Link>.
          </p>
        )}
        <div className="mt-6 flex flex-col gap-10">
          {days.map((day) => {
            const list = rows.filter((r) => r.movie.showtimes[day]?.length);
            return (
              <div key={day}>
                <h3 className="text-lg font-extrabold mb-4">{day === today ? `Σήμερα, ${isoToFullDayLabel(day)}` : isoToFullDayLabel(day)}</h3>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map(({ film, movie }) => (
                    <li key={movie.id} className="flex gap-3 p-3 rounded-2xl border border-[#1E222C] bg-[#151922]/60">
                      <a href={filmPath(film.title)} className="shrink-0">
                        {film.poster
                          ? <img src={film.poster} alt="" className="w-16 h-24 rounded-lg object-cover border border-[#2A2F3A]" loading="lazy" />
                          : <span className="block w-16 h-24 rounded-lg bg-[#1E222C]" />}
                      </a>
                      <div className="min-w-0 flex flex-col gap-2">
                        <a href={filmPath(film.title)} className="font-extrabold leading-snug hover:text-[#FACC15]">{film.title}</a>
                        <div className="flex flex-wrap gap-1.5">
                          {movie.showtimes[day].map((s, i) => {
                            const info = hallInfo(s.hall);
                            const extra = [cinema.multiplex && info.short, info.dubbed && 'Μεταγλ.'].filter(Boolean).join(' · ');
                            return (
                              <span key={`${s.time}-${i}`} className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#0B0D12] text-xs font-extrabold tabular-nums">
                                {s.time}{extra && <span className="font-semibold"> · {extra}</span>}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </SiteShell>
  );
}
