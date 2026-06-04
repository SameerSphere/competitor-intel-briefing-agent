// Generates a FULLY NATIVE, importable n8n workflow (no Execute Command node, so
// nothing shows up as an unrecognized "?" node). Everything runs inside n8n:
//
//   Schedule -> Competitors(code) ┬─> Scrape(HTTP) -> Extract(code) ─┐
//                                 └─> News(HTTP) ───────────────────┤(Merge)
//                                                                    └─> Aggregate(code)
//                                        -> Briefing(HTTP/Groq) -> Format(code) -> Gmail
//
// Run: node scripts/build-n8n-workflow.js
// Output: n8n/competitor-intel.workflow.json

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(join(__dirname, '..'));

const SYSTEM_PROMPT =
  'You are a competitive intelligence analyst for an ecommerce brand. Write a ' +
  '300-word weekly briefing for the client. Format it as: (1) Key observations ' +
  'this week, (2) Pricing movements spotted, (3) Promotional activity spotted, ' +
  '(4) News & context, (5) Recommended action. Be specific and business-focused.';

// --- Code node: define the competitors to monitor (one item each) ---
const competitorsCode = `// Define the competitors to monitor. Edit this list for any client.
return [
  { json: { brand: 'OpenCart Demo Store', url: 'https://demo.opencart.com/' } },
  { json: { brand: 'Magento Luma Demo', url: 'https://magento2-demo.magebit.com/' } },
  { json: { brand: 'Books to Scrape', url: 'https://books.toscrape.com/' } },
];`;

// --- Code node: extract intel from the scraped HTML (runs once per item) ---
const extractCode = `// Pull title, prices, and headings/promos from the fetched HTML.
const html = $json.data || $json.body || '';
const brand = $('Competitors').item.json.brand;
const url = $('Competitors').item.json.url;
const strip = (s) => String(s).replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim();
const titleM = html.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);
const title = titleM ? strip(titleM[1]) : '';
const text = strip(html);
const prices = [...new Set((text.match(/(?:[$£€]|USD|GBP|EUR|AED)\\s?\\d[\\d.,]*/gi) || []).map((s) => s.trim()))].slice(0, 12);
const headings = [];
const re = /<h[12][^>]*>([\\s\\S]*?)<\\/h[12]>/gi;
let m;
while ((m = re.exec(html)) !== null) { const t = strip(m[1]); if (t) headings.push(t); }
return { json: { brand, url, title, prices_found: prices, headings: headings.slice(0, 8) } };`;

// --- Code node: aggregate all competitors into one analyst-ready context block ---
const aggregateCode = `// Combine every competitor (scraped + news) into a single context string.
const rows = $input.all().map((i) => i.json);
const lines = [];
for (const c of rows) {
  lines.push('COMPETITOR: ' + c.brand + ' (' + (c.url || '') + ')');
  if (c.title) lines.push('  Title: ' + c.title);
  if (c.headings && c.headings.length) lines.push('  Promos/headings: ' + c.headings.join(' | '));
  if (c.prices_found && c.prices_found.length) lines.push('  Prices: ' + c.prices_found.join(', '));
  const arts = (c.articles || []).slice(0, 3);
  if (arts.length) { lines.push('  Recent news:'); for (const a of arts) lines.push('    - ' + a.title); }
  lines.push('');
}
return [{ json: { context: lines.join('\\n') } }];`;

// --- Code node: format the LLM briefing into an HTML email (runs once per item) ---
const formatCode = `// Turn the briefing text into a clean HTML email.
const text = ($json.choices && $json.choices[0] && $json.choices[0].message.content) || '';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inl = (s) => esc(s).replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>');
const blocks = [];
for (const raw of text.split(/\\r?\\n/)) {
  const line = raw.trim();
  if (!line) continue;
  if (/^\\*{0,2}\\s*\\(?\\d+\\s*[).]/.test(line)) {
    blocks.push('<h2 style="font-size:15px;color:#0b3d91;margin:16px 0 6px;">' + esc(line.replace(/\\*\\*/g, '').replace(/:\\s*$/, '')) + '</h2>');
  } else {
    blocks.push('<p style="color:#333;line-height:1.5;margin:6px 0;">' + inl(line) + '</p>');
  }
}
const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const html = '<div style="max-width:640px;margin:auto;font-family:Arial,Helvetica,sans-serif;">' +
  '<div style="background:#0b3d91;color:#fff;padding:20px;border-radius:10px 10px 0 0;">' +
  '<div style="font-size:20px;font-weight:700;">Weekly Competitor Intelligence Report</div>' +
  '<div style="opacity:.8;font-size:12px;margin-top:6px;">' + date + '</div></div>' +
  '<div style="background:#fff;border:1px solid #e6e9f0;padding:18px 22px;border-radius:0 0 10px 10px;">' +
  blocks.join('') + '</div></div>';
return { json: { subject: 'Weekly Competitor Intelligence Report', html } };`;

const groqBody =
  '={{ JSON.stringify({ model: "llama-3.3-70b-versatile", temperature: 0.5, messages: [ ' +
  '{ role: "system", content: ' + JSON.stringify(SYSTEM_PROMPT) + ' }, ' +
  '{ role: "user", content: "Here is this week\\u0027s competitor data:\\n\\n" + $json.context } ] }) }}';

