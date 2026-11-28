# DLGC public website

The Derbyshire & Lancashire Gliding Club's public website: it sells the Glider Flight
Experience (calendar, booking, card / Apple Pay / Google Pay, gift vouchers), takes
bookings and deposits for the club's courses, and carries everything the club says about
itself — membership, juniors, courses, the fleet, facilities, history, visiting pilots,
the Vintage Rally, the gallery and contact details.

**It stands alone as a website**: its own code, its own Vercel project, its own staff
page. **Its database is the club's existing Supabase project** (the one the members'
portal uses; decided November 2026, to avoid paying for a second). It keeps to five
tables of its own there and never reads or changes the portal's. It shares nothing with
Free Flight.

Next.js 16 · Tailwind · Supabase (bookings and staff sign-in) · Stripe Checkout (payment) ·
Resend (confirmation and receipt emails).

---

## Launching it — the short version

The site works in three stages. Each one is useful without the next.

| Stage | What you do | What you get |
|---|---|---|
| 1. Look | Put the code on GitHub, import it into Vercel. No settings. | The whole public site to look round. The calendar shows when the club flies and the courses, and says online booking is not switched on yet. |
| 2. Bookings in preview | Run one SQL file in the club's Supabase project, add three settings in Vercel. | The calendar opens for the season by itself; flight bookings, vouchers, course bookings and waiting lists, the membership form and the staff page all work. "Payment" is a stand-in that takes no money, and an orange strip says so. |
| 3. Real money | The treasurer opens a Stripe account and adds two settings in Vercel. | Real card, Apple Pay and Google Pay payments. The strip goes; search engines are let in. |
| 4. Emails | Two settings in Vercel for the club's email sender (Resend). | Every buyer gets a confirmation with a receipt by email; people on a waiting list are emailed when a place comes free. |

### Stage 1 — put it on Vercel

1. On github.com: **New repository** → name it `dlgc-public-site` → **Private** → tick
   "Add a README file" → Create.
2. On the repository page: **Code → Codespaces → Create codespace on main**.
3. Drag `dlgc-public-site.zip` into the file list on the left of the Codespace, then paste
   this into the Terminal at the bottom and press Enter:
   ```bash
   unzip -o dlgc-public-site.zip && rm dlgc-public-site.zip && git add -A && git commit -m "DLGC public website" && git push
   ```
4. On vercel.com: **Add New → Project** → choose `dlgc-public-site` → **Deploy**. Nothing
   to fill in. In a minute or two it gives you the address.

**Do step 3 before step 4.** If the project is made in Vercel while the repository holds
only its README, Vercel publishes an empty site ("404: This page doesn't exist"). Nothing
is broken: do step 3 and Vercel builds the real site by itself a minute later.

**If visitors are asked to log in to Vercel**: in Vercel → the project → Settings →
Deployment Protection, turn "Vercel Authentication" off (or set it to protect previews
only). A public website must not ask its visitors to sign in to Vercel, and Stripe's
messages could not get through either.

### Stage 2 — bookings, in preview

The site uses the club's existing Supabase project, `dlgc-members-portal`. It adds five
tables of its own and leaves everything else there alone.

1. On supabase.com, open the project **dlgc-members-portal** → **SQL Editor → New query**,
   paste the whole of `supabase/setup.sql`, **Run**. It is safe to run twice.
2. Give yourself the staff mark: follow the lines at the foot of `supabase/setup.sql`
   (one statement, with your own email address in it). You then sign in at `/office` with
   the **same email address and password you use for the members' portal**.
3. In Vercel → the **dlgc-public-site** project → **Settings → Environment Variables**,
   add these three. They are the same three values the members' portal's own Vercel
   project already has; copy them from Supabase → **Project Settings → API**:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the `anon` / publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | the `service_role` / secret key. **Never share this one or put it anywhere else.** |

4. Vercel → **Deployments** → the latest → **⋯ → Redeploy**.
5. Open the site's booking calendar. **The season is already there**: every day from
   1 March to 31 October, a morning session from 8:30am and an afternoon session from
   1:30pm, three places in each. Nobody has to open them. The courses can be booked from
   their own pages and from the calendar. Go to `/office` and sign in to see who books.
