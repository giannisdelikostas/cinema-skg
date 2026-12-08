import { movieKey } from '@/lib/films';
import { findShared } from '@/lib/share';
import RedirectHome from './RedirectHome';

// Link κοινοποίησης μιας προβολής, π.χ. /m/bakoura-ovolos/2026-12-09 (μόνο λατινικά, βλ. lib/films.js).
// Υπάρχει για την προεπισκόπηση στο Viber/Messenger/WhatsApp (τίτλος, αφίσα, ώρες, κινηματογράφος).
// Ο επισκέπτης μεταφέρεται αμέσως στην αρχική με ανοιχτό το παράθυρο της ταινίας.
export const revalidate = 3600;
export const dynamicParams = true;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }) {
  const { key, day } = await params;
  const shared = await findShared(key, day);
  if (!shared) return { title: 'Cinema SKG | Οδηγός Ταινιών', robots: { index: false } };
  const { movie, cinema, dayLabel, times } = shared;
  const title = `${movie.title} · ${cinema?.name ?? movie.cinema}`;
  const description = `${dayLabel}${times.length ? ` · ${times.join(', ')}` : ''}${movie.free ? ' · Δωρεάν προβολή' : ''}${cinema?.address ? ` · ${cinema.address}` : ''}`;
  return {
    title: `${title} | Cinema SKG`,
    description,
    robots: { index: false },
    openGraph: { title, description, type: 'website', siteName: 'Cinema SKG', locale: 'el_GR' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function SharedScreening({ params }) {
  const { key, day } = await params;
  const shared = await findShared(key, day);
  const target = shared
    ? `/?${new URLSearchParams({ day: shared.day, cinema: shared.movie.cinemaId.toLowerCase(), movie: movieKey(shared.movie) })}`
    : '/';
  return (
    <main className="min-h-screen bg-[#0B0D12] text-[#F1F5F9] flex flex-col items-center justify-center gap-6 p-8 text-center">
      {shared?.movie.poster && <img src={shared.movie.poster} alt="" className="w-40 rounded-2xl border border-[#2A2F3A]" />}
      {shared && <h1 className="text-2xl font-extrabold">{shared.movie.title}</h1>}
      <a href={target} className="min-h-12 px-6 flex items-center rounded-2xl bg-[#FACC15] text-[#0B0D12] font-extrabold">
        {shared ? 'Δες ώρες & πληροφορίες' : 'Στο πρόγραμμα'}
      </a>
      <RedirectHome to={target} />
    </main>
  );
}
