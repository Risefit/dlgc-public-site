-- THE DLGC PUBLIC WEBSITE — its tables. Run this once.
--
-- WHERE: the Supabase project whose address the site has been given in
-- Vercel. From November 2026 that is the club's existing project (the one
-- the members' portal uses). THIS FILE ONLY ADDS FIVE TABLES OF ITS OWN
-- (fly_slots, fly_orders, fly_vouchers, course_places, site_enquiries). It
-- does not read, change or remove anything that is already there.
--
-- HOW: Supabase → SQL Editor → New query → paste the whole of this file →
-- Run. It is safe to run twice. Then give the first member of staff their
-- mark: see the foot of this file.
--
-- SELLING FLIGHTS TO THE PUBLIC — the booking engine.
--
-- Three tables (a fourth, for courses, and a fifth, for what people send
-- in, are further down).
--
-- 1. fly_slots — the flying sessions the club has opened for the public: a
--    day, morning or afternoon, and how many people can fly in it. A
--    member of staff opens and closes them on the office page of the site.
--    Nothing can be booked on a day that has no open session.
--
-- 2. fly_orders — one row each time somebody pays (or starts to): what they
--    bought, how many, how much, and their name and email address. Card
--    details are NEVER here: payment happens on Stripe's own page and the
--    site is only told that it succeeded.
--
-- 3. fly_vouchers — one row for each flight bought. A voucher is a flight
--    somebody is owed. It is "unused" until a date is chosen, then "booked"
--    into a seat in a session, then "flown". A gift is a voucher handed to
--    somebody else; a booking is a voucher with a date. The voucher's code is
--    the key to it: whoever holds the code can choose or change the date, so
--    codes are long and random.
--
-- NO TWO PEOPLE CAN BE GIVEN THE SAME SEAT. Each booked voucher takes a
-- numbered seat in its session, and the database itself refuses a second
-- voucher in the same seat (the unique index below). Two people pressing
-- "book" at the same instant cannot both get the last place.
--
-- Nobody can read or write these tables from a browser: row-level security is
-- on and there are deliberately NO policies. Only the site's own server,
-- which holds the secret key, can touch them. They hold customers' names,
-- email addresses and telephone numbers.
--
create table if not exists public.fly_slots (
  id          bigint generated always as identity primary key,
  day         date        not null,
  session     text        not null check (session in ('morning', 'afternoon')),
  capacity    integer     not null check (capacity between 0 and 40),
  status      text        not null default 'open' check (status in ('open', 'closed', 'weather')),
  note        text                 check (note is null or char_length(note) <= 300),
  created_at  timestamptz not null default now(),
  created_by  uuid        references auth.users (id) on delete set null,
  unique (day, session)
);

create table if not exists public.fly_orders (
  id              uuid        primary key default gen_random_uuid(),
  ref             text        not null unique check (char_length(ref) between 6 and 16),
  kind            text        not null check (kind in ('dated', 'gift', 'course')),
  product         text        not null check (char_length(product) between 1 and 40),
  quantity        integer     not null check (quantity between 1 and 8),
  amount_pence    integer     not null check (amount_pence >= 0),
  buyer_name      text        not null check (char_length(buyer_name) between 2 and 120),
  buyer_email     text        not null check (char_length(buyer_email) between 5 and 254),
  buyer_phone     text                 check (buyer_phone is null or char_length(buyer_phone) <= 40),
  gift_message    text                 check (gift_message is null or char_length(gift_message) <= 400),
  -- for a course: which course on which dates, e.g. "five-day:2027-07-05"
  course          text                 check (course is null or char_length(course) between 3 and 60),
  status          text        not null default 'pending' check (status in ('pending', 'paid', 'expired', 'refunded')),
  -- true when it was "paid" on the test page, before the club's Stripe account existed
  demo            boolean     not null default false,
  stripe_session  text,
  emailed         boolean     not null default false,
  created_at      timestamptz not null default now(),
  paid_at         timestamptz
);

create index if not exists fly_orders_email  on public.fly_orders (lower(buyer_email), created_at desc);
create index if not exists fly_orders_stripe on public.fly_orders (stripe_session);

create table if not exists public.fly_vouchers (
  code         text        primary key check (char_length(code) between 12 and 40),
  order_id     uuid        references public.fly_orders (id) on delete set null,
  product      text        not null check (char_length(product) between 1 and 40),
  for_name     text                 check (for_name is null or char_length(for_name) <= 120),
  email        text                 check (email is null or char_length(email) <= 254),
  phone        text                 check (phone is null or char_length(phone) <= 40),
  -- held = a seat kept while somebody pays · unused = bought, no date yet ·
  -- booked = has a date · flown · void = cancelled or a hold that ran out
  status       text        not null default 'unused' check (status in ('held', 'unused', 'booked', 'flown', 'void')),
  slot_id      bigint      references public.fly_slots (id) on delete set null,
  seat         integer              check (seat is null or seat between 1 and 40),
  held_until   timestamptz,
  valid_until  date        not null,
  -- how many times the date has been changed, and whether the club cancelled it
  changes      integer     not null default 0,
  rebook       boolean     not null default false,
  demo         boolean     not null default false,
  note         text                 check (note is null or char_length(note) <= 300),
  issued_by    uuid        references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  booked_at    timestamptz
);

-- One person to a seat. This is what makes double-booking impossible.
create unique index if not exists fly_vouchers_seat
  on public.fly_vouchers (slot_id, seat)
  where slot_id is not null and status in ('held', 'booked', 'flown');

create index if not exists fly_vouchers_order on public.fly_vouchers (order_id);
create index if not exists fly_vouchers_slot  on public.fly_vouchers (slot_id);

