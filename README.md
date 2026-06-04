# Automated Competitor Intelligence Briefing Agent

An agentic workflow that monitors competitor product pages, enriches them with
recent news, and emails a **readable weekly briefing** (not a spreadsheet) written
by an LLM — so an ecommerce team always knows what their competitors are doing.

> **The problem it solves:** ecommerce brands are blind to what competitors change
> week to week — prices, promotions, new ranges, press. Checking manually doesn't
> scale. This agent watches a set of competitor URLs, cross-references news, and
> delivers a consultant-style briefing to your inbox every Monday.

This can be configured for any set of competitor URLs and delivered to any email
list via Gmail or Mailchimp.

## The workflow (built in n8n)

![Competitor Intelligence Briefing Agent workflow in n8n](docs/n8n-workflow.png)

*A weekly trigger runs the intelligence pipeline (scrape → news → AI briefing), then
emails the report via Gmail and logs the run to Google Sheets.*

## The output (weekly briefing email)

![Sample weekly briefing email](docs/sample-briefing.png)

---

## How it works

```
Weekly Trigger
     │
     ▼
1) SCRAPE competitor pages  ──►  title, prices, headings/promos, meta description
     │                           (ScraperAPI, direct fetch, or offline samples)
     ▼
2) ENRICH with recent news  ──►  top articles per brand (NewsAPI, or mock)
     │
     ▼
3) BRIEFING (LLM, Groq)      ──►  300-word narrative: observations, pricing moves,
     │                            promos, news & context, recommended action
     ▼
4) DELIVER                   ──►  clean HTML email (Gmail / Mailchimp) + run log
```

**Designed to run with zero signups:** with no API keys it uses bundled sample
pages, mock news, and a templated briefing — so you can demo the whole flow
offline, then turn on each layer (Groq, NewsAPI, ScraperAPI, email) as you get keys.

## Quick start

```bash
node scripts/run.js --offline   # full pipeline, no keys needed
```

Then open `output/briefing-email.html` in a browser to see the rendered email,
or read `output/briefing.txt` for the narrative.

With a free **Groq** key in `.env` (copy from `.env.example`), the briefing becomes
a real AI-written narrative:

```bash
node scripts/run.js
```

## Example briefing (real output, generated with Groq)

> **(1) Key observations this week**
> All three competitors have expanded their product ranges ahead of peak season,
> indicating a strategic move to capture market share. Analysts note pricing
> pressure across all three categories, suggesting a potential price war.
>
> **(2) Pricing movements spotted**
> Price drops at Acme Gadgets — robot vacuums now from $149. OpenCart offers free
> shipping over $100; Magento Luma promotes a "Bundle & Save" 3-for-$99 offer…
>
> **(5) Recommended action**
> Consider matching the most visible promotion on overlapping SKUs to protect
> conversion, and monitor the lower end of each price range for aggressive moves.

(Full version in `output/briefing.txt`; rendered email in `output/briefing-email.html`.)

---

## Project layout

```
data/competitors.json        # the competitors to watch (name + url + offline sample)
data/sample-pages/*.html     # bundled pages so the demo runs with no network
src/extract.js               # dependency-free HTML extraction (title/prices/headings/meta)
src/scrape.js                # fetch strategy: offline sample / ScraperAPI / direct
src/news.js                  # NewsAPI enrichment (+ mock fallback)
src/brief.js                 # LLM briefing (Groq/OpenAI) (+ templated fallback)
src/email.js                 # renders the HTML email (+ optional Mandrill send)
scripts/run.js               # full pipeline in one command
scripts/{scrape,news,brief}.js   # per-stage scripts (used by n8n Execute Command)
n8n/competitor-intel.workflow.json   # importable n8n workflow
```

## The APIs (all have free tiers)

| Layer | Service | Free tier | Needed? |
|-------|---------|-----------|---------|
| Briefing | **Groq** (OpenAI-compatible) | free | recommended |
| News | **NewsAPI** | 100 req/day | optional |
| Scraping | **ScraperAPI** | 1,000 credits/mo | optional (direct fetch works for public stores) |
| Email | **Gmail** / **Mailchimp** | free | for real delivery (n8n node) |

Add any key to `.env` to switch that layer from mock to live. See `.env.example`.

## Automate it in n8n

Import `n8n/competitor-intel.workflow.json` into n8n. See [`n8n/WORKFLOW.md`](n8n/WORKFLOW.md)
for the node-by-node guide and credential setup.

## Ethics

Scrapes only public pages, identifies itself via User-Agent, and is intended for
public demo stores / brands that publicly list prices. Respect each site's terms
and `robots.txt` before pointing it at real targets.

## Zero dependencies

Pure Node.js (built-in `fetch`, `crypto`, `fs`) — nothing to `npm install`.
