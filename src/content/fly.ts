/**
 * WHAT THE PUBLIC SALES PAGES SAY — the words and the prices for the home
 * page and the booking pages.
 *
 * EVERYTHING HERE IS PUBLIC. It is shown to visitors who are not members, so
 * nothing private belongs in this file: no members' names, no notices, no
 * minutes.
 *
 * THE FACTS ARE THE CLUB'S OWN, taken from its public website in November
 * 2026 (glidingclub.org.uk): the price, what the flight includes, who can
 * fly, the season, the landmarks. Where that site disagreed with itself the
 * stricter wording was used and the point is listed for the committee in the
 * project notes. DO NOT INVENT A FACT HERE — no flight times, limits, drive
 * times or promises the club has not made. If something is not known, leave
 * it out.
 *
 * THE PRICE IS SET HERE AND ONLY HERE. The server works out what to charge
 * from `PRODUCTS`; it never takes an amount from a visitor's browser.
 *
 * REVIEWS: `reviews` is empty, and the section does not show while it is. Put
 * in only real reviews, word for word, with where each was posted. Inventing
 * one is against the law (the Digital Markets, Competition and Consumers Act
 * 2024) as well as wrong.
 */

import { fileUrl } from './public-site';

export type Product = {
  id: string;
  name: string;
  pricePence: number;
  /** one line under the name */
  line: string;
  /** the most one person can buy at once */
  max: number;
};

export const PRODUCTS: Product[] = [
  {
    id: 'flight',
    name: 'Glider Flight Experience',
    pricePence: 11900,
    line: 'One winch launch with an instructor, and around ten minutes in the air.',
    max: 4,
  },
];

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const pounds = (pence: number) => (pence % 100 === 0 ? `£${pence / 100}` : `£${(pence / 100).toFixed(2)}`);

/** How long a voucher lasts, in months (the club's terms: one year from purchase). */
export const VOUCHER_MONTHS = 12;
/** A date can be changed online until this many days before the flight. */
export const CHANGE_UNTIL_DAYS = 2;
/** A seat is kept this long while somebody pays. Stripe's own pages allow no less than 30 minutes. */
export const HOLD_MINUTES = 30;

/**
 * THE TWO SESSIONS A DAY, and when each starts (the club's times, given in
 * November 2026). The time is shown wherever a session is named: on the
 * calendar, the confirmation, the booking page and the emails.
 */
export const SESSIONS = {
  morning: { label: 'Morning', from: '8:30am' },
  afternoon: { label: 'Afternoon', from: '1:30pm' },
} as const;
export type SessionId = keyof typeof SESSIONS;

/**
 * THE SEASON. Flight experiences run from 1 March to 31 October, every day,
 * a morning and an afternoon session, with this many places in each. The site
 * opens these sessions by itself (src/lib/fly.ts, ensureSeason): nobody has
 * to open them one by one. Staff can still close a session, change how many
 * it takes or cancel it for the weather on the office page, and a session
 * they have changed is never changed back.
 *
 * To change the season, change it here. `weekdays` are the days of the week
 * that are open: 0 is Sunday, 1 Monday … 6 Saturday. Changing `places` alters
 * only sessions that have not been made yet; ones already in the calendar are
 * changed on the office page.
 */
export const SEASON = {
  firstMonth: 3,
  lastMonth: 10,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  sessions: ['morning', 'afternoon'] as SessionId[],
  places: 3,
};

export const club = {
  name: 'Derbyshire & Lancashire Gliding Club',
  short: 'DLGC',
  place: 'Camphill, Great Hucklow, Derbyshire SK17 8RQ',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Derbyshire+and+Lancashire+Gliding+Club+SK17+8RQ',
  office: { tel: '01298 871270', hours: 'Tuesday, Wednesday, Friday and Saturday, 9am to 2pm' },
  email: 'dlgc@glidingclub.org.uk',
  termsUrl: fileUrl('2024/10/Introductory-Flight-Terms-Conditions.pdf'),
  facebook: 'https://www.facebook.com/camphillglidingclub',
  instagram: 'https://www.instagram.com/dlgc_glidingclub1/',
  /**
   * THE MEMBERS' PORTAL — a separate website, for club members only, with its
   * own sign-in. This site only links to its sign-in page ("Members" at the
   * top of every page); it shares nothing else with it.
   */
  membersUrl: 'https://members.camphillgliding.co.uk/login',
};

