import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';

/**
 * WHO IS STAFF — the people who may open /office: see the bookings, open and
 * cancel flying sessions, issue vouchers.
 *
 * A staff member is a sign-in in the club's Supabase project that carries
 * the mark `office: true`. The mark is kept where only the server can write
 * it (app_metadata), so nobody can give it to themselves: not by signing up,
 * not from a browser. The first one is made by hand in Supabase (README,
 * "The first staff sign-in"); after that, staff add and remove each other on
 * the office page.
 *
 * The Supabase project is shared with the members' portal, so a member of
 * staff may be the same account as a portal member. The mark `office` is this
 * site's alone: it opens nothing in the portal, and the portal's own marks
 * open nothing here. Nothing to do with Free Flight.
 */
export const isStaff = (user: User | null | undefined) => user?.app_metadata?.office === true;

/**
 * THE CHECK EVERY STAFF ACTION STARTS WITH.
 *
 * A "server action" can be called by anybody who can reach the site, whatever
 * page they are on, so each one has to find out for itself who is asking. This
 * asks Supabase who is signed in (never trusting what the browser says) and
 * refuses anybody who is not staff. Only then does it hand back the server's
 * own client, which holds the secret key. Do not write an office action that
 * does not begin with it.
 */
export async function requireStaff() {
  const supabase = await createClient();
  const admin = adminClient();
  if (!supabase || !admin) throw new Error('not-configured');
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isStaff(user)) throw new Error('not-allowed');
  return { me: user, admin };
}

/** The signed-in staff member, or null. For pages; never throws. */
export async function currentStaff(): Promise<User | null> {
  try {
    const supabase = await createClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getUser();
    return isStaff(data.user) ? data.user : null;
  } catch {
    return null;
  }
}

/** What to tell somebody the check turned away. Gives nothing else away. */
export const refusal = (e: unknown, page = 'This page') =>
  e instanceof Error && e.message === 'not-configured'
    ? `${page} needs the Supabase settings in Vercel (README, "Setting it up").`
    : 'Only club staff can do that. Sign in again and retry.';
