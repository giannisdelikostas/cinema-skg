import { posterPathFor, posterUrl, tmdb, tmdbConfigured } from './tmdb.js';

// Στοιχεία ταινίας από το TMDB για τις σελίδες ταινιών (στον server, με cache 1 μέρας).
export async function movieDetails(id) {
  if (!id || !tmdbConfigured()) return null;
  try {
    const d = await tmdb(`/movie/${id}`, { language: 'el-GR', append_to_response: 'credits,videos' });
    let overview = d.overview;
    let videos = d.videos?.results || [];
    if (!overview || overview.length < 10 || !videos.length) {
      const en = await tmdb(`/movie/${id}`, { language: 'en-US', append_to_response: 'videos' });
      if (!overview || overview.length < 10) overview = en.overview || null;
      if (!videos.length) videos = en.videos?.results || [];
    }
    const trailer = videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') || videos.find((v) => v.site === 'YouTube');
    const directors = (d.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name);
    return {
      title: d.title,
      originalTitle: d.original_title,
      overview,
      rating: d.vote_average ? Number(d.vote_average.toFixed(1)) : null,
      votes: d.vote_count || 0,
      year: d.release_date ? Number(d.release_date.slice(0, 4)) : null,
      runtime: d.runtime || null,
      genres: (d.genres || []).map((g) => g.name),
      cast: (d.credits?.cast || []).slice(0, 8).map((c) => c.name),
      directors,
      poster: posterUrl(posterPathFor(d.id, d.poster_path), 'w500'),
      posterHd: posterUrl(posterPathFor(d.id, d.poster_path), 'w780'),
      backdrop: posterUrl(d.backdrop_path, 'w1280'),
      trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
    };
  } catch (error) {
    console.error(`TMDB: στοιχεία ταινίας ${id}:`, error.message);
    return null;
  }
}
