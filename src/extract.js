// Pure, dependency-free HTML extraction. Pulls the signals a competitor-intel
// analyst cares about: page title, meta description, h1/h2 headings, and prices.
// Regex-based on purpose — no scraping library needed for these simple fields.

function decodeEntities(s) {
  return String(s)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function stripTags(s) {
  return decodeEntities(String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '));
}

export function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? stripTags(m[1]) : '';
}

export function extractMetaDescription(html) {
  const m =
    html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]*name=["']description["']/i);
  return m ? decodeEntities(m[1]) : '';
}

export function extractHeadings(html) {
  const out = [];
  const re = /<h([12])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const text = stripTags(m[2]);
    if (text) out.push(text);
  }
  return out;
}

// Finds currency amounts: $1,099.00, £42.50, €99, USD 129, AED 45.00
export function extractPrices(html) {
  const text = stripTags(html);
  const re = /(?:[$£€]|USD|EUR|GBP|AED|\bRs\.?)\s?\d{1,3}(?:[,\d]{0,12})(?:\.\d{1,2})?/gi;
  const found = text.match(re) || [];
  // De-duplicate while preserving order.
  return [...new Set(found.map((s) => s.replace(/\s+/g, ' ').trim()))];
}

export function extractAll(url, html) {
  return {
    url,
    title: extractTitle(html),
    meta_description: extractMetaDescription(html),
    headings: extractHeadings(html),
    prices_found: extractPrices(html),
  };
}
