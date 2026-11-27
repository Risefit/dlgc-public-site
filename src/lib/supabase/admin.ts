import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * THE SERVER'S OWN SUPABASE CLIENT — it holds the secret key.
 *
 * The secret key can read and change everything in the database: every
 * booking, every customer's name and address, every staff sign-in. So:
 *   - this file must only ever be imported by code that runs on the server
 *     (a route under src/app/api, or a "use server" file). Never a component
 *     that runs in the browser;
 *   - the public actions (src/app/(site)/actions.ts) use it only for the few
 *     things a visitor may do, and check everything a visitor sends;
 *   - every staff action checks who is asking first: requireStaff() in
 *     src/lib/staff.ts.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY in Vercel (no NEXT_PUBLIC_ prefix). Returns
 * null when it is missing: the public pages then still show, and ask visitors
 * to book by telephone. Stray spaces or a line break pasted in with either
 * value are trimmed off, because a key with a line break in it cannot be sent.
 */
export function adminClient(): SupabaseClient | null {
  if (typeof window !== 'undefined') throw new Error('adminClient() must never run in the browser');
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Write down why something failed, where the website editor can find it
 * (Vercel → the project → Logs). Only the reason is recorded — never a name,
 * an address, a password or a key.
 */
export function logSupabaseProblem(where: string, error: { message?: string; code?: string; status?: number } | null) {
  if (!error) return;
  const what = [error.status ? `HTTP ${error.status}` : '', error.code ?? '', error.message || 'no reason given'].filter(Boolean).join(' · ');
  console.error(`[site] ${where}: ${what}`);
}
