import Link from 'next/link';
import ProjectorBeam from './ProjectorBeam';

// Κοινό πλαίσιο για τις σελίδες ταινιών και κινηματογράφων: πάνω μπάρα με το σήμα και μενού, footer.
export default function SiteShell({ children, active }) {
  const link = (href, label, key) => (
    <a href={href} aria-current={active === key ? 'page' : undefined}
      className={`min-h-10 px-3 sm:px-4 flex items-center rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
        active === key ? 'bg-[#FACC15] text-[#0B0D12]' : 'text-[#CBD5E1] hover:text-white'
      }`}>
      {label}
    </a>
  );
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F1F5F9]">
      <header className="sticky top-0 z-30 bg-[#0B0D12]/90 backdrop-blur border-b border-[#1E222C]">
        <div className="max-w-7xl mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Cinema SKG, αρχική">
            <ProjectorBeam className="w-9 h-6 md:w-12 md:h-8 shrink-0" />
            {/* Στο κινητό μόνο το σήμα, για να χωράει το μενού. */}
            <span className="hidden sm:inline font-extrabold tracking-[0.18em] text-sm md:text-base whitespace-nowrap">
              CINEMA <span className="text-[#FACC15]">SKG</span>
            </span>
          </Link>
          <nav aria-label="Κύριο μενού" className="flex items-center gap-1 p-1 rounded-full bg-[#151922] border border-[#2A2F3A]">
            {link('/', 'Πρόγραμμα', 'home')}
            {link('/kinimatografoi', 'Κινηματογράφοι', 'cinemas')}
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12">{children}</main>
      <footer className="max-w-7xl mx-auto px-5 md:px-10 py-14 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-[#1E222C] text-sm text-[#94A3B8]">
        <span>© {new Date().getFullYear()} Cinema SKG · Όλη η Θεσσαλονίκη στη μεγάλη οθόνη</span>
        <span>
          by{' '}
          <a href="https://www.instagram.com/alli.mia.selida.gia.tainies/" target="_blank" rel="noopener noreferrer" className="text-[#CBD5E1] hover:text-[#FACC15]">
            alli.mia.selida.gia.tainies
          </a>
        </span>
      </footer>
    </div>
  );
}
