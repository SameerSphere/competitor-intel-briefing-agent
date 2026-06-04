// Renders the briefing text into a clean HTML email. Real delivery is normally
// handled by the n8n Gmail/Mailchimp node, but sendViaMandrill() is provided for
// an optional CLI test send via the Mailchimp Transactional (Mandrill) API.

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Escape, then convert simple markdown **bold** -> <strong>.
function inline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// A heading line is a numbered section, optionally wrapped in ** and/or with a
// trailing colon: "1) Key observations", "**(1) Key observations**:", etc.
function isHeading(line) {
  return /^\*{0,2}\s*\(?\d+\s*[).]/.test(line);
}

// Turns the numbered-section briefing text into HTML blocks.
function briefingToHtml(text) {
  const blocks = [];
  let listItems = [];
  const flushList = () => {
    if (listItems.length) {
      blocks.push(`<ul style="margin:6px 0 14px 0;padding-left:20px;color:#333;">${listItems.join('')}</ul>`);
      listItems = [];
    }
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { flushList(); continue; }
    if (isHeading(line)) {
      flushList();
      const clean = line.replace(/\*\*/g, '').replace(/:\s*$/, '');
      blocks.push(
        `<h2 style="font-size:15px;color:#0b3d91;margin:18px 0 6px 0;border-bottom:1px solid #e6e9f0;padding-bottom:4px;">${esc(clean)}</h2>`
      );
    } else if (/^[-•]\s+/.test(line)) {
      listItems.push(`<li style="margin:3px 0;">${inline(line.replace(/^[-•]\s+/, ''))}</li>`);
    } else {
      flushList();
      blocks.push(`<p style="margin:6px 0 12px 0;color:#333;line-height:1.5;">${inline(line)}</p>`);
    }
  }
  flushList();
  return blocks.join('\n');
}

export function renderEmailHtml(briefingText, opts = {}) {
  const date = opts.date ?? new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const title = opts.title ?? 'Weekly Competitor Intelligence Report';
  const subtitle = opts.subtitle ?? 'Monitoring competitor pricing, promotions & news';
  const body = briefingToHtml(briefingText);

  return `<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f4f6fb;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
  <div style="max-width:640px;margin:0 auto;padding:24px 16px;">
    <div style="background:#0b3d91;color:#fff;border-radius:10px 10px 0 0;padding:22px 24px;">
      <div style="font-size:20px;font-weight:700;">${esc(title)}</div>
      <div style="font-size:13px;opacity:0.85;margin-top:4px;">${esc(subtitle)}</div>
      <div style="font-size:12px;opacity:0.7;margin-top:10px;">${esc(date)}</div>
    </div>
    <div style="background:#fff;border:1px solid #e6e9f0;border-top:none;border-radius:0 0 10px 10px;padding:20px 24px;">
      ${body}
    </div>
    <div style="text-align:center;color:#9aa3b2;font-size:11px;margin-top:14px;">
      Generated automatically by the Competitor Intelligence Briefing Agent · powered by n8n
    </div>
  </div>
</body>
</html>`;
}

export async function sendViaMandrill(html, opts = {}) {
  const apiKey = opts.apiKey ?? process.env.MANDRILL_API_KEY;
  const to = opts.to ?? process.env.EMAIL_TO;
  const from = opts.from ?? process.env.EMAIL_FROM;
  const subject = opts.subject ?? 'Weekly Competitor Intelligence Report';

  if (!apiKey || !to || !from) {
    return { sent: false, reason: 'MANDRILL_API_KEY / EMAIL_TO / EMAIL_FROM not all set (saved HTML only)' };
  }

  const res = await fetch('https://mandrillapp.com/api/1.0/messages/send.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key: apiKey,
      message: { html, subject, from_email: from, to: [{ email: to, type: 'to' }] },
    }),
  });
  if (!res.ok) throw new Error(`Mandrill error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return { sent: true, response: await res.json() };
}
