import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { findShared } from '@/lib/share';

// Η εικόνα προεπισκόπησης ενός link κοινοποίησης: αφίσα, τίτλος, κινηματογράφος, μέρα και ώρες.
export const revalidate = 3600;
export const alt = 'Cinema SKG';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const BG = '#0B0D12';
const YELLOW = '#FACC15';

export default async function Image({ params }) {
  const { key, day } = await params;
  const [shared, bold, extraBold] = await Promise.all([
    findShared(key, day).catch(() => null),
    readFile(join(process.cwd(), 'assets/fonts/Commissioner-700.ttf')),
    readFile(join(process.cwd(), 'assets/fonts/Commissioner-800.ttf')),
  ]);

  const movie = shared?.movie;
  const title = movie?.title ?? 'Όλη η Θεσσαλονίκη στη μεγάλη οθόνη';
  const titleSize = title.length > 60 ? 48 : title.length > 32 ? 58 : 72;
  const times = shared?.times.slice(0, 8) ?? [];

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: BG, color: '#F1F5F9', fontFamily: 'Commissioner', padding: 60, gap: 56 }}>
        {movie?.poster ? (
          <img src={movie.poster} alt="" width={340} height={510} style={{ borderRadius: 24, border: '2px solid #2A2F3A', objectFit: 'cover' }} />
        ) : (
          <div style={{ width: 340, height: 510, borderRadius: 24, background: '#151922', display: 'flex' }} />
        )}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 28, fontWeight: 800, letterSpacing: 5 }}>
            <div style={{ width: 30, height: 30, borderRadius: 15, background: YELLOW, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 11, height: 11, borderRadius: 6, background: BG, display: 'flex' }} />
            </div>
            <span>CINEMA</span>
            <span style={{ color: YELLOW }}>SKG</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {shared?.cinema && (
              <div style={{ display: 'flex', fontSize: 30, fontWeight: 800, letterSpacing: 4, color: YELLOW }}>{shared.cinema.name}</div>
            )}
            <div style={{ display: 'flex', fontSize: titleSize, fontWeight: 800, lineHeight: 1.08 }}>{title}</div>
            {movie?.free && (
              <div style={{ display: 'flex' }}>
                <div style={{ display: 'flex', padding: '8px 18px', borderRadius: 999, background: '#22C55E', color: BG, fontSize: 24, fontWeight: 800 }}>ΔΩΡΕΑΝ ΠΡΟΒΟΛΗ</div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {shared && <div style={{ display: 'flex', fontSize: 32, fontWeight: 700, color: '#CBD5E1' }}>{shared.dayLabel}</div>}
            {times.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                {times.map((t, i) => (
                  <div key={`${t}-${i}`} style={{ display: 'flex', padding: '10px 22px', borderRadius: 999, background: YELLOW, color: BG, fontSize: 34, fontWeight: 800 }}>{t}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Commissioner', data: bold, weight: 700, style: 'normal' },
        { name: 'Commissioner', data: extraBold, weight: 800, style: 'normal' },
      ],
    }
  );
}
