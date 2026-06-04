# Cover note (draft)

*A short cover note for the Rivenox "AI Research & Agent Builder Intern" application.
Personalize the [bracketed] parts. Delete this file from the repo before submitting
if you'd rather keep it private.*

---

Dear Giulia,

I'm applying for the AI Research & Agent Builder Intern role at Rivenox. I'm a
[year] student at [program] with a strong interest in AI agents, no-code
automation, and ecommerce — and I prefer to demonstrate that by building. I've put
together two working prototypes of the kind of agentic workflows Rivenox packages
for clients.

One of them is an **Automated Competitor Intelligence Briefing Agent** — directly
matching the "competitor research and reporting" use case in your job description.
Every week it scrapes a set of competitor product pages, extracts pricing and
promotional signals, enriches them with recent news via a news API, and uses an
LLM to write a 300-word narrative briefing — then emails it as a clean HTML report.
It's orchestrated in n8n and built to run on free tooling (n8n + Groq + NewsAPI +
Gmail), so it can be deployed for any set of competitor URLs and any email list.

Building it meant working with exactly the stack in your posting: n8n workflows,
OpenAI-compatible LLM APIs, structured outputs, HTML email templates, and external
APIs — plus documenting the whole thing so it can be explained, replicated, and
adapted for clients. I designed it to degrade gracefully (sample data + mock layers
when keys are absent) so it always produces a usable, testable result.

Both projects, the n8n workflows, sample outputs, and documentation are here:
**[your GitHub repo URLs]**.

I'd love to bring this build-and-document approach to Rivenox and help turn more
manual ecommerce processes into reliable AI-assisted workflows. Thank you for
considering my application.

Best regards,
[Your name]
[Email] · [Phone] · [GitHub]
