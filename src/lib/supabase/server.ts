import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

/**
 * The Supabase client that knows WHO IS SIGNED IN — used only by the staff
 * pages under /office. It reads the sign-in from the browser's cookies and
 * holds the public key only, so by itself it can do nothing a visitor could
 * not. Returns null when Supabase is not set up.
 */
export async function createClient() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return null;
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called while a page is being drawn, when cookies cannot be set.
          // middleware.ts keeps the sign-in fresh instead.
        }
      },
    },
  });
}
