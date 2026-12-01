# DLGC public website — working notes for Claude

Read this before changing anything. The person you are working for is a club volunteer,
not a developer: explain in plain English, and hand over changes they can apply with one
pasted command.

## What this is

The Derbyshire & Lancashire Gliding Club's **public** website. It sells the Glider Flight
Experience, takes bookings and deposits for the club's courses, and carries the club's
information pages. It was built in November 2026 as its own repository and Vercel
project, with its own staff page. The club also has a members' portal and a membership
system (Free Flight).

**The database is shared with the members' portal** (the website editor's decision,
November 2026, to avoid a second Supabase project). That makes three rules:

- This site uses **only its own five tables**: `fly_slots`, `fly_orders`, `fly_vouchers`,
  `course_places`, `site_enquiries`. Never read, write, alter or join any other table in
  the project (`portal_…`, `reading_…`, `submissions`). They are the portal's, and some
  hold members' health and emergency details.
- **Sign-ins are shared too.** A member of staff here may be the same account as a
  portal member. So this site **never deletes an account and never changes a password**:
  adding staff gives an existing account the `office` mark (or makes a new account for
  somebody who has none); removing staff takes the mark away. It never touches the
  portal's own marks (`portal_member`, `portal_admin`).
- `supabase/setup.sql` must stay safe to run in that project: `create … if not exists`
  only, nothing dropped, nothing outside this site's own tables.

It shares nothing with Free Flight and must never read from, write to or sign in to it.

**The addresses (December 2026).** This site is `www.camphillgliding.co.uk` (the bare
`camphillgliding.co.uk` redirects to it); the members' portal is
`members.camphillgliding.co.uk`. "Members" at the top right of every page (and first in
the Menu on a phone, and in the footer) is a plain link to the portal's sign-in page:
`club.membersUrl` in `src/content/fly.ts`. That link is the whole of the connection
between the two sites; do not add a sign-in box for the portal here. Set `SITE_URL` in
Vercel to `https://www.camphillgliding.co.uk` so emails and Stripe use that address.

## Rules that must not be broken

1. **Nothing is invented.** Every fact on the site is the club's own: the price, the
   limits, the season, the telephone numbers. No flight times, no "only 2 left" unless the
   database says 2, and **no reviews that are not real**. A made-up review is against the
   law (Digital Markets, Competition and Consumers Act 2024) as well as wrong. If a fact
   is not known, leave it out and say so.
2. **A price is set in one place** — the flight in `PRODUCTS` in `src/content/fly.ts`, a
   course's price and deposit in `COURSE_SALES` in `src/content/courses.ts`, in pence.
   The server charges from there. Never take an amount from a browser.
3. **Nothing is booked because a browser says it was paid.** The server asks Stripe —
   paid? in full? in pounds? for this very order? — in `confirmFromStripe`
   (`src/lib/fly-orders.ts`), both when the buyer returns and when Stripe's signed message
   arrives. Do not add a way round it.
4. **Two people must never get the same seat.** Seats in a session are numbered and the
   database refuses a second voucher with the same session and seat (a unique index). The
   code writes and sees whether the database took it. Do not replace that with a count.
   Places on a course work the same way (`course_places`, `takePlaces`).
5. **Customers' details stay in the database.** Names, email addresses and telephone
   numbers are never written to a log, the repository or a note. This site's tables can
   be reached only by the server; no browser has any access to them.
6. **Every staff action begins with `requireStaff()`** (`src/lib/staff.ts`). Never import
   `src/lib/supabase/admin.ts` into a component marked `'use client'`.
7. **Never handle secret keys.** The Supabase secret key and the Stripe keys are typed
   into Vercel by the club. Never ask for them, never put one in the repository or a chat.
8. **The Bradwell Edge page is safety wording** for hang glider and paraglider pilots
   (`bradwell-edge` in `src/content/public-site.ts`). It is carried word for word from the
   club. Never reword it; paste the club's new wording in whole.
9. **Built for a phone first, and for everybody**: nothing that works only on hover; no
   sideways scrolling at 390px wide; link text says where it goes; colour is never the only
   signal; everything pressable is at least 44 × 44px; type is 18px.

## Where things live

