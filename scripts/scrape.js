// Stage 1: scrape competitor pages -> output/scraped_data.json
// Usage: node scripts/scrape.js [--offline]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv } from '../src/env.js';
import { scrapeAll } from '../src/scrape.js';

loadEnv('.env');
const offline = process.argv.includes('--offline');
const competitors = JSON.parse(readFileSync('data/competitors.json', 'utf8'));

const scraped = await scrapeAll(competitors, { offline, scraperKey: process.env.SCRAPERAPI_KEY });
mkdirSync('output', { recursive: true });
writeFileSync('output/scraped_data.json', JSON.stringify(scraped, null, 2));
console.log(`Scraped ${scraped.length} competitors -> output/scraped_data.json`);
for (const c of scraped) console.log(`  ${c.brand}: ${c.prices_found?.length || 0} prices [${c.source}]`);
