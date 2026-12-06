'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { isoToShortDate } from '@/lib/dates';

const MovieCard = ({ movie, index, viewType, onOpenModal }) => {
  // Η αφίσα έρχεται έτοιμη από τον server (TMDB). Μόνο αν λείπει τη ζητάμε από το /api/tmdb.
  const [fetchedPoster, setFetchedPoster] = useState(null);
  const poster = movie.poster || fetchedPoster;
  const dateLabel = movie.date ? isoToShortDate(movie.date) : 'ΣΥΝΤΟΜΑ';

  useEffect(() => {
    if (movie.poster) return;
    const query = movie.tmdbId ? `id=${movie.tmdbId}` : `title=${encodeURIComponent(movie.title)}`;
    fetch(`/api/tmdb?${query}`)
      .then(res => res.json())
      .then(data => {
        if (data.poster) setFetchedPoster(data.poster);
      })
      .catch(err => console.error("TMDB Error:", err));
  }, [movie.poster, movie.tmdbId, movie.title]);

  // ΕΔΩ: Η ΛΙΣΤΑ ΜΕ ΤΗ ΜΙΚΡΗ ΑΦΙΣΑ
  if (viewType === 'list') {
    return (
      <div 
        onClick={() => onOpenModal(index)}
        className="flex justify-between items-center py-3 border-b border-white/5 hover:bg-white/[0.03] transition px-4 group cursor-pointer rounded-xl"
      >
        <div className="flex items-center gap-4">
          {/* Μικρή Αφίσα στη Λίστα */}
          <div className="w-10 h-14 bg-[#1E222C] rounded-md overflow-hidden flex-shrink-0 border border-white/10">
            {poster ? (
              <img src={poster} alt="" loading="lazy" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[6px] text-zinc-500 uppercase font-black text-center">...</div>
            )}
          </div>
          <span className="text-[#E2E8F0] text-base md:text-lg font-semibold group-hover:text-[#FACC15] transition-colors">{movie.title}</span>
        </div>
        <span className="text-[#FACC15] font-extrabold text-sm bg-[#FACC15]/10 px-4 py-1 rounded-full">{dateLabel}</span>
      </div>
    );
  }

  // ΕΔΩ: ΤΟ SLIDER
  return (
    <div 
      onClick={() => onOpenModal(index)}
      className="w-[170px] md:w-[230px] flex-shrink-0 flex flex-col gap-3 group snap-start pb-6 cursor-pointer select-none"
    >
      <span className="text-[#FACC15] text-[12px] font-extrabold bg-[#FACC15]/10 w-fit px-3 py-1 rounded-full">
        {dateLabel}
      </span>
      <div className="aspect-[2/3] w-full bg-[#1E222C] rounded-2xl overflow-hidden border border-[#1E222C] shadow-2xl group-hover:border-[#FACC15] transition-all duration-500 relative">
        {poster ? (
          <img src={poster} alt={movie.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 pointer-events-none" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-700 text-[10px] font-black uppercase tracking-widest text-center p-6">
            ΣΥΝΤΟΜΑ ΚΟΝΤΑ ΜΑΣ
          </div>
        )}
      </div>
      <h3 className="text-[#F1F5F9] text-[15px] font-semibold leading-snug line-clamp-2 h-10 px-1">{movie.title}</h3>
    </div>
  );
};

export default function ComingSoon({ movies = [], today, onOpenModal }) {
  const [viewMode, setViewMode] = useState('slider'); 
  const scrollRef = useRef(null);
  const isDown = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(null);
  const scrollLeft = useRef(null);

  // Μόνο οι ταινίες που δεν έχουν βγει ακόμα (σύγκριση πλήρους ημερομηνίας με έτος).
  // Όσες δεν έχουν ημερομηνία ακόμα ("ΣΥΝΤΟΜΑ") φαίνονται πάντα, στο τέλος.
  const visibleMovies = useMemo(
    () => movies.filter((movie) => !movie.date || movie.date >= today),
    [movies, today]
  );

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo = direction === 'left' ? scrollLeft - clientWidth / 2 : scrollLeft + clientWidth / 2;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  const handleMouseDown = (e) => {
    if (viewMode === 'list') return;
    isDown.current = true;
    setIsDragging(true);
    startX.current = e.pageX - scrollRef.current.offsetLeft;
    scrollLeft.current = scrollRef.current.scrollLeft;
  };
  const handleMouseLeave = () => { isDown.current = false; setIsDragging(false); };
  const handleMouseUp = () => { isDown.current = false; setIsDragging(false); };
  const handleMouseMove = (e) => {
    if (!isDown.current || viewMode === 'list') return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX.current) * 2;
    scrollRef.current.scrollLeft = scrollLeft.current - walk;
  };

  if (visibleMovies.length === 0) return null;

  return (
    <section id="coming-soon" className="mt-16 md:mt-24 mb-12 px-5 md:px-10 max-w-7xl mx-auto scroll-mt-24 relative z-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 border-b border-[#1E222C] pb-6">
        <div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Προσεχώς
          </h2>
          <p className="text-[#94A3B8] text-sm font-semibold mt-1">Οι μεγαλύτερες πρεμιέρες</p>
        </div>
        <div className="flex gap-1 bg-[#151922] p-1 rounded-full border border-[#2A2F3A]">
           <button onClick={() => setViewMode('slider')} className={`min-h-10 px-5 rounded-full text-[13px] font-bold transition-all cursor-pointer ${viewMode === 'slider' ? 'bg-[#FACC15] text-[#0B0D12]' : 'text-[#CBD5E1] hover:text-white'}`}>Slider</button>
           <button onClick={() => setViewMode('list')} className={`min-h-10 px-5 rounded-full text-[13px] font-bold transition-all cursor-pointer ${viewMode === 'list' ? 'bg-[#FACC15] text-[#0B0D12]' : 'text-[#CBD5E1] hover:text-white'}`}>Λίστα</button>
        </div>
      </div>

      <div className="relative group/arrows">
        {viewMode === 'slider' && (
          <>
            <button onClick={() => scroll('left')} className="absolute -left-4 md:-left-12 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full bg-[#151922] border border-[#2A2F3A] hidden md:flex items-center justify-center hover:bg-[#FACC15] hover:text-black transition-all z-20 shadow-2xl backdrop-blur-md opacity-0 group-hover/arrows:opacity-100">←</button>
            <button onClick={() => scroll('right')} className="absolute -right-4 md:-right-12 top-1/2 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full bg-[#151922] border border-[#2A2F3A] hidden md:flex items-center justify-center hover:bg-[#FACC15] hover:text-black transition-all z-20 shadow-2xl backdrop-blur-md opacity-0 group-hover/arrows:opacity-100">→</button>
          </>
        )}
        
                <div 
          ref={scrollRef}
          onMouseDown={handleMouseDown} onMouseLeave={handleMouseLeave} onMouseUp={handleMouseUp} onMouseMove={handleMouseMove}
          className={`pb-10 no-scrollbar scroll-smooth ${
            viewMode === 'slider' 
              ? `flex overflow-x-auto gap-8 snap-x ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}` 
              : 'grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2'
          }`}
        >
          {visibleMovies.map((movie, index) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              index={index}
              viewType={viewMode}
              onOpenModal={(i) => onOpenModal(visibleMovies, i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}