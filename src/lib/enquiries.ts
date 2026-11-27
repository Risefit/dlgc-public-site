import type { SupabaseClient } from '@supabase/supabase-js';
import { mailReady, sendMail, siteAddress } from '@/lib/mail';
import { logSupabaseProblem } from '@/lib/supabase/admin';
import { club } from '@/content/fly';

/**
 * WHAT PEOPLE SEND IN — membership applications, and requests for a place on
 * a course. Neither is a booking and neither takes money: each is a note to
 * the office, which reads it on /office and gets in touch.
 *
 * They are kept in the table `site_enquiries` (supabase/setup.sql), which
 * only the site's own server can read or write. A row is what the person
 * typed, as a list of question-and-answer pairs in the order of the form, so
 * the office sees it the way the form asked it.
 *
 * THESE ARE PEOPLE'S PERSONAL DETAILS — an address, a date of birth, an
 * emergency contact, a tick about their health. Nothing here writes any of
 * it to a log, and the email that tells the office something has arrived
 * says only that: the details stay in the database. Staff delete an entry
 * on /office once it has been dealt with.
 *
 * Server only.
 */

export type Pair = [question: string, answer: string];
export type Enquiry = {
  id: string;
  kind: 'membership' | 'course';
  subject: string;
  name: string;
  email: string;
  phone: string | null;
  details: { pairs?: Pair[] };
  status: 'new' | 'done';
  created_at: string;
};

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE = /^(?=(?:.*\d){6,})[0-9+()\-. ]+$/;
/** One line of text, tidied, at most `max` long (one over, so "too long" can be told from "fits"). */
export const line = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max + 1) : '');
/** Several lines of text, tidied. */
export const para = (x: unknown, max: number) =>
  typeof x === 'string'
    ? x
        .replace(/\r\n?/g, '\n')
        .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, max + 1)
    : '';

export type Saved = { ok: true } | { ok: false; message: string };
export const NOT_OPEN = `Sending this online is not switched on yet. Please ring the office on ${club.office.tel}.`;
const TRY_AGAIN = 'That did not go through. Please try again in a minute.';

/** Not more than a few from one address in an hour: enough for a family, not for a machine. */
async function tooMany(admin: SupabaseClient, email: string) {
  const since = new Date(Date.now() - 60 * 60_000).toISOString();
  const { count, error } = await admin.from('site_enquiries').select('id', { count: 'exact', head: true }).eq('email', email).gte('created_at', since);
  if (error) throw new Error(error.message);
  return (count ?? 0) >= 4;
}

/** Keep what was sent, and tell the office and the sender that it arrived. */
export async function saveEnquiry(admin: SupabaseClient | null, row: { kind: Enquiry['kind']; subject: string; name: string; email: string; phone: string | null; pairs: Pair[] }): Promise<Saved> {
  if (!admin) return { ok: false, message: NOT_OPEN };
  try {
    if (await tooMany(admin, row.email)) return { ok: false, message: 'We already have several messages from that email address. If something needs changing, ring the office.' };
    const { error } = await admin.from('site_enquiries').insert({ kind: row.kind, subject: row.subject, name: row.name, email: row.email, phone: row.phone, details: { pairs: row.pairs } });
    if (error) throw new Error(error.message);
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    logSupabaseProblem('enquiries, saving one', { message });
    return { ok: false, message: /site_enquiries|schema cache|does not exist/.test(message) ? NOT_OPEN : TRY_AGAIN };
  }
  // Emails are a courtesy: if they fail, what was sent is still safely kept.
  if (mailReady()) {
    const what = row.kind === 'membership' ? 'application for membership' : `request for a place on ${row.subject}`;
    try {
      await sendMail({
        to: row.email,
        subject: `We have your ${row.kind === 'membership' ? 'membership application' : 'course request'} — ${club.name}`,
        text: [`Dear ${row.name.split(' ')[0]},`, '', `Thank you. Your ${what} has reached the club office, and somebody will be in touch.`, '', 'Nothing has been charged, and you do not need to do anything more for now.', '', `Questions: ${club.office.tel} (${club.office.hours}) or ${club.email}.`, '', club.name, club.place].join('\n'),
      });
      const office = (process.env.OFFICE_NOTIFY_EMAIL || '').trim();
      if (EMAIL.test(office)) {
        await sendMail({ to: office, subject: `New on the website: ${row.kind === 'membership' ? 'a membership application' : 'a course request'}`, text: [`A new ${row.kind === 'membership' ? 'membership application' : 'course request'} has arrived (${row.subject}).`, '', `Read it here, signed in: ${siteAddress()}/office`, '', 'The details are not in this email on purpose.'].join('\n') });
      }
    } catch {
      // Said nothing: the entry is on the office page either way.
    }
  }
  return { ok: true };
}
