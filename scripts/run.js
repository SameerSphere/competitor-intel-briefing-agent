// Full pipeline in one command: scrape -> news -> briefing -> HTML email.
//
// Usage:
//   node scripts/run.js              # live where keys exist, else mock/offline
//   node scripts/run.js --offline    # force offline: bundled samples + mock news + templated briefing
//
// Outputs land in ./output: scraped_data.json, news_data.json, briefing.txt, briefing-email.html

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv } from '../src/env.js';
import { scrapeAll } from '../src/scrape.js';
import { fetchNewsForAll } from '../src/news.js';
import { generateBriefing } from '../src/brief.js';
import { renderEmailHtml, sendViaMandrill } from '../src/email.js';

loadEnv('.env');
const offline = process.argv.includes('--offline');

const competitors = JSON.parse(readFileSync('data/competitors.json', 'utf8'));
const hasLLM = Boolean(process.env.LLM_API_KEY);
const hasNews = Boolean(process.env.NEWSAPI_KEY);

console.log('\nCompetitor Intelligence Briefing Agent');
console.log(`  competitors: ${competitors.length}`);
console.log(`  scraping:    ${offline ? 'OFFLINE (bundled samples)' : process.env.SCRAPERAPI_KEY ? 'ScraperAPI' : 'direct fetch'}`);
console.log(`  news:        ${offline || !hasNews ? 'MOCK' : 'NewsAPI'}`);
console.log(`  briefing:    ${!hasLLM ? 'MOCK (templated)' : 'LIVE (' + (process.env.LLM_MODEL ?? 'gpt-4o-mini') + ')'}\n`);

mkdirSync('output', { recursive: true });

console.log('1/4 scraping competitor pages...');
const scraped = await scrapeAll(competitors, { offline, scraperKey: process.env.SCRAPERAPI_KEY });
writeFileSync('output/scraped_data.json', JSON.stringify(scraped, null, 2));
for (const c of scraped) console.log(`    ${c.brand}: ${c.prices_found?.length || 0} prices, ${c.headings?.length || 0} headings [${c.source}]`);

console.log('2/4 fetching recent news...');
const brands = competitors.map((c) => c.name);
const news = await fetchNewsForAll(brands, { offline });
writeFileSync('output/news_data.json', JSON.stringify(news, null, 2));

console.log('3/4 generating briefing...');
const briefing = await generateBriefing(scraped, news, {});
writeFileSync('output/briefing.txt', briefing + '\n');

console.log('4/4 rendering HTML email...');
const html = renderEmailHtml(briefing);
writeFileSync('output/briefing-email.html', html);

const sendResult = await sendViaMandrill(html).catch((e) => ({ sent: false, reason: e.message }));
console.log(`    email: ${sendResult.sent ? 'SENT via Mandrill' : 'not sent — ' + sendResult.reason}`);

console.log('\nDone. Outputs in ./output/');
console.log('  - briefing.txt          (the narrative report)');
console.log('  - briefing-email.html   (open in a browser to preview the email)');
console.log('\n--- briefing preview ---\n');
console.log(briefing.split('\n').slice(0, 12).join('\n'));
console.log('...\n');
