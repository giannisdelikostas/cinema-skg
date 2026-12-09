'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

// Χάρτης κινηματογράφων (Leaflet + OpenStreetMap, σκούρο θέμα CARTO).
// cinemas: [{ id, name, slug, lat, lng, logo, address }]. Με έναν κινηματογράφο κεντράρει σε αυτόν.
// Το Leaflet φορτώνεται μόνο στον browser (δεν τρέχει στον server).
export default function CinemaMap({ cinemas, height = 420, zoom = 15, linkToPages = true }) {
  const box = useRef(null);

  useEffect(() => {
    let map;
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !box.current) return;
      const points = cinemas.filter((c) => c.lat && c.lng);
      if (!points.length) return;
      map = L.map(box.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
      // Χάρτες OpenStreetMap: δωρεάν, χωρίς κλειδί (το CARTO ζητάει πλέον API key). Τους κάνουμε σκούρους
      // με CSS (.cinema-tiles στο globals.css) ώστε να ταιριάζουν με το site.
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'cinema-tiles',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      for (const c of points) {
        const icon = L.divIcon({
          className: 'cinema-pin',
          html: `<span class="cinema-pin__ring"><img src="${c.logo}" alt="" /></span>`,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
          popupAnchor: [0, -24],
        });
        const marker = L.marker([c.lat, c.lng], { icon, title: c.name, alt: c.name, riseOnHover: true }).addTo(map);
        const link = linkToPages && c.slug ? `<a class="cinema-pop__link" href="/kinimatografos/${c.slug}">Πρόγραμμα & πληροφορίες</a>` : '';
        const maps = `<a class="cinema-pop__link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name} ${c.address || ''}`)}">Οδηγίες</a>`;
        marker.bindPopup(`<div class="cinema-pop"><strong>${c.name}</strong>${c.address ? `<span>${c.address}</span>` : ''}<div class="cinema-pop__links">${link}${maps}</div></div>`);
      }

      if (points.length === 1) map.setView([points[0].lat, points[0].lng], zoom);
      else map.fitBounds(L.latLngBounds(points.map((c) => [c.lat, c.lng])), { padding: [40, 40] });
    })();
    return () => {
      cancelled = true;
      if (map) map.remove();
    };
  }, [cinemas, zoom, linkToPages]);

  return (
    <div ref={box} role="region" aria-label="Χάρτης κινηματογράφων"
      className="w-full rounded-2xl overflow-hidden border border-[#2A2F3A] bg-[#151922] z-0"
      style={{ height }} />
  );
}
