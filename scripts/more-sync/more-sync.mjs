// Cinema SKG · more-sync
// Διαβάζει το πρόγραμμα των κινηματογράφων από το more.com με τον Google Chrome του υπολογιστή
// και το στέλνει στο site (/api/more-import). Τρέχει από το Task Scheduler των Windows (17:30, 23:00).
//
//   node more-sync.mjs           κανονική εκτέλεση
//   node more-sync.mjs --dry     μόνο διάβασμα, τυπώνει τι βρήκε, δεν στέλνει τίποτα
//
// Ρυθμίσεις στο αρχείο .env δίπλα στο script (δες .env.example).

import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const DRY = process.argv.includes('--dry');

// --- .env ---
const envFile = join(here, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const SITE = (process.env.SITE_URL || 'https://cinema-skg.vercel.app').replace(/\/$/, '');
const SECRET = process.env.MORE_IMPORT_SECRET || '';

// --- log (more-sync.log, κρατάμε μόνο τις τελευταίες ~300 γραμμές) ---
const logFile = join(here, 'more-sync.log');
function log(...parts) {
  const line = `${new Date().toLocaleString('el-GR', { timeZone: 'Europe/Athens' })}  ${parts.join(' ')}`;
  console.log(line);
  try {
    appendFileSync(logFile, `${line}\n`);
    if (statSync(logFile).size > 200_000) {
      const lines = readFileSync(logFile, 'utf8').split('\n');
      writeFileSync(logFile, lines.slice(-300).join('\n'));
    }
  } catch {
    // το log δεν είναι κρίσιμο
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Ποιες σελίδες να διαβάσουμε: τις λέει το site, ώστε να προστίθενται σινεμά χωρίς αλλαγή εδώ.
// Αν το site δεν απαντήσει, η τελευταία γνωστή λίστα.
const FALLBACK_PAGES = [
  { cinemaId: 'BAKOURA', url: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-bakoura/' },
  { cinemaId: 'MAKEDONIKON', url: 'https://www.more.com/gr-el/tickets/cinema/festival/kinimatografos-makedonikon/' },
  { cinemaId: 'OLYMPION', url: 'https://www.more.com/gr-el/venues/filmfestival/' },
  { cinemaId: 'KOLOSSAION', url: 'https://www.more.com/gr-el/tickets/cinema/kinimatografos-kolossaion/' },
  { cinemaId: 'APOLLON', url: 'https://www.more.com/gr-el/tickets/cinemas/therina-cinema/apollon/' },
];
async function pagesToRead() {
  try {
    const res = await fetch(`${SITE}/api/more-import`, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()).pages;
  } catch (error) {
    log(`Η λίστα σελίδων από το site απέτυχε (${error.message}), χρήση της αποθηκευμένης.`);
    return FALLBACK_PAGES;
  }
}

// Ξεχωριστό προφίλ Chrome μόνο για το script (δεν αγγίζει το δικό σου Chrome).
const profileDir = join(process.env.LOCALAPPDATA || homedir(), 'cinema-skg-more-sync');

async function readPages(pages, headless) {
  const context = await chromium.launchPersistentContext(profileDir, {
    channel: 'chrome',
    headless,
    locale: 'el-GR',
    timezoneId: 'Europe/Athens',
    viewport: { width: 1280, height: 900 },
    // Με ορατό παράθυρο: εκτός οθόνης, για να μη σε ενοχλεί.
    args: headless ? [] : ['--window-position=-2400,-2400'],
  });
  const results = [];
  try {
    for (const { cinemaId, url } of pages) {
      const page = await context.newPage();
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForSelector('.events-container__item', { timeout: 15000 }).catch(() => {});
        const rows = await page.$$eval('.events-container__item', (items) =>
          items.map((item) => {
            const text = (k) => item.querySelector(`.events-container__item-${k}`)?.textContent.replace(/\s+/g, ' ').trim() || '';
            return { date: text('date'), time: text('time'), title: text('play'), venue: text('venue') };
          })
        );
        const noEvents = await page.evaluate(() => /Δεν υπάρχουν ενεργές εκδηλώσεις/.test(document.body.innerText));
        results.push({ cinemaId, rows, noEvents });
        log(`  ${cinemaId}: ${rows.length} προβολές${noEvents ? ' (καμία ενεργή στο more.com)' : ''}`);
      } catch (error) {
        results.push({ cinemaId, rows: [], error: error.message });
        log(`  ${cinemaId}: σφάλμα: ${error.message.split('\n')[0]}`);
      } finally {
        await page.close();
      }
      await sleep(2000 + Math.random() * 2000); // ήρεμα, μία σελίδα τη φορά
    }
  } finally {
    await context.close();
  }
  return results;
}

async function main() {
  if (!SECRET && !DRY) throw new Error('Λείπει το MORE_IMPORT_SECRET στο .env');
  const pages = await pagesToRead();
  log(`Ξεκινά: ${pages.length} σελίδες more.com`);

  // Το more.com μπλοκάρει το "αόρατο" (headless) Chrome, οπότε ανοίγουμε κανονικό παράθυρο εκτός οθόνης.
  // Αν αποτύχει τελείως, μία ακόμα προσπάθεια σε λίγο.
  let results = await readPages(pages, false);
  if (results.every((r) => !r.rows.length && !r.noEvents)) {
    log('Καμία προβολή, νέα προσπάθεια σε 30 δευτερόλεπτα…');
    await sleep(30000);
    results = await readPages(pages, false);
  }

  const withRows = results.filter((r) => r.rows.length);
  if (DRY) {
    for (const r of withRows) console.log(r.cinemaId, JSON.stringify(r.rows.slice(0, 5), null, 1));
    return;
  }
  if (!withRows.length) {
    log('Τίποτα για αποστολή.');
    process.exitCode = 1;
    return;
  }

  const res = await fetch(`${SITE}/api/more-import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SECRET}` },
    body: JSON.stringify({ pages: withRows.map(({ cinemaId, rows }) => ({ cinemaId, rows })) }),
    signal: AbortSignal.timeout(30000),
  });
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Το site απάντησε ${res.status}: ${answer.error || ''}`);
  log(`Στάλθηκε: ${(answer.saved || []).map((s) => `${s.cinemaId} ${s.rows}`).join(', ')}`);
}

main().catch((error) => {
  log(`ΣΦΑΛΜΑ: ${error.message}`);
  process.exitCode = 1;
});
