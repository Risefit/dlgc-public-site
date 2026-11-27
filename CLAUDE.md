# DLGC public website — working notes for Claude

Read this before changing anything. The person you are working for is a club volunteer,
not a developer: explain in plain English, and hand over changes they can apply with one
pasted command.

## What this is

The Derbyshire & Lancashire Gliding Club's **public** website. It sells the Glider Flight
Experience and carries the club's information pages. It was built in November 2026 and is
**standalone on purpose**: its own repository, Vercel project, Supabase database and staff
sign-in. The club also has a members' portal and a membership system (Free Flight); this
site shares nothing with either and must never read from, write to or sign in to them.

## Rules that must not be broken

1. **Nothing is invented.** Every fact on the site is the club's own: the price, the
   limits, the season, the telephone numbers. No flight times, no "only 2 left" unless the
   database says 2, and **no reviews that are not real**. A made-up review is against the
   law (Digital Markets, Competition and Consumers Act 2024) as well as wrong. If a fact
   is not known, leave it out and say so.
2. **The price is set in one place** — `PRODUCTS` in `src/content/fly.ts`, in pence. The
   server charges from there. Never take an amount from a browser.
3. **Nothing is booked because a browser says it was paid.** The server asks Stripe —
   paid? in full? in pounds? for this very order? — in `confirmFromStripe`
   (`src/lib/fly-orders.ts`), both when the buyer returns and when Stripe's signed message
   arrives. Do not add a way round it.
4. **Two people must never get the same seat.** Seats in a session are numbered and the
   database refuses a second voucher with the same session and seat (a unique index). The
   code writes and sees whether the database took it. Do not replace that with a count.
5. **Customers' details stay in the database.** Names, email addresses and telephone
   numbers are never written to a log, the repository or a note. The three tables can be
   reached only by the server; no browser has any access to them.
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
│   │   ├── courses/          The courses: a page listing them, and a page each
│   │   ├── membership/apply/ The membership application, as a form
│   │   ├── visiting-pilots/  Visiting pilots, and its eight pages
│   │   └── actions.ts        What a visitor can do. Everything they send is checked here
│   ├── office/               STAFF ONLY: bookings, sessions, vouchers, applications and
│   │                         course requests, staff sign-ins
│   ├── api/stripe/           Where Stripe tells the site a payment was made
│   ├── sitemap.ts robots.ts  For search engines
│   └── globals.css           Type, bands, .card / .link / .tap / .pill helpers
├── components/fly/           The public pages' parts (BookFlow is the calendar)
├── components/office/        The staff sign-in form and the staff list
├── content/                  ← MOST EDITS HAPPEN HERE. Plain words, no code
│   ├── fly.ts                The flight: price, sales words, who can fly, questions
│   ├── membership-form.ts    What the membership application asks and declares
│   └── public-site.ts        Every other page, as lists of blocks
└── lib/                      fly.ts (the booking engine), stripe.ts, fly-orders.ts
                              (what happens when money arrives), enquiries.ts (what
                              people send in), mail.ts, staff.ts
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
  shows the days the club flies and the two session times, with the office's number, but
  no "places left": nobody is counting them yet (rule 1).
- An **order** (`fly_orders`) is one purchase. A **voucher** (`fly_vouchers`) is one flight
  owed to one person: `held` while somebody pays (30 minutes), then `booked`, then `flown`;
  a gift is `unused` until its owner picks a date; `void` is finished with.
- **The calendar also marks the residential course weeks** (`COURSE_WEEKS` in
  `src/content/public-site.ts`), so a visitor sees everything on one calendar. A course
  is not sold online: the club reserves places by telephone or email with a deposit, and
  how many places a course has is not published. Pressing a course day says how to
  reserve and books nothing. Do not turn that into an online sale without the club giving
  the number of places and its terms for the deposit.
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
  `src/content/public-site.ts`), and "Courses" in the top menu opens them.
- **Solo in Summer is a new course, and only its outline is decided**: four weeks, about
  £2,000, two courses in the school summer holidays of 2027, and half-price membership for
  the first year afterwards (the website editor's brief, November 2026). The page says
  that and no more. It gives no dates, no list of what the price covers and no number of
  places, because the club has not set them; put them in when it has. **It never promises
  that anybody will go solo**: a pilot flies alone when the instructor says so, and the
  page says this in the club's own words. Do not turn "the aim" into a guarantee.
- **Six people at most on each course**, either kind (`COURSE_PLACES`; the club's figure).
  The site does not count them: the office does, from the requests it gets.
- **Neither course is sold online.** Each page has a short form that sends a note to the
  office ("ask for a place", or "tell me when the dates are announced"). No place is kept
  and nothing is paid.
- **The membership application** (`/membership/apply`) is the club's paper form as a web
  form, question for question. Its wording is in `src/content/membership-form.ts`; the
  declarations are the club's, word for word, and are not to be reworded. Nothing is paid
  with it. An applicant under 18 needs a parent or guardian's consent, and the server
  works the age out for itself.
- **Both go to the table `site_enquiries`** (`src/lib/enquiries.ts`), which only the
  server can reach, and are read by staff on `/office`, who mark them dealt with and
  delete them once copied to the club's own records. They hold an address, a date of
  birth and an emergency contact: never log them, and never put them in an email (the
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
- **Solo in Summer**: the dates, the final price and what it covers, any age limits, and the CFI's agreement to the wording about going solo. And the terms of
  the half-price first year of membership.
- The membership form: whether "Country" is a reduced fee or a membership type (the paper
  form lists it under reduced fees; the fee sheet lists it as a category), and what the
  office tells an applicant about paying.
- Real reviews, and a photograph from the cockpit, with the agreement of anybody in it.
- People named on the pages (junior members quoted, the clubhouse hosts, a photographer)
  are named because the present public website names them. Take a name out on request.