alter table public.fly_slots    enable row level security;
alter table public.fly_orders   enable row level security;
alter table public.fly_vouchers enable row level security;

revoke all on table public.fly_slots    from anon, authenticated;
revoke all on table public.fly_orders   from anon, authenticated;
revoke all on table public.fly_vouchers from anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────
-- PLACES ON COURSES — the five-day residential course and Solo in Summer.
--
-- One row is one person's place on one course (or their place on its
-- waiting list). A course has a fixed number of places (six; the figure is
-- in the site's own src/content/courses.ts). Each place taken has a numbered
-- seat, and, exactly as with flights, THE DATABASE REFUSES A SECOND PERSON IN
-- THE SAME SEAT (the unique index below), so a course cannot be oversold by
-- two people pressing "pay" at once.
--
--   held       kept for half an hour while somebody pays the deposit
--   booked     deposit paid (or entered by the office): the place is theirs
--   waiting    on the waiting list: no seat, nothing paid
--   offered    a place came free and is kept for somebody from the waiting
--              list until held_until, for them to pay the deposit
--   cancelled  given up, or a hold or offer that ran out
--
-- "token" is the key to one row: the link in a person's email opens their
-- own place and nobody else's. Like the tables above, nothing here can be
-- reached from a browser.

-- (For a database made from an earlier copy of this file: let fly_orders
-- hold a course order too. Harmless on a new one.)
alter table public.fly_orders add column if not exists course text check (course is null or char_length(course) between 3 and 60);
alter table public.fly_orders drop constraint if exists fly_orders_kind_check;
alter table public.fly_orders add constraint fly_orders_kind_check check (kind in ('dated', 'gift', 'course'));

create table if not exists public.course_places (
  id            uuid        primary key default gen_random_uuid(),
  token         text        not null unique check (char_length(token) between 16 and 60),
  course        text        not null check (char_length(course) between 3 and 60),
  order_id      uuid        references public.fly_orders (id) on delete set null,
  for_name      text        not null check (char_length(for_name) between 2 and 120),
  under18       boolean     not null default false,
  buyer_name    text                 check (buyer_name is null or char_length(buyer_name) <= 120),
  email         text                 check (email is null or char_length(email) <= 254),
  phone         text                 check (phone is null or char_length(phone) <= 40),
  status        text        not null check (status in ('held', 'booked', 'waiting', 'offered', 'cancelled')),
  seat          integer              check (seat is null or seat between 1 and 40),
  held_until    timestamptz,
  demo          boolean     not null default false,
  note          text                 check (note is null or char_length(note) <= 300),
  created_at    timestamptz not null default now(),
  booked_at     timestamptz,
  cancelled_at  timestamptz,
  changed_by    uuid        references auth.users (id) on delete set null
);

-- One person to a place. This is what makes overselling a course impossible.
create unique index if not exists course_places_seat
  on public.course_places (course, seat)
  where seat is not null and status in ('held', 'booked', 'offered');

create index if not exists course_places_course on public.course_places (course, status, created_at);
create index if not exists course_places_order  on public.course_places (order_id);
create index if not exists course_places_email  on public.course_places (lower(email));

alter table public.course_places enable row level security;
revoke all on table public.course_places from anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────
-- WHAT PEOPLE SEND IN — membership applications, and requests for a place on
-- a course. Each row is one form, kept as the questions and answers in the
-- order the form asked them. They hold personal details (an address, a date
-- of birth, an emergency contact), so, like the tables above, nobody can read
-- or write them from a browser: only the site's own server, which shows them
-- to signed-in staff on the office page. Staff delete a row once it has been
-- dealt with.

create table if not exists public.site_enquiries (
  id          uuid        primary key default gen_random_uuid(),
  kind        text        not null check (kind in ('membership', 'course')),
  subject     text        not null check (char_length(subject) between 1 and 200),
  name        text        not null check (char_length(name) between 2 and 120),
  email       text        not null check (char_length(email) between 5 and 254),
  phone       text                 check (phone is null or char_length(phone) <= 40),
  details     jsonb       not null default '{}'::jsonb check (pg_column_size(details) < 40000),
  status      text        not null default 'new' check (status in ('new', 'done')),
  created_at  timestamptz not null default now(),
  handled_at  timestamptz,
  handled_by  uuid        references auth.users (id) on delete set null
);

create index if not exists site_enquiries_recent on public.site_enquiries (created_at desc);
create index if not exists site_enquiries_email on public.site_enquiries (email, created_at);

alter table public.site_enquiries enable row level security;
revoke all on public.site_enquiries from anon, authenticated;


-- ─────────────────────────────────────────────────────────────────────────
-- THE FIRST STAFF SIGN-IN (do this once, after the above has run)
--
-- Staff are the people who may open /office on the public website: see the
-- bookings, cancel a session, look after the course lists. A member of staff
-- is a sign-in in this Supabase project that carries the mark "office".
--
-- 1. IF THE PERSON ALREADY SIGNS IN TO THE MEMBERS' PORTAL, skip this step:
--    they use that same email address and password at /office.
--    If they do not: Supabase → Authentication → Users → Add user → Create
--    new user. Type their email address and a password of their choosing
--    (12 characters or more), and tick "Auto Confirm User". (A sign-in made
--    this way cannot open the members' portal: that needs the portal's own
--    mark, which only its controllers give.)
-- 2. Come back to the SQL Editor, put that email address in place of the
--    one below, take the two dashes off the front of both lines, and Run.
--
-- update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"office": true}'::jsonb
--  where email = 'put-the-email-address-here@example.org';
--
-- That person can now sign in at /office and give the mark to other staff,
-- or take it away, there. Nobody can give themselves this mark from a
-- browser, and the mark opens nothing in the members' portal.
