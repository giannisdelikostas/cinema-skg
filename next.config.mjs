/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ο service worker πρέπει να ελέγχεται πάντα για νέα έκδοση (όχι από cache).
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};

export default nextConfig;
