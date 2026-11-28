import Link from 'next/link';
import { redirect } from 'next/navigation';
import FlightsAdmin from '@/components/FlightsAdmin';
import StaffPanel from '@/components/office/StaffPanel';
import EnquiriesPanel from '@/components/office/EnquiriesPanel';
import CoursesPanel from '@/components/office/CoursesPanel';
import { currentStaff } from '@/lib/staff';
import { listEnquiries, listStaff, loadFlights, signOut } from './actions';
import { loadCourses } from './course-actions';

export const metadata = { title: 'Bookings' };
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * THE OFFICE PAGE — for club staff only. The public's bookings: which
 * flying sessions are open, who is coming, and the buttons to open, close
 * and cancel; the courses, with who is booked and who is waiting; what has
 * been sent in; then who else may sign in here. Anybody who is not staff is sent
 * to the sign-in page.
 */
export default async function OfficePage() {
  const me = await currentStaff();
  if (!me) redirect('/office/login');
  const [data, courses, staff, enquiries] = await Promise.all([loadFlights(), loadCourses(), listStaff(), listEnquiries()]);
  return (
    <>
      <header className="ground-dark">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pb-8 pt-7">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/85">Club staff only</p>
            <h1 className="display mt-1 text-4xl text-white lg:text-5xl">
              Flight and course <em>bookings</em>
            </h1>
            <p className="mt-2 max-w-2xl text-white/90">Flights: open sessions, see who is coming, cancel for weather, issue a voucher. Courses: who is booked and who is waiting. Membership applications are further down.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className="pill-ghost">
              Public website
            </Link>
            <form action={signOut}>
              <button type="submit" className="pill-ghost">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {'ok' in data ? (
          <p role="alert" className="card border-l-4 border-bad p-5 text-bad">
            {data.message}
          </p>
        ) : (
          <FlightsAdmin data={data} />
        )}
        <CoursesPanel data={courses} />
        <EnquiriesPanel ready={enquiries.ready} rows={enquiries.rows} />
        <StaffPanel staff={staff} />
      </main>
    </>
  );
}
