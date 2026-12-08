import CinemaApp from './components/CinemaApp';
import { getSchedule } from '@/lib/schedule';
import { getHotMovies } from '@/lib/hot';
import { getNewFilmKeys } from '@/lib/newFilms';
import { jsonLdString, screeningsJsonLd } from '@/lib/structuredData';

// Η σελίδα φτιάχνεται στον server και ανανεώνεται το πολύ μία φορά την ώρα.
// Ο επισκέπτης βλέπει το πρόγραμμα αμέσως, χωρίς "Συγχρονισμός...".
export const revalidate = 3600;

export default async function Page() {
  const [schedule, hotMovies] = await Promise.all([getSchedule(), getHotMovies()]);
  // Το "sources" (ποια πηγή έφερε ποιες μέρες) χρειάζεται μόνο στο /api/movies, όχι στη σελίδα.
  const { sources, ...forPage } = schedule;
  const newFilms = await getNewFilmKeys(schedule.movies, schedule.todayIso);
  // Δομημένα δεδομένα για τη Google: οι προβολές από σήμερα και για μία εβδομάδα.
  const nextDays = schedule.days.filter((d) => d >= schedule.todayIso).slice(0, 7);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(screeningsJsonLd(schedule.movies, nextDays)) }} />
      <CinemaApp {...forPage} hotMovies={hotMovies} newFilms={newFilms} />
    </>
  );
}
