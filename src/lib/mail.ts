/**
 * EMAIL FROM THE SITE — one place that talks to Resend.
 *
 * Runs on the server only. Needs two settings in Vercel:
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
