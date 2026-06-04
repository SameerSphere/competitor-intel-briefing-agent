// Turns scraped data + news into a readable weekly briefing using an
// OpenAI-compatible LLM (Groq by default). Falls back to a templated briefing
// built from the data when no LLM key is set.

const SYSTEM_PROMPT =
  'You are a competitive intelligence analyst for an ecommerce brand. Write a ' +
  '300-word weekly briefing for the client. Format it as: (1) Key observations ' +
  'this week, (2) Pricing movements spotted, (3) Promotional activity spotted, ' +
  '(4) News & context, (5) Recommended action. Be specific and business-focused.';

export function buildContext(scraped, news) {
  const lines = [];
  for (const c of scraped) {
    lines.push(`COMPETITOR: ${c.brand} (${c.url}) [source: ${c.source}]`);
    if (c.title) lines.push(`  Page title: ${c.title}`);
    if (c.meta_description) lines.push(`  Meta: ${c.meta_description}`);
    if (c.headings?.length) lines.push(`  Headings/promos: ${c.headings.join(' | ')}`);
    if (c.prices_found?.length) lines.push(`  Prices found: ${c.prices_found.join(', ')}`);
    const arts = news[c.brand] || [];
    if (arts.length) {
      lines.push('  Recent news:');
      for (const a of arts) lines.push(`    - ${a.title}${a.publishedAt ? ' (' + a.publishedAt + ')' : ''}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function mockBriefing(scraped, news) {
  const allPrices = scraped.flatMap((c) => c.prices_found || []);
  const promos = scraped.flatMap((c) =>
    (c.headings || []).filter((h) => /sale|off|free|deal|bundle|drop|clearance|save|warranty|new/i.test(h))
  );
  const newsTitles = Object.values(news).flat().map((a) => a.title).filter(Boolean);

  return [
    '1) Key observations this week',
    `We tracked ${scraped.length} competitors. Notable activity centered on pricing and seasonal promotions across the monitored pages.`,
    '',
    '2) Pricing movements spotted',
    allPrices.length
      ? `Observed price points include ${allPrices.slice(0, 6).join(', ')}. Watch the lower end of each range for aggressive positioning.`
      : 'No clear price points were detected on the monitored pages this week.',
    '',
    '3) Promotional activity spotted',
    promos.length
      ? promos.slice(0, 5).map((p) => `- ${p}`).join('\n')
      : 'No active promotions detected on the monitored pages.',
    '',
    '4) News & context',
    newsTitles.length
      ? newsTitles.slice(0, 4).map((t) => `- ${t}`).join('\n')
      : 'No relevant news surfaced this week.',
    '',
    '5) Recommended action',
    'Review our pricing on overlapping SKUs against the lowest competitor points above, and consider matching the most visible promotion to protect conversion. (Generated in MOCK mode — add an LLM key for a written narrative.)',
  ].join('\n');
}

export async function generateBriefing(scraped, news, opts = {}) {
  const apiKey = opts.apiKey ?? process.env.LLM_API_KEY;
  const baseUrl = (opts.baseUrl ?? process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = opts.model ?? process.env.LLM_MODEL ?? 'gpt-4o-mini';

  if (opts.forceMock || !apiKey) return mockBriefing(scraped, news);

  const context = buildContext(scraped, news);
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Here is this week's competitor data:\n\n${context}` },
      ],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`LLM API error ${res.status} (${baseUrl}): ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  return (data.choices?.[0]?.message?.content ?? '').trim() || mockBriefing(scraped, news);
}

export { SYSTEM_PROMPT };
