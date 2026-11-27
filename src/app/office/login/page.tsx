import Link from 'next/link';
import { redirect } from 'next/navigation';
import SignInForm from '@/components/office/SignInForm';
import { currentStaff } from '@/lib/staff';

export const metadata = { title: 'Staff sign-in' };
export const dynamic = 'force-dynamic';

/** The way in to the office pages. For club staff; the public never needs it. */
export default async function OfficeLogin() {
  if (await currentStaff()) redirect('/office');
  const ready = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return (
    <main className="ground-dark grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-md">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/85">Derbyshire &amp; Lancashire Gliding Club</p>
        <h1 className="display mt-2 text-4xl text-white">
          Staff <em>sign-in</em>
        </h1>
        <div className="card-panel mt-6 p-6">
          {ready ? (
            <SignInForm />
          ) : (
            <p role="alert" className="text-ink">
              Signing in is not set up yet. The site needs its Supabase settings in Vercel: see “Setting it up” in the README.
            </p>
          )}
        </div>
        <p className="mt-5 text-white/90">
          Here to book a flight?{' '}
          <Link href="/" className="tap font-semibold text-white underline decoration-white/50 underline-offset-4">
            Go to the public website
          </Link>
        </p>
      </div>
    </main>
  );
}
