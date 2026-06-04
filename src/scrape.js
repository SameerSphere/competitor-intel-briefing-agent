// Fetches competitor pages and extracts intel. Three fetch strategies, in order:
//   1. offline mode (or any fetch failure) -> bundled sample HTML (zero network)
//   2. SCRAPERAPI_KEY set -> route through ScraperAPI (avoids blocks)
//   3. otherwise -> plain fetch (fine for public demo stores)

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { extractAll } from './extract.js';

const SAMPLE_DIR = 'data/sample-pages';

function readSample(name) {
  const p = join(SAMPLE_DIR, name);
  if (!existsSync(p)) return null;
  return readFileSync(p, 'utf8');
}

async function fetchHtml(url, { scraperKey, timeoutMs = 15000 } = {}) {
  const target = scraperKey
    ? `http://api.scraperapi.com?api_key=${scraperKey}&url=${encodeURIComponent(url)}`
    : url;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(target, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'CompetitorIntelBot/1.0 (+portfolio demo)' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

export async function scrapeCompetitor(competitor, opts = {}) {
  const { offline = false, scraperKey } = opts;
  const { name, url, offline_sample } = competitor;

  let html = null;
  let source = 'live';

  if (offline) {
    html = readSample(offline_sample);
    source = 'offline-sample';
  } else {
    try {
      html = await fetchHtml(url, { scraperKey });
      source = scraperKey ? 'scraperapi' : 'direct';
    } catch (err) {
      html = readSample(offline_sample);
      source = html ? 'offline-sample (fetch failed)' : 'failed';
      if (!html) {
        return { brand: name, url, source, error: String(err.message || err), prices_found: [], headings: [] };
      }
    }
  }

  if (!html) {
    return { brand: name, url, source: 'no-sample', prices_found: [], headings: [], meta_description: '', title: '' };
  }

  return { brand: name, source, ...extractAll(url, html) };
}

export async function scrapeAll(competitors, opts = {}) {
  const results = [];
  for (const c of competitors) {
    results.push(await scrapeCompetitor(c, opts));
  }
  return results;
}
