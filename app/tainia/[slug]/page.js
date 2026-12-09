import { notFound } from 'next/navigation';
import SiteShell from '@/app/components/SiteShell';
import { cinemaById, cinemaPath } from '@/lib/cinemas';
import { athensDateTime, isoToFullDayLabel } from '@/lib/dates';
import { filmPath, movieKey } from '@/lib/films';
import { hallInfo, multiHallCinemas } from '@/lib/halls';
import { findFilm } from '@/lib/catalog';
import { jsonLdString, SITE_URL } from '@/lib/structuredData';
import { movieDetails } from '@/lib/tmdbDetails';

// Σελίδα ταινίας: όλες οι προβολές της σε όλους τους κινηματογράφους, για τις επόμενες μέρες.
// Υπάρχει για τη Google και για όποιον μπει απευθείας. Στο site, ένα κλικ σε αφίσα ανοίγει
// το γνωστό παράθυρο ταινίας· από εκεί υπάρχει link προς αυτή τη σελίδα.
export const revalidate = 3600;
export const dynamicParams = true;
export const generateStaticParams = () => [];

const DAYS_SHOWN = 8;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { film } = await findFilm(slug);
  if (!film) return { title: 'Η ταινία δεν παίζεται | Cinema SKG', robots: { index: false } };
  const names = [...new Set(film.movies.map((m) => cinemaById(m.cinemaId)?.name ?? m.cinema))];
  const title = `${film.title} – Ώρες προβολής στη Θεσσαλονίκη`;
  const description = `Πού παίζεται η ταινία ${film.title} στη Θεσσαλονίκη: ${names.join(', ')}. Ώρες προβολής, αίθουσες, τιμές και εισιτήρια.`;
  return {
    title: `${title} | Cinema SKG`,
    description,
    alternates: { canonical: filmPath(film.title) },
    openGraph: {
      title,
      description,
      type: 'video.movie',
      siteName: 'Cinema SKG',
      locale: 'el_GR',
      url: filmPath(film.title),
      ...(film.poster ? { images: [{ url: film.poster, width: 500, height: 750, alt: film.title }] } : {}),
    },
    twitter: { card: 'summary_large_image', title, description, ...(film.poster ? { images: [film.poster] } : {}) },
  };
}

function TimeChip({ slot, showHall }) {
  const info = hallInfo(slot.hall);
  const extra = [showHall && info.name, info.dubbed && 'Μεταγλ.', !info.dubbed && info.subtitled && 'Υποτ.'].filter(Boolean).join(' · ');
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FACC15] text-[#0B0D12] text-sm font-extrabold tabular-nums">
      {slot.time}
      {extra && <span className="font-semibold text-[12px]">· {extra}</span>}
    </span>
  );
}

