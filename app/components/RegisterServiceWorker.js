'use client';
import { useEffect } from 'react';

// Ενεργοποιεί τον service worker (μόνο στο live site, όχι στο npm run dev).
export default function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch((error) => {
      console.error('Service worker:', error);
    });
  }, []);
  return null;
}
