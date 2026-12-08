import { cinemaById } from './cinemas.js';
import { isoToFullDayLabel } from './dates.js';
import { movieKey } from './films.js';
import { getSchedule } from './schedule.js';

// Βρίσκει την ταινία ενός link κοινοποίησης (/m/<ταινία>/<μέρα>) στο τρέχον πρόγραμμα.
// Αν η μέρα του link δεν έχει προβολή, παίρνουμε την επόμενη μέρα που παίζεται.
export async function findShared(key, day) {
  let schedule;
  try {
    schedule = await getSchedule();
  } catch {
    return null; // οι πηγές δεν απαντούν: γενική προεπισκόπηση, μεταφορά στην αρχική
  }
  const { movies, todayIso } = schedule;
  const movie = movies.find((m) => movieKey(m) === decodeURIComponent(key));
  if (!movie) return null;
  const days = Object.keys(movie.showtimes).sort();
  const shownDay = movie.showtimes[day] ? day : days.find((d) => d >= todayIso) ?? days[days.length - 1];
  const cinema = cinemaById(movie.cinemaId);
  const times = (movie.showtimes[shownDay] || []).map((s) => s.time);
  return { movie, cinema, day: shownDay, dayLabel: isoToFullDayLabel(shownDay), times, todayIso };
}
