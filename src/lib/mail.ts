/**
 * EMAIL FROM THE SITE — one place that talks to Resend.
 *
 * Runs on the server only. Needs two settings in Vercel (and a third,
 * OFFICE_NOTIFY_EMAIL, if the office wants a note when something arrives):
 *   RESEND_API_KEY   the club's Resend key (never in this repository)
 *   MAIL_FROM        the sender, e.g. "DLGC Flights <bookings@…>", on a domain
 *                    Resend has verified
 *
 * Until both exist, `mailReady()` is false and nothing here sends anything:
 * the thank-you page is the customer's receipt, and the office page shows a
 * telephone number where it would have sent an email.
 *
 * Resend's free plan sends 100 emails a day and 3,000 a month. When the
 * allowance is used up `sendMail` reports `quota: true`.
 *
 * Nothing here writes an address, a name or the text of an email to a log.
 */

export const mailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

export type Sent =
  | { ok: true }
  | { ok: false; reason: string; /** the day's or month's allowance is used up */ quota: boolean };

export async function sendMail(mail: { to: string; subject: string; text: string; html?: string }): Promise<Sent> {
  if (typeof window !== 'undefined') throw new Error('sendMail() must never run in the browser');
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.MAIL_FROM || '').trim();
  if (!apiKey || !from) return { ok: false, reason: 'Email sending is not set up.', quota: false };

  // One retry, and only for "slow down" — never for a refusal.
  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response;
    try {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [mail.to],
          subject: mail.subject,
          text: mail.text,
          ...(mail.html ? { html: mail.html } : {}),
        }),
      });
    } catch {
      return { ok: false, reason: 'The email service could not be reached.', quota: false };
    }
    if (res.ok) return { ok: true };

    let name = '';
    let message = '';
    try {
      const said = (await res.json()) as { name?: string; message?: string };
      name = said.name ?? '';
      message = said.message ?? '';
    } catch {
      // No explanation given; the status will have to do.
    }

    if (res.status === 429 && /quota/.test(name)) {
      return {
        ok: false,
        quota: true,
        reason:
          name === 'monthly_quota_exceeded'
            ? 'The email service has sent its allowance for this month.'
            : 'The email service has sent its allowance for today (100 a day on the free plan). It starts again at midnight GMT.',
      };
    }
    if (res.status === 429 && attempt === 0) {
      await new Promise((r) => setTimeout(r, 1200));
      continue;
    }
    console.error(`[site] sending email: HTTP ${res.status} ${name}`.trim());
    return {
      ok: false,
      quota: false,
      reason:
        res.status === 401 || res.status === 403
          ? `The email service refused the site (${message || name || res.status}). Check RESEND_API_KEY and that the MAIL_FROM domain is verified in Resend.`
          : `The email service refused that message (${message || name || res.status}).`,
    };
  }
  return { ok: false, reason: 'The email service is busy. Try again in a minute.', quota: false };
}

/**
 * Where this site lives, for links in emails and on vouchers, and for Stripe
 * to send people back to. No trailing slash. Set SITE_URL in Vercel once the
 * site has the address the public will use (for example the club's own
 * domain); until then Vercel's own address for the project is used.
 */
export function siteAddress(): string {
  const set = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (set) return set;
  const vercel = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}

/* ── Small parts every email from the site is built from ────────────────── */

/** Make text safe to put inside an email's HTML. */
export const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** The white card every email sits in. `inner` is HTML already made safe. */
export const emailShell = (inner: string) =>
  `<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#EEF2F7;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.5;color:#0E1F2E"><div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px">${inner}</div></body></html>`;
export const emailPara = (text: string, muted = false) => `<p style="margin:0 0 14px${muted ? ';color:#33485A' : ''}">${esc(text)}</p>`;
export const emailButton = (href: string, label: string) =>
  `<p style="margin:0 0 18px"><a href="${esc(href)}" style="display:inline-block;background:#123A5C;color:#ffffff;font-weight:bold;text-decoration:none;padding:13px 22px;border-radius:999px">${esc(label)}</a></p>`;
/** A small table of facts: a receipt, or the details of a booking. */
export const emailFacts = (title: string, rows: [string, string][]) =>
  `<div style="border:1px solid #D5DEEA;border-radius:12px;padding:16px 18px;margin:0 0 18px"><p style="margin:0 0 8px;font-weight:bold;color:#123A5C">${esc(title)}</p><table role="presentation" style="border-collapse:collapse;width:100%">${rows
    .map(([k, v]) => `<tr><td style="padding:3px 14px 3px 0;color:#33485A;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:3px 0;vertical-align:top">${esc(v)}</td></tr>`)
    .join('')}</table></div>`;

/** Tell the office that something has arrived. Says what kind of thing, never whose: the details stay in the database. */
export async function notifyOffice(subject: string, what: string) {
  const office = (process.env.OFFICE_NOTIFY_EMAIL || '').trim();
  if (!mailReady() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(office)) return;
  try {
    await sendMail({ to: office, subject, text: [what, '', `See it here, signed in: ${siteAddress()}/office`, '', 'The details are not in this email on purpose.'].join('\n') });
  } catch {
    // A courtesy only: it is on the office page either way.
  }
}