```
src/
├── app/
│   ├── layout.tsx            The typefaces. Nothing else
│   ├── (site)/               EVERY PUBLIC PAGE. layout.tsx is the header and footer
│   │   ├── page.tsx          The home page, which is the sales page
│   │   ├── book/ gift/ redeem/   Buy on a date · buy as a gift · use a voucher or move a date
│   │   ├── pay/[id]/         The stand-in payment page, while there is no Stripe key
│   │   ├── thanks/           The receipt
│   │   ├── v/[code]/         One booking or voucher. The code is the key to it
│   │   ├── [page]/           The information pages (learn to glide, membership, fleet …)
│   │   ├── courses/          The courses: a page listing them, a page each, each one's
│   │   │                     booking page (…/book), and one person's place (place/…)
│   │   ├── membership/apply/ The membership application, as a form
│   │   ├── visiting-pilots/  Visiting pilots, and its eight pages
│   │   ├── actions.ts        What a visitor can do about a flight, and the membership form
│   │   └── course-actions.ts What a visitor can do about a course. Everything is checked here
│   ├── office/               STAFF ONLY: bookings, sessions, vouchers, the courses and
│   │                         their waiting lists, applications, staff sign-ins
│   ├── api/stripe/           Where Stripe tells the site a payment was made
│   ├── sitemap.ts robots.ts  For search engines
│   └── globals.css           Type, bands, .card / .link / .tap / .pill helpers
├── components/fly/           The public pages' parts (BookFlow is the calendar)
├── components/office/        The staff sign-in form and the staff list
├── content/                  ← MOST EDITS HAPPEN HERE. Plain words, no code
│   ├── fly.ts                The flight: price, sales words, who can fly, questions
│   ├── courses.ts            The courses: dates, price, deposit, places. Charged from here
│   ├── membership-form.ts    What the membership application asks and declares
│   └── public-site.ts        Every other page, as lists of blocks
└── lib/                      fly.ts (the booking engine), courses.ts (places on courses),
                              checkout.ts (the steps every purchase shares), stripe.ts,
                              fly-orders.ts (what happens when money arrives, and the
                              receipt), course-mail.ts, enquiries.ts (what people send
                              in), mail.ts, staff.ts
middleware.ts                 The lock on /office. Nothing else passes through it
supabase/setup.sql            The whole database. Run once
scripts/copy-public-files.mjs Copies photographs and PDFs in from the present website
```

## How the booking works

- A **session** (`fly_slots`) is a morning or an afternoon on a day, with a number of
  places. Nothing can be booked on a day with none.
- **The season opens by itself.** `SEASON` in `src/content/fly.ts` is the club's standing
  pattern (given November 2026): every day from 1 March to 31 October, a morning session
  from 8:30am and an afternoon session from 1:30pm, three places in each. `ensureSeason`
  in `src/lib/fly.ts` adds whatever sessions of the season are missing, at most once a
  day, and **only ever adds**: a session staff have closed, cancelled or resized is left
  as they set it. Staff use `/office` for exceptions, not to open the season. The times
  are in `SESSIONS`, and `sessionLabel()` puts them wherever a session is named.
- **Without the database nothing can be booked**, and the calendar says so. It still
  shows the days the club flies, the two session times and the courses, but no "places
  left": nobody is counting them yet (rule 1).
- An **order** (`fly_orders`) is one purchase. A **voucher** (`fly_vouchers`) is one flight
  owed to one person: `held` while somebody pays (30 minutes), then `booked`, then `flown`;
  a gift is `unused` until its owner picks a date; `void` is finished with.
- **The calendar also marks the courses** (`courseRuns()` in `src/content/courses.ts`):
  a C on each day of a five-day residential course, an S on each day of Solo in Summer.
  Pressing a marked day shows the course, the places left and a button to its booking page.
- "Learn to glide" (`/learn-to-glide`) is the present website's "Our offer" page: the
  ways to start and the twenty questions. `/glide-with-us` redirects to it
  (`next.config.mjs`). When a page is merged or moved, add a redirect; never just remove one.
- A date can be changed online until `CHANGE_UNTIL_DAYS` (2) days before; after that the
  office does it. A session cancelled for weather frees everybody in it to rebook, free.
- While there is no `STRIPE_SECRET_KEY` the site is a **preview**: the pay step is a
  stand-in page, every booking is marked as a test, an orange strip says so on every page
  and search engines are kept out. With a Stripe *test* key it is still a preview. Only a
  *live* key removes the strip.

## Courses, and what people send in

- **Courses have a page each under `/courses`** (`COURSE_PAGES` in
  `src/content/public-site.ts`), and "Courses" in the top menu opens them. **Both are
  booked online** at `/courses/<course>/book`.
- **The figures are the website editor's, given November 2026**, and live in
  `src/content/courses.ts`: five-day course £995, weeks commencing 5 July, 19 July and
  9 August 2027; Solo in Summer Monday 26 July to Sunday 22 August 2027; a **£400 deposit
  per person** books a place on either and **is not refundable if the person cancels
  within two weeks of the course date**; six people at most; a waiting list after that.
  The Solo in Summer price was given as "about £2,000" and £2,000 is used: **for the
  committee to confirm**, with what the price covers, which the page does not yet say.
