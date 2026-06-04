# Automated Competitor Intelligence Briefing Agent
*One-page overview — paste into Canva/Notion and export as PDF for your application.*

## The problem it solves
Ecommerce brands are blind to what competitors do week to week — price changes,
promotions, new ranges, press. Manual checking doesn't scale.

## What it does (one line)
Every week it scrapes a set of competitor product pages, cross-references recent
news, and emails a 300-word consultant-style briefing — automatically.

## The pipeline (n8n)

![n8n workflow](n8n-workflow.png)

*Schedule → run pipeline (scrape → news → AI briefing) → email via Gmail → log to Sheets.*
*(Add a screenshot of your n8n canvas here.)*

## Sample briefing output

![Briefing email](sample-briefing.png)

*(Add a screenshot of `output/briefing-email.html` opened in a browser.)*

A real excerpt (generated with Groq):
> **Pricing movements spotted** — Price drops at Acme Gadgets, with robot vacuums
> now from $149. OpenCart offers free shipping over $100; Magento Luma promotes a
> "Bundle & Save" 3-for-$99 offer. Prices range $89–$1,099 (OpenCart), $24–$99
> (Luma), $27.99–$149 (Acme).
>
> **Recommended action** — Match the most visible promotion on overlapping SKUs to
> protect conversion, and monitor the lower end of each price range.

## Tools used
n8n (orchestration) · Groq / OpenAI (briefing) · NewsAPI (news enrichment) ·
ScraperAPI / direct fetch (scraping) · Gmail / Mailchimp (delivery) · JavaScript

## Deployment
> This can be configured for any set of competitor URLs and delivered to any email
> list via Gmail or Mailchimp — a ready-to-sell "weekly competitor watch" service.
