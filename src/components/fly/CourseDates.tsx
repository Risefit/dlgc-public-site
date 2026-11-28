'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { coursePlaces, type CourseNumbers } from '@/app/(site)/course-actions';

/**
 * A COURSE'S DATES, EACH WITH A "BOOK A PLACE" BUTTON — on the course's own
 * page. The dates and prices are handed to it by the page (they are the
 * site's own content). The places left are asked for when the page opens, so
 * the number is today's and the page itself can still be kept ready-made.
 *
 * Until the number arrives, and if it cannot be had, the button still goes to
 * the booking page, which reads it again. It never shows a number it has not
 * been given.
 */
export type CourseDate = { key: string; start: string; label: string; href: string };

export default function CourseDates({ dates, price, deposit, calendar }: { dates: CourseDate[]; price: string; deposit: string; calendar: boolean }) {
  const [numbers, setNumbers] = useState<CourseNumbers | null>(null);
  useEffect(() => {
    let on = true;
    coursePlaces()
      .then((n) => on && setNumbers(n))
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, []);

  return (
    <ul className={`grid gap-3 ${dates.length > 1 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'max-w-md'}`} data-course-dates>
      {dates.map((d) => {
        const n = numbers?.ready ? numbers.runs.find((r) => r.key === d.key) : undefined;
        const full = n ? !n.canBook && !n.started : false;
        return (
          <li key={d.key} className="card flex flex-col p-4" data-run={d.start}>
            <span className="text-lg font-semibold text-navy">{d.label}</span>
            <span className="mt-1 text-inkMuted">
              {price} per person · {deposit} deposit to book
            </span>
            <span className={`mt-1 min-h-[1.6em] font-medium ${n?.canBook ? 'text-good' : 'text-warn'}`} aria-live="polite">
              {!n ? '' : n.started ? 'This course has started' : n.canBook ? `${n.left} ${n.left === 1 ? 'place' : 'places'} left` : n.waiting > 0 ? `Full · ${n.waiting} on the waiting list` : n.left > 0 ? 'Waiting list' : 'Full'}
            </span>
            {!n?.started && (
              <Link href={d.href} className="pill-solid mt-3 justify-center">
                {full ? 'Join the waiting list' : 'Book a place'}
                <span className="sr-only">: {d.label}</span>
              </Link>
            )}
            {calendar && (
              <Link href={`/book?month=${d.start.slice(0, 7)}`} className="tap link mt-1 justify-center text-sm font-semibold">
                Show on the calendar<span className="sr-only">: {d.label}</span>
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