- **Solo in Summer never promises that anybody will go solo**: a pilot flies alone when
  the instructor says so, and the page says this in the club's own words. Do not turn
  "the aim" into a guarantee.
- **How a course booking works** (`src/lib/courses.ts`). A row of `course_places` is one
  person's place. `held` for 35 minutes while the deposit is paid, then `booked`. The
  order is an ordinary `fly_orders` row of kind `course`, paid through the same Stripe
  check as a flight (rule 3). The receipt and confirmation are one email.
- **The waiting list comes first.** When a course is full the booking form joins the
  list instead (`waiting`: no seat, nothing paid). While anybody is waiting, a place that
  comes free is **not** sold to the public: staff press "Offer a place" on `/office`, the
  person is emailed a link, and the place is theirs (`offered`) for `OFFER_DAYS` (3: a
  proposal, not club policy) to pay the deposit. An offer not taken up lapses and the
  next person can be offered it. Each person's link (`/courses/place/<token>`) shows
  where they stand and lets them come off the list; the token is the key to that one row.
- **The site takes the deposit only.** The balance is collected by the office, and
  refunds are made by the club in Stripe; cancelling a place on `/office` frees the seat,
  emails the person, and tells staff whether the terms make the deposit refundable.
- **Bookings the office already holds must be entered on `/office`** ("Enter a booking
  the office took itself"), or the website will sell those places again.
- **The membership application** (`/membership/apply`) is the club's paper form as a web
  form, question for question. Its wording is in `src/content/membership-form.ts`; the
  declarations are the club's, word for word, and are not to be reworded. Nothing is paid
  with it. An applicant under 18 needs a parent or guardian's consent, and the server
  works the age out for itself.
- **It goes to the table `site_enquiries`** (`src/lib/enquiries.ts`), which only the
  server can reach, and is read by staff on `/office`, who mark it dealt with and
  delete it once copied to the club's own records. It holds an address, a date of
  birth and an emergency contact: never log it, and never put it in an email (the
  note that tells the office something has arrived carries no details, on purpose).

## How the page order was chosen

The home page follows what a first-time buyer needs, in order: what it is and what it
costs on the first screen (one price, nothing added later); what happens on the day;
what is included and who can fly, before anybody pays; the weather promise; the gift;
questions; then the club itself. Every information page ends in an invitation to do
something. The research behind this is summarised at the top of
`src/app/(site)/page.tsx`. Do not add a second product, an account, or a required field
without a reason as good as the ones for leaving them out.

## Verifying a change

```bash
npm run build
```
Then look at it at **390px wide** as well as on a desktop, and confirm there is no
sideways scroll. For anything touching booking or payment, check that a made-up amount,
somebody else's payment, an unsigned Stripe message and two people after the last seat
are all still refused.

## Open questions for the club (not for the code)

- Where public bookings are to live, and how vouchers already sold are honoured ("Issue
  a voucher by hand" on the office page makes one for any that turn up).
- The arrival time for each session, a minimum age, and how long a visit takes — the
  present website gives none of them, so neither does this.
- The minimum weight: 45 kg on one page of the present website, absent on another. The
  stricter is used.
- Whether the refund terms in the club's PDF are still what it wants, and fair in law.
- "Change your date online up to 2 days before" is a proposal, not club policy.
- **Solo in Summer**: the price (£2,000 is used) and what it covers, any age limits,
  and the CFI's agreement to the wording about going solo. And the terms of the
  half-price first year of membership.
- **The deposit**: £400 here; the club's present website says £200. Whether a deposit is
  refunded when somebody cancels more than two weeks ahead (the site assumes yes, from
  "not refundable within two weeks"), and whether all of this is fair in law.
- **The balance**: when and how the office collects it. It could be taken online too.
- **Solo in Summer overlaps the five-day course of 9 August 2027.** Whether the club has
  the instructors and gliders for both is for the CFI.
- How long a place offered from a waiting list is kept (three days is a proposal).
- The membership form: whether "Country" is a reduced fee or a membership type (the paper
  form lists it under reduced fees; the fee sheet lists it as a category), and what the
  office tells an applicant about paying.
- Real reviews, and a photograph from the cockpit, with the agreement of anybody in it.
- People named on the pages (junior members quoted, the clubhouse hosts, a photographer)
  are named because the present public website names them. Take a name out on request.