const wf = {
  name: 'Competitor Intelligence Briefing Agent',
  nodes: [
    {
      parameters: { rule: { interval: [{ field: 'weeks', weeksInterval: 1, triggerAtHour: 8 }] } },
      id: 'n-schedule', name: 'Weekly Trigger (Mon 8am)',
      type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: [-160, 320],
    },
    {
      parameters: { jsCode: competitorsCode },
      id: 'n-competitors', name: 'Competitors',
      type: 'n8n-nodes-base.code', typeVersion: 2, position: [60, 320],
    },
    {
      parameters: {
        url: '={{ $json.url }}', method: 'GET',
        options: { response: { response: { responseFormat: 'text' } } },
      },
      id: 'n-scrape', name: 'Scrape page',
      type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [300, 200],
      onError: 'continueRegularOutput',
    },
    {
      parameters: { mode: 'runOnceForEachItem', jsCode: extractCode },
      id: 'n-extract', name: 'Extract signals',
      type: 'n8n-nodes-base.code', typeVersion: 2, position: [540, 200],
    },
    {
      parameters: {
        url: 'https://newsapi.org/v2/everything', method: 'GET', sendQuery: true,
        queryParameters: { parameters: [
          { name: 'q', value: '={{ $json.brand }}' },
          { name: 'language', value: 'en' },
          { name: 'sortBy', value: 'relevancy' },
          { name: 'pageSize', value: '3' },
          { name: 'apiKey', value: 'YOUR_NEWSAPI_KEY' },
        ] },
        options: {},
      },
      id: 'n-news', name: 'Fetch news (NewsAPI)',
      type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [300, 440],
      onError: 'continueRegularOutput',
    },
    {
      parameters: { mode: 'combine', combineBy: 'combineByPosition', options: {} },
      id: 'n-merge', name: 'Merge page + news',
      type: 'n8n-nodes-base.merge', typeVersion: 3, position: [780, 320],
    },
    {
      parameters: { mode: 'runOnceForAllItems', jsCode: aggregateCode },
      id: 'n-aggregate', name: 'Build analyst context',
      type: 'n8n-nodes-base.code', typeVersion: 2, position: [1000, 320],
    },
    {
      parameters: {
        url: 'https://api.groq.com/openai/v1/chat/completions', method: 'POST',
        authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
        sendBody: true, specifyBody: 'json', jsonBody: groqBody, options: {},
      },
      id: 'n-brief', name: 'Write briefing (Groq)',
      type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [1220, 320],
      credentials: { httpHeaderAuth: { id: 'REPLACE_WITH_GROQ_HEADER_AUTH', name: 'Groq (Header Auth)' } },
    },
    {
      parameters: { mode: 'runOnceForEachItem', jsCode: formatCode },
      id: 'n-format', name: 'Format email',
      type: 'n8n-nodes-base.code', typeVersion: 2, position: [1440, 320],
    },
    {
      parameters: {
        sendTo: 'you@example.com',
        subject: '={{ $json.subject }}',
        emailType: 'html', message: '={{ $json.html }}', options: {},
      },
      id: 'n-gmail', name: 'Email briefing (Gmail)',
      type: 'n8n-nodes-base.gmail', typeVersion: 2.1, position: [1660, 320],
    },
  ],
  connections: {
    'Weekly Trigger (Mon 8am)': { main: [[{ node: 'Competitors', type: 'main', index: 0 }]] },
    'Competitors': { main: [[
      { node: 'Scrape page', type: 'main', index: 0 },
      { node: 'Fetch news (NewsAPI)', type: 'main', index: 0 },
    ]] },
    'Scrape page': { main: [[{ node: 'Extract signals', type: 'main', index: 0 }]] },
    'Extract signals': { main: [[{ node: 'Merge page + news', type: 'main', index: 0 }]] },
    'Fetch news (NewsAPI)': { main: [[{ node: 'Merge page + news', type: 'main', index: 1 }]] },
    'Merge page + news': { main: [[{ node: 'Build analyst context', type: 'main', index: 0 }]] },
    'Build analyst context': { main: [[{ node: 'Write briefing (Groq)', type: 'main', index: 0 }]] },
    'Write briefing (Groq)': { main: [[{ node: 'Format email', type: 'main', index: 0 }]] },
    'Format email': { main: [[{ node: 'Email briefing (Gmail)', type: 'main', index: 0 }]] },
  },
  settings: { executionOrder: 'v1' },
  pinData: {},
  meta: {},
};

// Sanity-check every inline Code node compiles as valid JS.
for (const n of wf.nodes) {
  if (n.type === 'n8n-nodes-base.code') {
    try { new Function(n.parameters.jsCode); }
    catch (e) { throw new Error(`Invalid jsCode in "${n.name}": ${e.message}`); }
  }
}

const outDir = join(root, 'n8n');
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'competitor-intel.workflow.json');
writeFileSync(outPath, JSON.stringify(wf, null, 2));
console.log(`Wrote ${outPath}`);
console.log(`Nodes: ${wf.nodes.length} (all native; Code nodes validated)`);
