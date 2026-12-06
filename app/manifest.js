// Web App Manifest: επιτρέπει την "εγκατάσταση" του site σαν εφαρμογή στο κινητό (PWA).
export default function manifest() {
  return {
    id: '/',
    name: 'Cinema SKG',
    short_name: 'Cinema SKG',
    description: 'Το πρόγραμμα των κινηματογράφων της Θεσσαλονίκης σε μία σελίδα.',
    lang: 'el',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0B0D12',
    theme_color: '#0B0D12',
    categories: ['entertainment', 'movies'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
