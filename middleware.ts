import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * THE LOCK ON THE OFFICE DOOR.
 *
 * Only addresses under /office pass through here (see `matcher` at the
 * foot). Everything else on the site is public and is not touched.
 *
 *   /office/login                → anybody: it is the way in
 *   anything else under /office  → only somebody signed in and marked as
 *                                  staff (src/lib/staff.ts); everybody else is
 *                                  sent to the sign-in page
 *
 * It also keeps a staff member's sign-in fresh while they work. It fails
 * SHUT: if the Supabase settings are missing, nobody gets in. The page and
 * every action behind it make the same check again for themselves.
 *
 * This file cannot import from src/, so the one rule it needs (the `office`
 * mark) is repeated here. Keep it in step with src/lib/staff.ts.
 */
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const login = path === '/office/login';

  const toLogin = () => {
    const target = request.nextUrl.clone();
    target.pathname = '/office/login';
    target.search = '';
    const res = NextResponse.redirect(target);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  };

  if (!url || !key) return login ? NextResponse.next() : toLogin();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Asks Supabase who this is, every time, so a sign-in that has been removed
  // stops working on the very next click.
  let staff = false;
  try {
    const { data } = await supabase.auth.getUser();
    staff = data.user?.app_metadata?.office === true;
  } catch {
    staff = false;
  }

  if (!staff && !login) return toLogin();
  // What staff see is theirs: nothing on the way should keep a copy.
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/office', '/office/:path*'] };
