# n8n Workflow — build & import guide

## Fastest path: import the ready-made workflow
A complete workflow is generated at **`n8n/competitor-intel.workflow.json`**
(rebuild with `npm run build:n8n`).

1. Start n8n: `npx n8n` → open http://localhost:5678
2. Top-right menu (⋯) → **Import from File** → pick `competitor-intel.workflow.json`
3. Set the placeholders below, then **Execute Workflow** to test.

**Placeholders to set after import:**
- **Email briefing (Gmail)** → set the recipient `sendTo` and select your Gmail credential.
- **Log run (Google Sheets)** → set your Sheet ID + Google credential (or delete this node).

## The nodes

| # | Node | Type | What it does |
|---|------|------|--------------|
| 1 | Weekly Trigger | Schedule Trigger | Fires every Monday 08:00 |
| 2 | Run intel pipeline | Execute Command | `node scripts/run.js` — scrape → news → briefing → HTML |
| 3 | Read briefing HTML | Read/Write Files | Reads `output/briefing-email.html` |
| 4 | HTML to field | Extract From File | Puts the HTML into a JSON field |
| 5 | Email briefing | Gmail | Sends the briefing as an HTML email |
| 6 | Log run | Google Sheets | Appends a `date / status` row (optional) |

The Execute Command node runs the tested Node pipeline (the "agent brain"), while
delivery and logging stay no-code in native n8n nodes.

> The command path is hard-coded to this project's location. If you move the repo,
> rerun `npm run build:n8n` to regenerate the workflow with the new path.

## Fully-native alternative (no Execute Command)
For a 100% no-code version, replace node 2 with native nodes:
- **HTTP Request** (one per competitor URL, or split-in-batches) to fetch pages
- **HTML Extract** node to pull title / headings / prices
- **HTTP Request** to NewsAPI (`https://newsapi.org/v2/everything`)
- **HTTP Request** to Groq (`https://api.groq.com/openai/v1/chat/completions`)
  with the analyst system prompt
- **Gmail** to send

The Execute Command version is simpler and more reliable to demo; the native
version is a good "level 2" once the concept is proven.
