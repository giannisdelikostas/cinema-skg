import { cinemaById } from '@/lib/cinemas';
import { athensDateTime } from '@/lib/dates';

// "Στο ημερολόγιο": αρχείο .ics για μία προβολή. Το iPhone το ανοίγει με "Προσθήκη στο Ημερολόγιο",
// το Android το περνάει στο ημερολόγιο της συσκευής.
//   /api/ics?title=Rose&cinema=BAKOURA&day=2026-12-08&time=19:30&runtime=118

const icsDate = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
// Ειδικοί χαρακτήρες του .ics και αναδίπλωση στους 75 χαρακτήρες.
const escape = (text) => String(text).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) {
  const out = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 73) {
    let cut = 73;
    while (Buffer.byteLength(rest.slice(0, cut)) > 73) cut--;
    out.push(rest.slice(0, cut));
    rest = ` ${rest.slice(cut)}`;
  }
  out.push(rest);
  return out.join('\r\n');
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get('title') || '').slice(0, 200);
  const cinema = cinemaById(searchParams.get('cinema'));
  const day = searchParams.get('day') || '';
  const time = searchParams.get('time') || '';
  const runtime = Math.min(Math.max(Number(searchParams.get('runtime')) || 120, 30), 400);

  if (!title || !cinema || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) {
    return new Response('Λάθος στοιχεία προβολής', { status: 400 });
  }

  const start = new Date(athensDateTime(day, time));
  const end = new Date(start.getTime() + runtime * 60000);
  const location = [cinema.name, cinema.address].filter(Boolean).join(', ');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cinema SKG//EL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${day}-${time.replace(':', '')}-${cinema.id}-${encodeURIComponent(title).slice(0, 60)}@cinema-skg`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${escape(`${title} · ${cinema.name}`)}`,
    `LOCATION:${escape(location)}`,
    `DESCRIPTION:${escape(`Σινεμά: ${title} στις ${time}${cinema.tickets ? `\nΕισιτήρια: ${cinema.tickets}` : ''}`)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(title)}`,
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const body = lines.map(fold).join('\r\n') + '\r\n';
  const filename = `${day}-${cinema.id.toLowerCase()}.ics`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