export default async function FilmPage({ params }) {
  const { slug } = await params;
  const { film, catalog } = await findFilm(slug);
  if (!film) notFound();

  const details = await movieDetails(film.tmdbId);
  const multiHall = multiHallCinemas(film.movies);
  const days = film.days.slice(0, DAYS_SHOWN);
  const poster = details?.posterHd || film.poster;
  const first = film.movies[0];
  const appLink = `/?${new URLSearchParams({ day: film.days[0], cinema: first.cinemaId.toLowerCase(), movie: movieKey(first) })}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Movie',
        name: film.title,
        url: `${SITE_URL}${filmPath(film.title)}`,
        ...(poster ? { image: poster } : {}),
        ...(details?.overview ? { description: details.overview } : {}),
        ...(details?.directors?.length ? { director: details.directors.map((name) => ({ '@type': 'Person', name })) } : {}),
        ...(details?.genres?.length ? { genre: details.genres } : {}),
      },
      ...film.movies.flatMap((m) => {
        const cinema = cinemaById(m.cinemaId);
        return days.flatMap((day) =>
          (m.showtimes[day] || []).map((s) => ({
            '@type': 'ScreeningEvent',
            name: film.title,
            startDate: athensDateTime(day, s.time),
            location: { '@type': 'MovieTheater', name: cinema?.name ?? m.cinema, ...(cinema?.address ? { address: cinema.address } : {}) },
            workPresented: { '@type': 'Movie', name: film.title },
            ...(m.ticketsUrl ? { offers: { '@type': 'Offer', url: m.ticketsUrl } } : {}),
          }))
        );
      }),
    ],
  };

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

      <article>
        <div className="relative rounded-3xl overflow-hidden border border-[#1E222C] bg-[#151922]">
          {details?.backdrop && (
            <img src={details.backdrop} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover opacity-20" />
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#0B0D12] via-[#0B0D12]/85 to-[#0B0D12]/40" />
          <div className="relative grid gap-6 md:gap-10 p-5 md:p-10 md:grid-cols-[260px_1fr]">
            {poster && (
              <img src={poster} alt={`Αφίσα: ${film.title}`} className="w-44 md:w-full mx-auto md:mx-0 rounded-2xl border border-[#2A2F3A] shadow-2xl" />
            )}
            <div className="flex flex-col gap-4 min-w-0">
              {film.free && (
                <span className="self-start px-2.5 py-1 rounded-lg bg-[#22C55E] text-[#0B0D12] text-xs font-extrabold tracking-wide">ΔΩΡΕΑΝ ΠΡΟΒΟΛΗ</span>
              )}
              <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">{film.title}</h1>
              {details && (
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#CBD5E1]">
                  {details.rating ? <span><span className="text-[#FACC15]">★</span> {details.rating.toFixed(1)}</span> : null}
                  {details.year && <span>{details.year}</span>}
                  {details.runtime && <span>{details.runtime}′</span>}
                  {details.genres.length > 0 && <span>{details.genres.join(', ')}</span>}
                </p>
              )}
              {details?.overview && <p className="text-[#CBD5E1] leading-relaxed max-w-3xl">{details.overview}</p>}
              {details?.directors?.length > 0 && (
                <p className="text-sm"><span className="text-[#94A3B8]">Σκηνοθεσία: </span>{details.directors.join(', ')}</p>
              )}
              {details?.cast?.length > 0 && (
                <p className="text-sm"><span className="text-[#94A3B8]">Πρωταγωνιστούν: </span>{details.cast.join(', ')}</p>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <a href={appLink} className="min-h-11 flex items-center px-5 rounded-2xl bg-[#FACC15] text-[#0B0D12] font-extrabold hover:bg-[#FDE047]">
                  Δες το στο πρόγραμμα
                </a>
                {(details?.trailerUrl || first.youtubeUrl) && (
                  <a href={details?.trailerUrl || first.youtubeUrl} target="_blank" rel="noopener noreferrer"
                    className="min-h-11 flex items-center px-5 rounded-2xl border border-[#2A2F3A] font-semibold hover:border-[#FACC15]">
                    Trailer
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <section aria-labelledby="where" className="mt-10 md:mt-14">
          <h2 id="where" className="text-2xl md:text-3xl font-extrabold">
            Πού και πότε παίζεται <span className="text-[#FACC15]">στη Θεσσαλονίκη</span>
          </h2>
          <p className="mt-2 text-sm text-[#94A3B8]">
            {film.movies.length === 1 ? 'Σε 1 κινηματογράφο' : `Σε ${film.movies.length} κινηματογράφους`} · ενημέρωση κάθε ώρα
          </p>

          <div className="mt-6 flex flex-col gap-8">
            {days.map((day) => {
              const rows = film.movies.filter((m) => m.showtimes[day]?.length);
              if (!rows.length) return null;
              return (
                <div key={day}>
                  <h3 className="text-lg font-extrabold mb-3">
                    {day === catalog.todayIso ? `Σήμερα, ${isoToFullDayLabel(day)}` : isoToFullDayLabel(day)}
                  </h3>
                  <ul className="flex flex-col divide-y divide-[#1E222C] rounded-2xl border border-[#1E222C] bg-[#151922]/60">
                    {rows.map((m) => {
                      const cinema = cinemaById(m.cinemaId);
                      return (
                        <li key={m.id} className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6 p-4">
                          <a href={cinema ? cinemaPath(cinema) : '#'} className="flex items-center gap-3 md:w-64 shrink-0 hover:text-[#FACC15]">
                            {cinema?.logo && <img src={cinema.logo} alt="" className="w-10 h-10 rounded-full object-cover border border-[#2A2F3A]" />}
                            <span className="font-extrabold tracking-wide text-sm">{cinema?.name ?? m.cinema}</span>
                          </a>
                          <div className="flex flex-wrap gap-2 flex-1">
                            {m.showtimes[day].map((s, i) => (
                              <TimeChip key={`${s.time}-${i}`} slot={s} showHall={multiHall.has(m.cinemaId)} />
                            ))}
                          </div>
                          {m.ticketsUrl && !m.free && (
                            <a href={m.ticketsUrl} target="_blank" rel="noopener noreferrer"
                              className="self-start md:self-center min-h-10 flex items-center px-4 rounded-xl border border-[#2A2F3A] text-sm font-semibold hover:border-[#FACC15] hover:text-[#FACC15]">
                              Εισιτήρια
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
