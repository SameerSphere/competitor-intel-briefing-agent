// Stage 2: fetch recent news per brand -> output/news_data.json
// Usage: node scripts/news.js [--offline]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv } from '../src/env.js';
import { fetchNewsForAll } from '../src/news.js';

loadEnv('.env');
const offline = process.argv.includes('--offline');
const competitors = JSON.parse(readFileSync('data/competitors.json', 'utf8'));
const brands = competitors.map((c) => c.name);

const news = await fetchNewsForAll(brands, { offline });
mkdirSync('output', { recursive: true });
writeFileSync('output/news_data.json', JSON.stringify(news, null, 2));
const total = Object.values(news).reduce((n, arr) => n + arr.length, 0);
console.log(`Fetched ${total} articles across ${brands.length} brands -> output/news_data.json`);
