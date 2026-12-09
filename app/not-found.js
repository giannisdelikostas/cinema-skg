import Link from 'next/link';
import SiteShell from '@/app/components/SiteShell';

export const metadata = { title: 'Δεν βρέθηκε | Cinema SKG', robots: { index: false } };

export default function NotFound() {
  return (
    <SiteShell>
      <div className="py-20 text-center flex flex-col items-center gap-4">
        <p className="text-6xl font-extrabold text-[#FACC15]">404</p>
        <h1 className="text-2xl md:text-3xl font-extrabold">Αυτή η σελίδα δεν παίζεται πια</h1>
        <p className="text-[#94A3B8] max-w-md">Ίσως η ταινία έφυγε από τις αίθουσες ή άλλαξε ο σύνδεσμος.</p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link href="/" className="min-h-11 flex items-center px-5 rounded-2xl bg-[#FACC15] text-[#0B0D12] font-extrabold">Το πρόγραμμα</Link>
          <a href="/kinimatografoi" className="min-h-11 flex items-center px-5 rounded-2xl border border-[#2A2F3A] font-semibold hover:border-[#FACC15]">Κινηματογράφοι</a>
        </div>
      </div>
    </SiteShell>
  );
}
