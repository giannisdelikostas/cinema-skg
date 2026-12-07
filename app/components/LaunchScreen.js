'use client';
import { useState } from 'react';

// Οθόνη έναρξης, μόνο όταν το site ανοίγει σαν εγκατεστημένη εφαρμογή (PWA).
// Συνεχίζει την οθόνη του Android/iPhone (ίδιο εικονίδιο στο κέντρο) και προσθέτει από κάτω
// την υπογραφή του site. Εμφανίζεται/κρύβεται μόνο με CSS (δες globals.css: .launch-screen),
// ώστε να φαίνεται από την πρώτη στιγμή, χωρίς να περιμένει τη JavaScript. Ένα πάτημα την κλείνει.
export default function LaunchScreen({ year }) {
  const [skipped, setSkipped] = useState(false);
  if (skipped) return null;
  return (
    <div aria-hidden="true" onClick={() => setSkipped(true)}
      className="launch-screen fixed inset-0 z-[200] bg-[#0B0D12] flex-col items-center justify-center px-8">
      <div className="flex flex-col items-center gap-5">
        <img src="/icons/icon-512.png" alt="" width="176" height="176" className="w-44 h-44 rounded-[40px]" />
        <p className="text-lg font-semibold text-[#F1F5F9]">Cinema SKG</p>
      </div>
      <div className="absolute left-6 right-6 text-center text-[13px] leading-relaxed text-[#94A3B8]" style={{ bottom: 'calc(32px + env(safe-area-inset-bottom))' }}>
        <p>© {year} Cinema SKG · Όλη η Θεσσαλονίκη στη μεγάλη οθόνη</p>
        <p>
          by{' '}
          <a href="https://www.instagram.com/alli.mia.selida.gia.tainies/" target="_blank" rel="noopener noreferrer" tabIndex={-1}
            onClick={(e) => e.stopPropagation()} className="text-[#FACC15] font-semibold">alli.mia.selida.gia.tainies</a>
        </p>
      </div>
    </div>
  );
}