6. **Enter the course bookings the office already holds** ("Enter a booking the office
   took itself", under Courses on `/office`). The website sells six places a course and
   does not know about a place reserved by telephone until it is entered there.

"Allow new users to sign up" should be **off** in Supabase → Authentication (it should be
already, for the portal). A sign-in made on this site's staff page cannot open the
members' portal, and removing somebody from staff here never deletes their sign-in.

### Stage 3 — real payments

The treasurer does this; the keys are the club's and nobody else should see them.

1. Open a Stripe account in the club's name at stripe.com, paying into the club's bank.
2. Vercel → Environment Variables: add `STRIPE_SECRET_KEY` (Stripe → Developers → API keys).
3. Stripe → Developers → Webhooks → **Add endpoint**: address
   `https://<the site's address>/api/stripe`, events `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` and `checkout.session.expired`. Put the
   "signing secret" it shows into Vercel as `STRIPE_WEBHOOK_SECRET`.
4. Redeploy.

Do it first with Stripe's **test** keys and buy a flight with Stripe's test card
(4242 4242 4242 4242, any future date, any three digits): the orange strip stays and no
money moves. Swap in the **live** keys when the committee is ready, redeploy, and press
"Clear the test bookings" on the office page.

Card details never reach this site: the buyer pays on Stripe's own page. With live keys
Stripe also emails the buyer its own receipt for each payment.

### Stage 4 — confirmation and receipt emails

Without this the site still works: the thank-you page is the confirmation and a
printable receipt, and (with live Stripe keys) Stripe emails its own receipt. But nobody
on a waiting list can be emailed when a place comes free, so do it before courses fill.

1. A Resend account for the club (resend.com), with the club's domain verified in it
   (Resend shows the DNS records to add). The members' portal needs the same account.
2. Vercel → Environment Variables: `RESEND_API_KEY` (from Resend → API Keys) and
   `MAIL_FROM`, the sender, for example `DLGC Bookings <bookings@glidingclub.org.uk>`.
3. Optional: `OFFICE_NOTIFY_EMAIL`, an address to be told when a course is booked, a
   waiting list is joined or a membership application arrives. That email carries no
   personal details.
4. Redeploy.

### Optional settings

| Name | What it is for |
|---|---|
| `SITE_URL` | The address the public uses, e.g. `https://www.glidingclub.org.uk`, once the club's domain points here. Used in emails, on vouchers and by Stripe. Until it is set, Vercel's own address is used. |
| `OFFICE_NOTIFY_EMAIL` | See stage 4. |

---

## Day to day

- **The season** (which months, which days, the two start times, how many places) is
  `SEASON` and `SESSIONS` in `src/content/fly.ts`. The site opens those sessions by itself
  and never undoes what staff change.
- **Staff page**: `/office` (also "Staff sign-in" at the foot of every page). Close a
  session or change how many it takes, open an extra one, see who is booked and ring them, mark flights as flown, cancel a session for
  weather (everybody in it can then choose another date, free), issue a voucher by hand
  for a telephone sale or an old voucher, and add or remove colleagues' sign-ins.
- **Courses** have their own part of the staff page: for each course on its dates, who
  is booked, who has been offered a place, and the waiting list in order. Cancel a place
  (the seat is free again at once, and the page says whether the terms make the deposit
  refundable; the refund itself is made in Stripe). When a place is free and somebody is
  waiting, press "Offer a place": they are emailed a link to pay the deposit and the
  place is kept for them for three days. Enter bookings the office took itself so the
  website cannot sell those places again. **The balance of a course's price is not
  collected by the website**: the office does that.
- **Membership applications** arrive on the same page, under the
  bookings. Each opens to show what the person typed. Get in touch with them, press "Mark
  as dealt with", and delete the entry once it is copied to the club's own records: the
  website should not go on holding people's details. Nobody pays anything through these
  forms. To be emailed when one arrives, set `OFFICE_NOTIFY_EMAIL` in Vercel (needs the
  email settings above); the email says only that something has arrived.
- **A forgotten staff password**: it is the same password as the person's members'
  portal sign-in, so it is reset the way the portal's is (a portal controller gives a
  temporary one). For somebody with no portal sign-in: Supabase → Authentication → Users
  → the user → reset.
- **To change the price, the wording, a date or a telephone number**: edit
  `src/content/fly.ts` (the flight: price, what is included, who can fly, questions) or
  `src/content/public-site.ts` (every other page). Both are plain lists of words, with
  notes at the top.
- **Courses: dates, prices, the deposit, the number of places** are all in one short
  file, `src/content/courses.ts`. Change a date or a price there and the course pages,
  the calendar (C for a five-day course, S for Solo in Summer), the booking page and
  what is charged all follow. The pages' other words are `COURSE_PAGES` in
  `src/content/public-site.ts`. **The Solo in Summer price (£2,000) and what it covers
  are for the committee to confirm** before live payments are switched on.
- **The membership application** asks what the club's paper form asks. Its questions and
  declarations are in `src/content/membership-form.ts`.
- **Reviews**: `reviews` in `src/content/fly.ts` is empty and the section stays hidden
  until real ones are put in, word for word, with where each was posted. Never invent one.

## Photographs and documents

The information pages show photographs and PDFs that still live on the club's present
website and are fetched from it. That is fine while it runs. **Before it is switched off
— or straight away if any photograph does not show — run this once in the Codespace**:

```bash
node scripts/copy-public-files.mjs && git add -A && git commit -m "Photographs and documents copied in" && git push
```

It copies every file the pages name into `public/site/` and switches the pages over to
the copies. If any file cannot be fetched it says which, and changes nothing.

## Run it on your own computer

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # must pass before pushing
```

## What it deliberately does not do

- It does not read or change the members' portal's tables, though it lives in the same
  Supabase project; it does not touch Free Flight; it holds no member's data.
- It does not collect the balance of a course's price, and it does not make refunds:
  the office does both.
- It keeps no card details. It has no analytics and sets no cookies for visitors.
- It does not invent anything: every fact is the club's own, from its present website.
