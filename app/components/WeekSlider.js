'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

// "Ταινίες της εβδομάδας" (υπολογιστής): slider που αλλάζει μόνο του, με αφίσα, τίτλο και
// πληροφορίες από το TMDB. Σταματά όταν ο δείκτης ή το πληκτρολόγιο είναι πάνω του, και δεν
// αλλάζει μόνο του αν ο χρήστης έχει ζητήσει λιγότερη κίνηση από το σύστημα.
const SLIDE_MS = 7000;

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const subscribeMotion = (cb) => {
  const mq = window.matchMedia(reducedMotionQuery);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

const detailsKey = (m) => (m.tmdbId ? `id:${m.tmdbId}` : `t:${m.title}`);

export default function WeekSlider({ movies, heading, subheading, onOpen }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [details, setDetails] = useState({});
  const requested = useRef(new Set());
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => window.matchMedia(reducedMotionQuery).matches, () => true);

  const count = movies.length;
  const current = count ? movies[Math.min(index, count - 1)] : null;
  const go = (step) => setIndex((i) => (i + step + count) % count);

  // Αλλάζει μόνο του κάθε 7".
  useEffect(() => {
    if (paused || reducedMotion || count < 2) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(id);
  }, [index, paused, reducedMotion, count]);

  // Πληροφορίες TMDB για την τρέχουσα και την επόμενη ταινία (μία φορά η καθεμία).
  useEffect(() => {
    if (!count) return;
    for (const m of [movies[index % count], movies[(index + 1) % count]]) {
      const key = detailsKey(m);
      if (requested.current.has(key)) continue;
      requested.current.add(key);
      const params = new URLSearchParams();
      if (m.tmdbId) params.set('id', m.tmdbId);
      else {
        params.set('title', m.title);
        if (m.originalTitle) params.set('original', m.originalTitle);
        if (m.director) params.set('director', m.director);
      }
      fetch(`/api/tmdb?${params}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => data && setDetails((d) => ({ ...d, [key]: data })))
        .catch(() => {});
    }
  }, [index, movies, count]);

  if (!current) return null;
  const info = details[detailsKey(current)];
  const poster = info?.posterHd || current.poster || current.image || info?.poster;
  const meta = info
    ? [info.rating && info.rating !== '-' ? `★ ${info.rating}` : null, info.year !== '-' ? info.year : null, info.runtime !== '-' ? `${info.runtime}′` : null, info.genres !== '-' ? info.genres : null].filter(Boolean)
    : [];

  return (
    <section aria-roledescription="carousel" aria-label={heading}
      className="hidden md:block relative rounded-[28px] bg-[#151922] border border-[#2A2F3A] overflow-hidden"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div key={current.id} className="animate-fade-in flex gap-8 p-7 min-h-[360px]" aria-roledescription="slide" aria-label={`${index + 1} από ${count}: ${current.title}`}>
        <button type="button" onClick={() => onOpen(index)} aria-label={`Πληροφορίες για ${current.title}`}
          className="w-[220px] aspect-[2/3] flex-shrink-0 self-start rounded-[18px] overflow-hidden bg-[#1E222C] cursor-pointer">
          {poster && <img src={poster} alt="" className="w-full h-full object-cover" />}
        </button>
        <div className="flex flex-col justify-center gap-4 min-w-0 max-w-3xl">
          <p className="text-xs font-extrabold tracking-[0.2em] uppercase text-[#FACC15]">
            {heading}<span className="text-[#94A3B8]"> · {subheading}</span>
          </p>
          <h2 className="text-5xl font-extrabold leading-[1.05] tracking-tight">{current.title}</h2>
          {meta.length > 0 && <p className="text-[15px] font-semibold text-[#CBD5E1]">{meta.join(' · ')}</p>}
          {info?.overview && <p className="text-[15px] leading-relaxed text-[#CBD5E1] line-clamp-3">{info.overview}</p>}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button type="button" onClick={() => onOpen(index)}
              className="min-h-12 flex items-center px-6 rounded-2xl bg-[#FACC15] text-[#0B0D12] font-extrabold hover:bg-[#FDE047] cursor-pointer">Πληροφορίες &amp; ώρες</button>
            {current.youtubeUrl && (
              <a href={current.youtubeUrl} target="_blank" rel="noopener noreferrer"
                className="min-h-12 flex items-center px-6 rounded-2xl border border-[#2A2F3A] font-semibold hover:border-[#FACC15]">Trailer</a>
            )}
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className="absolute right-7 bottom-6 flex items-center gap-3">
          <span className="text-sm font-semibold tabular-nums text-[#94A3B8]" aria-live="polite">{index + 1} / {count}</span>
          <button type="button" aria-label="Προηγούμενη ταινία της εβδομάδας" onClick={() => go(-1)}
            className="w-11 h-11 rounded-full bg-[#0B0D12] border border-[#2A2F3A] flex items-center justify-center hover:bg-[#FACC15] hover:text-[#0B0D12] transition-colors cursor-pointer">←</button>
          <button type="button" aria-label="Επόμενη ταινία της εβδομάδας" onClick={() => go(1)}
            className="w-11 h-11 rounded-full bg-[#0B0D12] border border-[#2A2F3A] flex items-center justify-center hover:bg-[#FACC15] hover:text-[#0B0D12] transition-colors cursor-pointer">→</button>
          <button type="button" aria-label={paused ? 'Συνέχεια' : 'Παύση'} onClick={() => setPaused((p) => !p)}
            className="w-11 h-11 rounded-full bg-[#0B0D12] border border-[#2A2F3A] flex items-center justify-center hover:border-[#FACC15] cursor-pointer">
            {paused || reducedMotion ? (
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
            ) : (
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg>
            )}
          </button>
        </div>
      )}

      {count > 1 && !reducedMotion && (
        <div aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-1 bg-[#1E222C]">
          <div key={`${current.id}-${index}`} className="h-full bg-[#FACC15] animate-slide-progress"
            style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
        </div>
      )}
    </section>
  );
}
