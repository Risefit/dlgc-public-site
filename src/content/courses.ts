/**
 * THE COURSES THAT ARE SOLD ONLINE — their dates, price, deposit and places.
 *
 * EVERYTHING HERE IS PUBLIC, and it is the one place these figures are set.
 * The server works out what to charge from this file; it never takes an
 * amount, a date or a number of places from a visitor's browser.
 *
 * WHERE THE FIGURES CAME FROM (the website editor, November 2026):
 *   - five-day residential course: £995 (the club's own price), weeks
 *     commencing 5 July, 19 July and 9 August 2027;
 *   - Solo in Summer: Monday 26 July to Sunday 22 August 2027. The brief was
 *     "about £2,000"; £2,000 is used so that the balance can be stated. THE
 *     COMMITTEE SHOULD CONFIRM THAT FIGURE before real money is taken;
 *   - a £400 deposit per person books a place, on either course, and is not
 *     refundable if the person cancels within two weeks of the course date;
 *   - six people at most on each course; after that, a waiting list.
 *
 * TO CHANGE A DATE, A PRICE OR THE DEPOSIT, change it here. The course pages'
 * own sentences (src/content/public-site.ts) take their figures from here too.
 */

/** The courses the club runs. The id is part of the page's address: /courses/<id>. */
export type CourseId = 'solo-in-summer' | 'five-day';

/** The most people on one course, either kind. */
export const COURSE_PLACES = 6;
/** Cancel fewer than this many days before the course starts and the deposit is kept. */
export const DEPOSIT_KEPT_DAYS = 14;
/**
 * When a place comes free and is offered to somebody on the waiting list, it
 * is kept for them this many days. A PROPOSAL by the website editor's
 * assistant, not club policy: change it if the club wants longer or shorter.
 */
export const OFFER_DAYS = 3;

export type CourseSale = {
  id: CourseId;
  name: string;
  /** the letter on the booking calendar */
  mark: 'C' | 'S';
  pricePence: number;
  depositPence: number;
  /** how many days each course lasts, counting the first */
  days: number;
  /** the first day of each course, YYYY-MM-DD */
  starts: string[];
};

export const COURSE_SALES: CourseSale[] = [
  { id: 'five-day', name: 'Five-day residential course', mark: 'C', pricePence: 99500, depositPence: 40000, days: 5, starts: ['2027-07-05', '2027-07-19', '2027-08-09'] },
  { id: 'solo-in-summer', name: 'Solo in Summer', mark: 'S', pricePence: 200000, depositPence: 40000, days: 28, starts: ['2027-07-26'] },
];

/** £400, £995, £2,000, £1,600.50 */
export const money = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', pence % 100 === 0 ? {} : { minimumFractionDigits: 2 })}`;

/** One course on its dates: the thing a person books a place on. */
export type CourseRun = {
  /** what the database calls it: "five-day:2027-07-05" */
  key: string;
  course: CourseId;
  name: string;
  mark: 'C' | 'S';
  start: string;
  end: string;
  /** "Mon 5 to Fri 9 July 2027" */
  label: string;
  pricePence: number;
  depositPence: number;
  places: number;
};

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function courseRuns(only?: CourseId): CourseRun[] {
  return COURSE_SALES.filter((c) => !only || c.id === only)
    .flatMap((c) =>
      c.starts.map((start) => {
        const first = new Date(`${start}T12:00:00Z`);
        const last = new Date(first.getTime() + (c.days - 1) * 86_400_000);
        const day = (d: Date, withMonth: boolean) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', ...(withMonth ? { month: 'long' } : {}), timeZone: 'UTC' });
        const sameMonth = first.getUTCMonth() === last.getUTCMonth();
        return {
          key: `${c.id}:${start}`,
          course: c.id,
          name: c.name,
          mark: c.mark,
          start,
          end: iso(last),
          label: `${day(first, !sameMonth)} to ${day(last, true)} ${last.getUTCFullYear()}`,
          pricePence: c.pricePence,
          depositPence: c.depositPence,
          places: COURSE_PLACES,
        };
      }),
    )
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

export const courseSale = (id: string) => COURSE_SALES.find((c) => c.id === id);
export const runByKey = (key: unknown) => (typeof key === 'string' ? courseRuns().find((r) => r.key === key) : undefined);

/** The deposit's terms, as the club gave them. Shown before anybody pays, and in the confirmation. */
export const depositTerms = (r: { depositPence: number; pricePence: number }) => [
  `A deposit of ${money(r.depositPence)} per person books the place.`,
  `The deposit is not refundable if you cancel within two weeks (${DEPOSIT_KEPT_DAYS} days) of the course start date.`,
  `The balance of ${money(r.pricePence - r.depositPence)} per person is paid to the club separately. The office will email you about it.`,
];
