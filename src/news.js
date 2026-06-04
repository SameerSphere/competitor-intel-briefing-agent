// Recent-news enrichment via NewsAPI (https://newsapi.org).
// Falls back to deterministic MOCK articles when no key is set or in offline mode,
// so the briefing always has a "News & context" section to work with.

function daysAgoISO(days) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

function mockNews(brand) {
  return [
    {
      title: `${brand} expands product range ahead of peak season`,
      description: `Industry coverage suggests ${brand} is broadening its catalog and adjusting promotions to capture seasonal demand.`,
      source: 'MOCK',
      publishedAt: daysAgoISO(2),
      url: '',
    },
    {
      title: `Analysts note pricing pressure across ${brand}'s category`,
      description: `Commentary points to competitive discounting in the segment ${brand} operates in.`,
      source: 'MOCK',
      publishedAt: daysAgoISO(4),
      url: '',
    },
  ];
}

export async function fetchNews(brand, opts = {}) {
  const apiKey = opts.apiKey ?? process.env.NEWSAPI_KEY;
  const lookbackDays = Number(opts.lookbackDays ?? process.env.NEWS_LOOKBACK_DAYS ?? 7);
  const limit = opts.limit ?? 3;

  if (opts.offline || !apiKey) return mockNews(brand).slice(0, limit);

  const params = new URLSearchParams({
    q: `"${brand}"`,
    language: 'en',
    from: daysAgoISO(lookbackDays),
    sortBy: 'relevancy',
    pageSize: String(limit),
    apiKey,
  });

  const res = await fetch(`https://newsapi.org/v2/everything?${params}`);
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`NewsAPI error ${res.status}: ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  return (data.articles || []).slice(0, limit).map((a) => ({
    title: a.title,
    description: a.description || '',
    source: a.source?.name || '',
    publishedAt: (a.publishedAt || '').slice(0, 10),
    url: a.url || '',
  }));
}

export async function fetchNewsForAll(brands, opts = {}) {
  const out = {};
  for (const brand of brands) {
    try {
      out[brand] = await fetchNews(brand, opts);
    } catch (err) {
      out[brand] = [{ title: `(news lookup failed: ${err.message})`, description: '', source: '', publishedAt: '', url: '' }];
    }
  }
  return out;
}
