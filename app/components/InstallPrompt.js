'use client';
import { useEffect, useState } from 'react';

// Μικρό μήνυμα στο κινητό: "Βάλε το Cinema SKG στην αρχική σου οθόνη".
// - Android (Chrome, Edge, Samsung Internet): κουμπί "Εγκατάσταση" που ανοίγει το παράθυρο του browser.
// - iPhone/iPad: δεν υπάρχει τέτοιο παράθυρο, οπότε δείχνουμε τα δύο βήματα (Κοινοποίηση → Προσθήκη).
// Δεν εμφανίζεται αν το site είναι ήδη εγκατεστημένο, ούτε για 14 μέρες αφού ο χρήστης το κλείσει.
const DISMISS_KEY = 'cinemaskg-install-dismissed';
const DISMISS_DAYS = 14;
const SHOW_AFTER_MS = 4000;

// Ο browser στέλνει το "beforeinstallprompt" μία φορά, ίσως πριν φορτώσει το component:
// το κρατάμε από την αρχή, μόλις φορτώσει ο κώδικας.
let deferredPrompt = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    window.dispatchEvent(new Event('cinemaskg-installable'));
  });
}

const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

const recentlyDismissed = () => {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
};

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Μέσα σε Instagram, Facebook, Viber κ.λπ. δεν γίνεται εγκατάσταση.
const isInAppBrowser = () => /FBAN|FBAV|Instagram|Line\/|Viber|Messenger|TikTok/i.test(navigator.userAgent);

export default function InstallPrompt() {
  const [mode, setMode] = useState(null); // null | 'android' | 'ios'

  useEffect(() => {
    if (isInstalled() || recentlyDismissed() || isInAppBrowser()) return;
    let timer;
    const showAndroid = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setMode('android'), SHOW_AFTER_MS);
    };
    if (deferredPrompt) showAndroid();
    window.addEventListener('cinemaskg-installable', showAndroid);
    if (isIOS()) timer = setTimeout(() => setMode('ios'), SHOW_AFTER_MS);
    const onInstalled = () => setMode(null);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('cinemaskg-installable', showAndroid);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (!mode) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // χωρίς αποθήκευση: απλώς κλείνει για αυτή τη φορά
    }
    setMode(null);
  };

  const install = async () => {
    if (!deferredPrompt) return dismiss();
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }));
    deferredPrompt = null;
    if (outcome === 'accepted') setMode(null);
    else dismiss();
  };

  return (
    <div role="dialog" aria-label="Εγκατάσταση εφαρμογής"
      className="md:hidden fixed left-3 right-3 z-50 animate-fade-in rounded-3xl bg-[#151922] border border-[#2A2F3A] shadow-2xl shadow-black/60 p-3.5 flex items-start gap-3"
      style={{ bottom: 'calc(84px + env(safe-area-inset-bottom))' }}>
      <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-xl flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-extrabold leading-snug">Βάλε το Cinema SKG στην αρχική σου οθόνη</p>
        {mode === 'android' ? (
          <p className="text-[13px] text-[#94A3B8] mt-0.5">Ανοίγει σαν εφαρμογή, με ένα πάτημα.</p>
        ) : (
          <p className="text-[13px] text-[#CBD5E1] mt-1 leading-relaxed">
            Πάτησε{' '}
            <svg aria-label="Κοινοποίηση" role="img" className="inline -mt-1 text-[#FACC15]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12M7 8l5-5 5 5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
            </svg>{' '}
            και μετά <span className="font-bold text-white">«Προσθήκη στην οθόνη Αφετηρίας»</span>.
          </p>
        )}
        {mode === 'android' && (
          <button type="button" onClick={install}
            className="mt-2.5 min-h-10 px-4 rounded-xl bg-[#FACC15] text-[#0B0D12] text-sm font-extrabold cursor-pointer">Εγκατάσταση</button>
        )}
      </div>
      <button type="button" aria-label="Κλείσιμο" onClick={dismiss}
        className="w-10 h-10 -mr-1 -mt-1 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-white cursor-pointer flex-shrink-0">✕</button>
    </div>
  );
}
