// Stage 3: read scraped_data.json + news_data.json -> briefing.txt + briefing-email.html
// Usage: node scripts/brief.js [--offline]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { loadEnv } from '../src/env.js';
import { generateBriefing } from '../src/brief.js';
import { renderEmailHtml } from '../src/email.js';

loadEnv('.env');
const offline = process.argv.includes('--offline');

if (!existsSync('output/scraped_data.json')) {
  console.error('Missing output/scraped_data.json — run scripts/scrape.js first.');
  process.exit(1);
}
const scraped = JSON.parse(readFileSync('output/scraped_data.json', 'utf8'));
const news = existsSync('output/news_data.json')
  ? JSON.parse(readFileSync('output/news_data.json', 'utf8'))
  : {};

const briefing = await generateBriefing(scraped, news, { forceMock: offline && !process.env.LLM_API_KEY });
mkdirSync('output', { recursive: true });
writeFileSync('output/briefing.txt', briefing + '\n');
writeFileSync('output/briefing-email.html', renderEmailHtml(briefing));
console.log('Wrote output/briefing.txt and output/briefing-email.html');
