# DLGC public website

The Derbyshire & Lancashire Gliding Club's public website: it sells the Glider Flight
Experience (calendar, booking, card / Apple Pay / Google Pay, gift vouchers) and carries
everything the club says about itself — membership, juniors, courses, the fleet,
facilities, history, visiting pilots, the Vintage Rally, the gallery and contact details.

**It stands alone.** Its own code, its own Vercel project, its own database, its own staff
sign-in. It shares nothing with the members' portal and nothing with Free Flight.

Next.js 16 · Tailwind · Supabase (bookings and staff sign-in) · Stripe Checkout (payment) ·
Resend (confirmation emails, optional).

---

## Launching it — the short version

The site works in three stages. Each one is useful without the next.

| Stage | What you do | What you get |
|---|---|---|
| 1. Look | Put the code on GitHub, import it into Vercel. No settings. | The whole public site to look round. The calendar shows when the club flies, and asks visitors to ring the office to book. |
| 2. Bookings in preview | Create a Supabase project, run one SQL file, add three settings in Vercel. | The calendar opens for the season by itself; bookings, vouchers, the course and membership forms and the staff page all work. "Payment" is a stand-in that takes no money, and an orange strip says so. |
| 3. Real money | The treasurer opens a Stripe account and adds two settings in Vercel. | Real card, Apple Pay and Google Pay payments. The strip goes; search engines are let in. |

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

1. On supabase.com: **New project** (any name, e.g. `dlgc-public`; region London). This is
   a new, separate project — not the members' portal's.
2. In it: **SQL Editor → New query**, paste the whole of `supabase/setup.sql`, **Run**.
3. Still in Supabase: **Authentication → Sign In / Providers**, and turn **off** "Allow
   new users to sign up". (Nobody who signs up could get into the staff page anyway, but
   there is no reason to allow it.)
4. Make the first staff sign-in: follow the six lines at the foot of `supabase/setup.sql`.
5. In Vercel → the project → **Settings → Environment Variables**, add these three, from
   Supabase → **Project Settings → API**:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the `anon` / publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | the `service_role` / secret key. **Never share this one or put it anywhere else.** |

6. Vercel → **Deployments** → the latest → **⋯ → Redeploy**.
7. Open the site's booking calendar. **The season is already there**: every day from
   1 March to 31 October, a morning session from 8:30am and an afternoon session from
   1:30pm, three places in each. Nobody has to open them. Go to `/office` and sign in to
   see who books.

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

Card details never reach this site: the buyer pays on Stripe's own page.

### Optional settings

| Name | What it is for |
|---|---|
| `SITE_URL` | The address the public uses, e.g. `https://www.glidingclub.org.uk`, once the club's domain points here. Used in emails, on vouchers and by Stripe. Until it is set, Vercel's own address is used. |
| `OFFICE_NOTIFY_EMAIL` | An address to be told when a membership application or course request arrives. The email carries no personal details; they are read on `/office`. Needs the two email settings below. |
| `RESEND_API_KEY`, `MAIL_FROM` | Confirmation emails through resend.com. `MAIL_FROM` is the sender, e.g. `DLGC Flights <bookings@glidingclub.org.uk>`, on a domain verified in Resend. Without them nothing is emailed and the thank-you page is the customer's receipt. |

---

## Day to day

- **The season** (which months, which days, the two start times, how many places) is
  `SEASON` and `SESSIONS` in `src/content/fly.ts`. The site opens those sessions by itself
  and never undoes what staff change.
- **Staff page**: `/office` (also "Staff sign-in" at the foot of every page). Close a
  session or change how many it takes, open an extra one, see who is booked and ring them, mark flights as flown, cancel a session for
  weather (everybody in it can then choose another date, free), issue a voucher by hand
  for a telephone sale or an old voucher, and add or remove colleagues' sign-ins.
- **Membership applications and course requests** arrive on the same page, under the
  bookings. Each opens to show what the person typed. Get in touch with them, press "Mark
  as dealt with", and delete the entry once it is copied to the club's own records: the
  website should not go on holding people's details. Nobody pays anything through these
  forms. To be emailed when one arrives, set `OFFICE_NOTIFY_EMAIL` in Vercel (needs the
  email settings above); the email says only that something has arrived.
- **A forgotten staff password**: another member of staff removes the sign-in and adds it
  again with a new password; or in Supabase → Authentication → Users → the user → reset.
- **To change the price, the wording, a date or a telephone number**: edit
  `src/content/fly.ts` (the flight: price, what is included, who can fly, questions) or
  `src/content/public-site.ts` (every other page). Both are plain lists of words, with
  notes at the top.
- **Courses**: each has its own page under `/courses`, written in `COURSE_PAGES` in
  `src/content/public-site.ts`. **Solo in Summer** has no dates yet: when the club fixes
  them, put them in `soloInSummer` there and in the page's words, with the final price
  and what it covers.
- **The membership application** asks what the club's paper form asks. Its questions and
  declarations are in `src/content/membership-form.ts`.
- **Residential course weeks** are marked on the booking calendar with a "C" and listed
  on the Learn to glide page. They come from `COURSE_WEEKS` near the top of
  `src/content/public-site.ts`: change the dates there each year (and the same dates in
  the words of the `five-day` course page lower down). A course is reserved with the office
  by telephone or email, as the club asks; the calendar says so and takes no course booking.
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

- It does not touch the members' portal or Free Flight, and holds no member's data.
- It keeps no card details. It has no analytics and sets no cookies for visitors.
- It does not invent anything: every fact is the club's own, from its present website.
