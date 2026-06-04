# n8n Workflow — build & import guide

This is a **fully native, no-code** workflow — every node is a standard n8n node
(Schedule, Code, HTTP Request, Merge, Gmail), so nothing imports as an
unrecognized "?" node. The whole pipeline runs inside n8n.

## Import

A complete workflow is generated at **`n8n/competitor-intel.workflow.json`**
(rebuild with `npm run build:n8n`).

1. Start n8n: `npx n8n` → open http://localhost:5678
2. Top-right menu (⋯) → **Import from File** → pick `competitor-intel.workflow.json`
3. Set the credentials/placeholders below, then **Execute Workflow**.

## The nodes

```
Weekly Trigger
   └─► Competitors (Code: the list of brands + URLs)
          ├─► Scrape page (HTTP GET) ─► Extract signals (Code) ─┐
          └─► Fetch news (HTTP/NewsAPI) ───────────────────────┤  Merge (by position)
                                                                └─► Build analyst context (Code)
                 ─► Write briefing (HTTP → Groq) ─► Format email (Code) ─► Email briefing (Gmail)
```

| Node | Type | Role |
|------|------|------|
| Weekly Trigger | Schedule Trigger | Fires Monday 08:00 |
| Competitors | Code | Returns one item per competitor (brand + URL) — edit this for any client |
| Scrape page | HTTP Request | Fetches each competitor URL as HTML |
| Extract signals | Code | Regex-extracts title, prices, headings/promos |
| Fetch news (NewsAPI) | HTTP Request | Top 3 recent articles per brand |
| Merge page + news | Merge | Combines the two branches by position |
| Build analyst context | Code | Aggregates everything into one prompt |
| Write briefing (Groq) | HTTP Request | LLM writes the 300-word briefing |
| Format email | Code | Renders the briefing as HTML |
| Email briefing | Gmail | Sends the report |

## Credentials & placeholders to set after import

1. **Write briefing (Groq)** — create an **HTTP Header Auth** credential:
   - Name: `Authorization`
   - Value: `Bearer gsk_your_groq_key`
   - Select it in the node's credential dropdown.
   *(Groq is OpenAI-compatible; to use OpenAI instead, change the URL to
   `https://api.openai.com/v1/chat/completions`, the model to `gpt-4o-mini`, and
   use your OpenAI key in the header.)*

2. **Fetch news (NewsAPI)** — replace `YOUR_NEWSAPI_KEY` in the node's `apiKey`
   query parameter with your free key from https://newsapi.org. *(Optional — the
   node is set to continue on error, so the briefing still works without it.)*

3. **Email briefing (Gmail)** — set the recipient `sendTo` and select/create your
   Gmail OAuth2 credential.

## Notes
- **Scrape page** uses plain HTTP GET (works for public demo stores). For sites
  that block bots, point the URL at ScraperAPI:
  `http://api.scraperapi.com?api_key=KEY&url={{ $json.url }}`.
- Edit the **Competitors** Code node to monitor any set of brands/URLs.