/** The three numbers under the headline. Each is the club's own claim. */
export const figures = [
  { value: '1,000 ft', note: 'or more above the airfield' },
  { value: '60 mph', note: 'up the winch launch' },
  { value: 'Since 1935', note: 'the only gliding club in the Peak District' },
];

export const included = [
  'A briefing before you fly, from the instructor who flies with you',
  'A winch launch in a two-seat glider, to a thousand feet or more',
  'Around ten minutes in the air over the Peak District, weather allowing',
  'A parachute, fitted for you, as every glider pilot wears',
  'A flight certificate to take home',
];

/** What happens on the day, in order. The club's own account of it. */
export const theDay = [
  {
    title: 'Arrive and meet your instructor',
    text: 'You are shown round the launch point and briefed on the flight. There is plenty going on to watch, so bring the family.',
  },
  {
    title: 'Settle into the glider',
    text: 'You are fitted with a parachute and helped into the two-seat glider. Your instructor explains the instruments in front of you.',
  },
  {
    title: 'The winch launch',
    text: 'A cable pulls you into the air at around 60 mph. In seconds you are a thousand feet or more above the airfield.',
  },
  {
    title: 'Soaring above the Peak District',
    text: 'The cable drops away and it goes quiet. Mam Tor and the Great Ridge, Win Hill, the Ladybower reservoirs and the Hope Valley are laid out below you.',
  },
  {
    title: 'Back on the ground',
    text: 'You land where you started, and you are presented with your flight certificate.',
  },
];

export const landmarks = ['Mam Tor', 'The Great Ridge', 'Win Hill', 'Lose Hill', 'Ladybower', 'The Hope Valley', 'Eyam', 'Chatsworth'];

/** Who can fly. The club's own limits; the tick boxes before payment use these. */
export const eligibility = [
  { id: 'height', label: 'Between 1.52 m and 1.88 m tall', hint: '5 ft to 6 ft 2 in' },
  { id: 'weight', label: 'Between 45 kg and 95 kg dressed for flying', hint: 'about 7 stone to 15 stone' },
  { id: 'agility', label: 'Able to get in and out of a bath unaided', hint: 'climbing into the glider takes about the same' },
  { id: 'health', label: 'Fit and well, and able to hear and follow instructions', hint: '' },
];

export const faq = [
  {
    q: 'What if the weather is bad on the day?',
    a: 'Gliding depends on the weather, and the club will not fly you unless it is safe. If we have to cancel, you choose another date online, free. Your voucher is valid for a year, and if we cancel on you three times you can ask for your money back.',
  },
  {
    q: 'I am nervous. Is that normal?',
    a: 'Completely. Most first-time visitors are, a little. You fly with an instructor who briefs you before you go and explains what is happening as it happens. Tell them how you feel; they have heard it before.',
  },
  {
    q: 'How long will I be in the air?',
    a: 'We aim to keep you flying for around ten minutes. It depends on the weather on the day.',
  },
  {
    q: 'Can my family and friends come?',
    a: 'Yes. There is plenty of action to watch from the ground, so bring the whole family and make a day of it.',
  },
  {
    q: 'Can I take photographs?',
    a: 'You can take a camera with your instructor’s permission, ideally strapped to your wrist.',
  },
  {
    q: 'When can I fly?',
    a: `Flight experiences run from March until October, every day, weather allowing. There are two sessions a day: the morning session starts at ${SESSIONS.morning.from} and the afternoon session at ${SESSIONS.afternoon.from}. The calendar shows every session with places left.`,
  },
  {
    q: 'It is a present. Does the person have to choose a date now?',
    a: 'No. Buy it as a gift and you get a voucher to print or forward straight away. They pick their own date online, any time in the next twelve months.',
  },
  {
    q: 'Can I change my date?',
    a: `Yes, online, from the link in your confirmation, up to ${CHANGE_UNTIL_DAYS} days before you fly. After that, ring the office.`,
  },
];

export type Review = { text: string; name: string; where: string; when?: string };
/** Real reviews only, word for word. Empty: the section is not shown. */
export const reviews: Review[] = [];
/** Links to where the club is reviewed, if it wants them shown. Empty strings are left out. */
export const reviewLinks = { google: '', tripadvisor: '', facebook: '' };
