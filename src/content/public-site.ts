/**
 * THE CLUB'S PUBLIC PAGES — everything the public website says about the club,
 * for the pages that are not the booking itself.
 *
 * WHERE IT CAME FROM. Every page of the club's public website
 * (glidingclub.org.uk) was read in November 2026 and its information brought
 * across here, page for page: the flight experience, membership, junior
 * gliding, residential courses, the fleet, facilities, history, the questions
 * people ask, the visiting pilots' pages, the Vintage Rally, the gallery and
 * the contact details. The words are the club's own. Obvious spelling slips
 * were corrected; nothing else was changed, and nothing was added.
 *
 * EVERYTHING HERE IS PUBLIC. Nothing private belongs in this file. People named here (the junior members quoted, the clubhouse
 * hosts, photographers) are named because the club's public website names
 * them; take a name out here if that person would rather it went.
 *
 * THE PAGE ABOUT BRADWELL EDGE IS SAFETY WORDING for hang glider and
 * paraglider pilots. It is carried word for word. Do not reword it; if the
 * club changes it, paste the club's new wording in whole.
 *
 * DO NOT INVENT A FACT. Prices, dates, limits and telephone numbers here are
 * the club's. When one changes, change it here and nowhere else.
 *
 * WRITING A PAGE. A page is a list of blocks: paragraphs ('p'), headings
 * ('h'), lists, photographs, documents to download, and so on. Inside a
 * paragraph, [words](address) makes a link.
 *
 * PHOTOGRAPHS AND DOCUMENTS still live on the club's present website, and are
 * fetched from there. Before that website is switched off they must be copied
 * into this one: run `node scripts/copy-public-files.mjs` once (README, "The
 * public website"). It copies every file named in this file into public/site
 * and changes COPIED below to true.
 */

/** false: files are read from the club's present website. true: from public/site. */
export const COPIED = false;
const OLD_SITE_FILES = 'https://www.glidingclub.org.uk/wp-content/uploads/';

/** The address of a photograph or document, given its name on the club's present website. */
export const fileUrl = (file: string) => (COPIED ? `/site/${file}` : OLD_SITE_FILES + file);

export type Photo = { file: string; alt: string; credit?: string };
export type Doc = { label: string; file: string; note?: string };

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string; id?: string }
  | { t: 'courseWeeks' }
  | { t: 'enquire'; course: CourseId }
  | { t: 'list'; items: string[] }
  | { t: 'facts'; items: [string, string][] }
  | { t: 'photo'; photo: Photo }
  | { t: 'photos'; photos: Photo[] }
  | { t: 'docs'; items: Doc[] }
  | { t: 'pages'; items: { href: string; title: string; text: string }[] }
  | { t: 'warning'; text: string[] }
  | { t: 'note'; title: string; text: string[] }
  | { t: 'quotes'; items: { text: string; who: string }[] }
  | { t: 'faq'; items: { q: string; a: string[] }[] }
  | { t: 'film'; photo: Photo; href: string; text: string }
  | { t: 'gallery' }
  | { t: 'contact' };

/** The courses the club runs. The id is part of the page's address: /courses/<id>. */
export type CourseId = 'solo-in-summer' | 'five-day';

/** Which invitation closes the page: book a flight, join, a course, or plan a visit. */
export type Next = 'flight' | 'join' | 'course' | 'visit';

export type InfoPage = {
  slug: string;
  /** shown in menus */
  menu: string;
  title: string;
  eyebrow: string;
  lead: string;
  /** one sentence for search engines */
  description: string;
  hero?: Photo;
  blocks: Block[];
  next: Next;
};

export const contact = {
  address: ['Derbyshire & Lancashire Gliding Club', 'Camphill Farm', 'Great Hucklow', 'Derbyshire SK17 8RQ'],
  phones: [
    { name: 'Office', tel: '01298 871270' },
    { name: 'Clubhouse', tel: '01298 871207' },
    { name: 'Launch point', tel: '01298 405019' },
  ],
  officeHours: ['Tuesday: 9am to 2pm', 'Wednesday: 9am to 2pm', 'Friday: 9am to 2pm', 'Saturday: 9am to 2pm'],
  email: 'dlgc@glidingclub.org.uk',
  rallyEmail: 'vintage-rally@glidingclub.org.uk',
  byAir: {
    position: '53-18-18N 001-43-53W',
    radio: 'Camphill Base Radio Channel: 124.965',
    ppr: 'Prior Permission Required. Field surfaces and slopes unsuitable for powered aircraft without prior field briefing.',
  },
};

/* ── Photographs used on more than one page ─────────────────────────────── */

const P = {
  aboveTheClouds: { file: '2024/04/Wave-2-CPH-scaled-1.jpg', alt: 'The view from a glider high above the Peak District: hills, a reservoir and a layer of cloud far below.' },
  capstanOldDays: { file: '2024/04/S-Capstan4m-copy.webp', alt: 'A black and white photograph of club members standing beside a two-seat glider on the airfield.' },
  workshop: { file: '2024/04/IMG_3075.webp', alt: 'Inside the club workshop: gliders and wings on stands being worked on.' },
  simulator: { file: '2024/05/20240502_114836.jpeg', alt: 'A pilot in the club’s flight simulator: a glider cockpit facing three large screens showing the Peak District.' },
  besideTheGlider: { file: '2024/04/Steve-Pearce-20190826-133418.webp', alt: 'Two club members beside a glider with its canopy open, the moors behind them.' },
  longGrass: { file: '2024/04/N61_2492-2.webp', alt: 'A white glider skimming low over long grass as it comes in to land at Camphill.' },
  twoInThePuchacz: { file: '2024/06/20240224_112534-Copy-2.jpeg', alt: 'An instructor and a course member strapped into a red and white two-seat glider, canopy open, on the grass under a blue sky.' },
  alongTheWing: { file: '2024/06/20240224_115735-1.jpeg', alt: 'Looking along a glider’s wing to another glider parked on the airfield under a blue sky with small clouds.' },
  headOn: { file: '2024/06/GDLGC20.jpeg', alt: 'A club glider seen head-on in flight, the valley and a hangar below.', credit: '© 2024 Andy Jones' },
  overTheValley: { file: '2024/06/GDLGC7.jpeg', alt: 'A club two-seat glider flying low across the valley, hills behind.', credit: '© 2024 Andy Jones' },
  puchaczParked: { file: '2024/06/GDLGC3.jpeg', alt: 'A red and white Puchacz two-seat glider parked on the grass beside trees.', credit: '© 2024 Andy Jones' },
  bigSky: { file: '2024/06/Steve-Pearce-20190826-130613-2-2.jpeg', alt: 'A glider on its approach to Camphill, small in a wide blue sky.' },
  camphillStone: { file: '2024/05/Liz-M-20190810_134253.webp', alt: 'The carved stone that reads “Camphill” at the club entrance, surrounded by summer flowers.' },
  bunkroom: { file: '2026/01/Bunkroom.jpeg', alt: 'A single room in the clubhouse bunkrooms: a made bed, a chest of drawers and gliding pictures on the wall.' },
  bar: { file: '2024/06/P1319864-1.jpeg', alt: 'The clubhouse bar: a wooden counter with stools, beams overhead and gliding memorabilia on the walls.' },
  film1930s: { file: '2024/04/Screenshot-2024-04-20-at-00.51.16-copy.webp', alt: 'A still from a 1930s film: four people in coats watch a glider fly low past them at Camphill.' },
  kslMono: { file: '2024/04/GCKSL3bwm-copy.webp', alt: 'A black and white photograph of a two-seat glider in flight, close enough to read its registration.' },
  yellowOnTheWire: { file: '2024/04/N61_2500-copy.webp', alt: 'A yellow and turquoise glider climbing on the winch cable, seen from below against the clouds.' },
  steepClimb: { file: '2024/05/Steve-Pearce-20190826-125348-Edit-1.jpeg', alt: 'A glider climbing steeply on the winch launch into a deep blue sky.' },
  t21: { file: '2024/04/N61_Slingsby-T21-Glider.jpeg', alt: 'The club’s yellow Slingsby T.21, an open-cockpit vintage glider, in flight.' },
  puchaczOnTheHill: { file: '2024/04/Liz-M-Puchacz-Glider.jpeg', alt: 'A Puchacz two-seat glider on the hill-top airfield, clouds building behind it.' },
  fieldFromAbove: { file: '2024/04/N61_8234-copy-2.webp', alt: 'The airfield at Camphill from the air: gliders lined up on the grass at the edge of the hill, fields and moor beyond.' },
  waveEvening: { file: '2024/04/Wave-2020-10-25-4-copy-scaled.webp', alt: 'A single-seat glider with its canopy open on the grass at Camphill, bands of wave cloud across the evening sky.' },
  windsockEvening: { file: '2024/04/IMG_3847-copy.webp', alt: 'The orange windsock at Camphill streaming in the wind in evening light.' },
  launchPointBus: { file: '2024/04/N61_8245-copy.webp', alt: 'A yellow and blue glider on the ground beside the launch point bus and the windsock.' },
  gridOfGliders: { file: '2024/04/N61_8062-copy.webp', alt: 'Gliders waiting on the grass at Camphill under a sky of summer cumulus.' },
  alongTheSlope: { file: '2024/04/N61_2565.webp', alt: 'A blue and white glider flying low along the grassy slope of the ridge.' },
  peakFromTheAir: { file: '2024/04/Dave-Salmon-Camphill-CIMG0744-copy.webp', alt: 'The Peak District from a glider: green fields, a winding road and steep-sided hills, with the wing tip in the corner of the picture.' },
  airMap: { file: '2024/05/Camphill-Map-2400.webp', alt: 'An extract from an aeronautical chart showing the airspace around Camphill.' },
  vintageApproach: { file: '2024/05/David-Upcott-N61_2676-copy.webp', alt: 'A vintage glider coming in low over the trees to land at Camphill.' },
  lineOnTheField: { file: '2024/04/N61_2527-copy.webp', alt: 'Gliders lined up across the airfield at Camphill, seen through long grass.' },
  vintageOnTheWire: { file: '2024/05/Screenshot-2024-05-01-at-09.48.50.png', alt: 'A vintage glider with roundels under its wings climbing on the winch cable.' },
  ask13: { file: '2024/04/Schleicher-ASK-13-Glider-1024x766.jpeg', alt: 'A red and white Schleicher ASK 13 two-seat glider in flight.' },
  viewUnderTheWing: { file: '2024/04/IMG_3318-copy-1024x1024.webp', alt: 'Looking down from a glider at a sunlit valley and rolling hills, the wing overhead.' },
  filmCrowd: { file: '2024/04/Screenshot-2024-04-20-at-00.32.51-copy-1024x683.webp', alt: 'A still from a 1930s film: a crowd gathered round gliders on the field at Camphill while another flies overhead.' },
} satisfies Record<string, Photo>;

/** The view from the air, for the band on the sales page. */
export const viewFromAbove: Photo = P.aboveTheClouds;

/* ── The home page's welcome ────────────────────────────────────────────── */

export const welcome = {
  title: 'Welcome to Camphill',
  text: [
    'People have been learning to fly gliders at Camphill since the club opened in 1935.',
    'The Derbyshire & Lancashire Gliding Club was launched at Camphill Farm, on the edge of an escarpment above the village of Bradwell, in the heart of the Peak District National Park.',
    'The site has been the home of the gliding club for nearly 90 years and has established itself as one of the UK’s premier gliding clubs.',
  ],
  offersTitle: 'Join one of the UK’s premier gliding clubs and become part of a vibrant family of pilots',
  offers: [
    { href: '/the-flight', title: 'Gliding experiences', text: 'Glider Flight Experiences include pre-flight briefings, one launch with an instructor and flying for around 10 minutes.' },
    { href: '/membership', title: 'Join the club', text: 'Become a member to access all the facilities of our club: learn to glide, fly your own glider, and join in the social side of club life.' },
    { href: '/courses', title: 'Gliding courses', text: 'Our week-long residential courses include flights and simulator time, with the aim of progressing towards pilots going solo.' },
  ],
  featuresTitle: 'A great location, year-round flying and a supportive, friendly environment',
  features: [
    { title: 'Based in the Peak Park', text: 'Take in stunning scenery and fly over some of our famous landmarks, including Ladybower and Chatsworth.' },
    { title: 'Operational all year', text: 'We operate our airfield 6 to 7 days a week, all year round, so you can make the most of your membership.' },
    { title: 'Flight simulator', text: 'Whatever the weather or time of day, you can continue your training and hone your skills, virtually.' },
    { title: 'Unique location', text: 'As one of the few gliding clubs in the country based on a hill-top ridge, we can offer a wide variety of situations.' },
    { title: 'Flying high', text: 'Ride the thermals, ridges and waves, to take you further for longer and experience the freedom our location offers.' },
    { title: 'Much more than a club', text: 'Whatever your flying experience or aspirations, when you join DLGC you become one of the family.' },
  ],
  historyTitle: 'Amazing flights have started from Camphill',
  historyText:
    'Glider pilots have been flying from Camphill since 1936. In that time, some remarkable flights have taken place, showing just what can be achieved in a glider.',
};

/* ── Residential courses: the weeks, for the calendar ───────────────────── */

/**
 * THE RESIDENTIAL COURSE WEEKS. The club's own dates ("weeks commencing").
 * Each is `days` long from its first day: five days, Monday to Friday. They
 * are marked on the booking calendar and listed on the Learn to glide page.
 * TO CHANGE THEM, change this list, and the dates in the words of the
 * `learn-to-glide` page further down, which say the same thing.
 */
export const COURSE_WEEKS: { start: string; days: number }[] = [
  { start: '2027-07-05', days: 5 },
  { start: '2027-07-19', days: 5 },
  { start: '2027-08-09', days: 5 },
];

/** What the calendar says about a course. The club's own facts, from the course page. */
/** The most people on one course, either kind (the club's figure, November 2026). */
export const COURSE_PLACES = 6;

export const courseFacts = {
  price: '£995',
  includes: 'Includes your flying fees, five nights’ accommodation from Sunday and all main meals.',
  deposit: 'a £200 deposit per person, per course, reserves your place',
  tel: '01298 871207',
  email: 'dlgc@glidingclub.org.uk',
  href: '/courses/five-day',
};

const iso = (d: Date) => d.toISOString().slice(0, 10);
/** Each course week with its last day and a name: "Mon 5 to Fri 9 July 2027". */
export function courseWeeks(): { start: string; end: string; label: string }[] {
  return COURSE_WEEKS.map((w) => {
    const first = new Date(`${w.start}T12:00:00Z`);
    const last = new Date(first.getTime() + (w.days - 1) * 86_400_000);
    const day = (d: Date, withMonth: boolean) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', ...(withMonth ? { month: 'long' } : {}), timeZone: 'UTC' });
    const sameMonth = first.getUTCMonth() === last.getUTCMonth();
    return { start: w.start, end: iso(last), label: `${day(first, !sameMonth)} to ${day(last, true)} ${last.getUTCFullYear()}` };
  });
}

/* ── The questions people ask about gliding ─────────────────────────────── */

export const glidingFaq: { q: string; a: string[] }[] = [
  {
    q: 'Is gliding expensive?',
    a: [
      'Gliding need not be expensive.',
      'Membership and participation is typically much cheaper than associated with a golf club for instance.',
      'At Camphill, there is no joining fee, and the annual membership fee is around half that of a golf club.',
      'To fly a club glider, you pay for the launch and your flight time, which for an hour’s flight may add up to around the same as a green fee in the golfing world.',
      'To see more about our membership fees, or other flight fees, please [open the membership page](/membership).',
    ],
  },
  {
    q: 'How long does it take to learn to fly?',
    a: [
      'Everyone learns at their own pace, and there is no pressure to reach milestones within specific time periods. Therefore, you have a great deal of control over how long it will take you to learn to fly.',
      'If there is a rule of thumb, it is that the speed of learning is related to age.',
      'A highly capable and motivated youngster may be able to fly a glider ‘solo’ after an intensive week or two, whereas a motivated retiree flying one day per week may spend six months or so learning to fly.',
      'There are many factors affecting each of these timescales, so please do not consider them as targets or tailored to you.',
      'For the vast majority of new members, the pre-solo training flights are all part of the activity, with the solo status just being a point on a longer journey. After all, you’ll never stop learning to fly!',
    ],
  },
  {
    q: 'Is there a joining fee?',
    a: [
      'There is no joining fee at Camphill, by which we mean an up-front one-off fee, typically charged as well as an annual membership fee.',
      'For more information about fees, please [visit our membership page](/membership).',
    ],
  },
  {
    q: 'Is flying a glider difficult?',
    a: [
      'If you can drive a car, you should be able to learn to fly a glider.',
      'Gliding requires coordinated use of both hands and feet (unless adapted for disabled pilots), but like driving, the coordination soon becomes second nature and you’ll spend your time reading the sky and enjoying the views.',
    ],
  },
  {
    q: 'Will I fly alone during my glider pilot training?',
    a: [
      'All training flights are done in a two-seater, dual control glider, with an instructor.',
      'There is no pressure to fly solo, and you will only do so when you and your instructor agree that you are ready.',
    ],
  },
  {
    q: 'What is ‘flying solo’?',
    a: [
      '“Flying solo” is when you fly the glider without an instructor. It is the first step towards becoming a licensed pilot.',
      'You will only fly solo when you feel ready and your instructor agrees that you are fully prepared for it.',
    ],
  },
  {
    q: 'What can I do after going solo in a glider?',
    a: [
      'Going solo is just the first step on a much longer journey of development and discovery if you so choose.',
      'For some people, flying locally in good conditions without gaining additional qualifications is satisfying enough.',
      'Others go on to gain skills and endorsements allowing them to fly aerobatics, or cross-country. Other achievements include entering competitions, setting height, distance and speed records, flying with passengers, or to instruct.',
      'As a hobby, gliding offers a lifetime of learning and achievement.',
    ],
  },
  {
    q: 'How much does glider training cost?',
    a: [
      'A typical training flight, launched by winch, may cost around £10 to £20, depending on duration.',
      'Short flights offer excellent training, as each flight must include a launch and landing, which will be relevant to all your flights in future.',
      'Longer flights help to develop soaring techniques and skills.',
      'When training, you may typically take around three short flights, or one long flight, in a day.',
    ],
  },
  {
    q: 'How old do I have to be to fly a glider?',
    a: [
      'There are few age limits relating to gliding. The only specified age is that solo pilots must be aged 14 or more.',
      'Any constraints are based on height and weight (due to the glider manufacturers’ specifications) and health considerations.',
      'Young people often learn to fly gliders from the age of 12, with many going solo on their 14th birthday. At the other end of the spectrum, it is not unusual for glider pilots to be flying into their 80s and beyond.',
    ],
  },
  {
    q: 'Am I too old to fly?',
    a: [
      'At the upper end of the age range, the same considerations apply (height, weight, health and agility).',
      'Many glider pilots continue flying solo into their 80s, and possibly later as one of a pair of pilots in a dual control glider.',
    ],
  },
  {
    q: 'Do I have duties as a DLGC member?',
    a: [
      'Camphill is a members’ gliding club, and like most clubs it relies on its members to perform the necessary roles to operate the airfield on any given day.',
      'This minimises the amount of paid help that is required, thereby keeping fees as low as possible for its members.',
      'We operate a duty rota for the main tasks, with each member required to perform a half-day duty one weekend every four weeks or so.',
      'Members on duty will normally stay for most of the day, flying as well as performing their duty.',
    ],
  },
  {
    q: 'What are the member duties at DLGC?',
    a: [
      'Every glider pilot is supported by a team of people, who help to get each other into the air. There are quite a few jobs involved; those that are rota’d include:',
      'Clerking: to keep records of the flights. Winching: driving the winch, to launch the gliders. Launch Marshal: to run the launch point. Instructor: to teach us to fly!',
      'Don’t worry, everyone is taught how to perform these duties before being expected to ‘go solo’ on them! It’s all part of the group activity that we enjoy here at DLGC.',
    ],
  },
  {
    q: 'Does learning to fly a glider help with learning to fly powered aircraft?',
    a: [
      'Gliding is a fantastic entry into powered flying.',
      'Whilst learning to glide, you will acquire a great deal of knowledge and many skills relevant to power.',
      'These range from learning the theory of flight, flying an aircraft through to understanding weather as it affects pilots and gaining a radio operator’s licence.',
      'This can all be done at hobby prices, in your spare time.',
      'For youngsters especially, with discounts and bursaries available, gliding is a very cheap entry into a flying career.',
    ],
  },
  {
    q: 'When can I fly at Camphill?',
    a: [
      'Our airfield operates seven days a week, dependent on the weather being suitable for flying.',
      'There’s always an instructor on duty, so training is available every day.',
    ],
  },
  {
    q: 'What commitments come with being a club member?',
    a: [
      'Being a member of the club is akin to being part of a mutual support group.',
      'Many people and activities are required to make it all happen. So, whilst duties occur every few weeks, there are opportunities to get involved as much as you like.',
      'Many members find the club is a fully engaging hobby.',
      'Activities are wide and varied, including: grass cutting, tractor driving, maintenance of gliders, buildings, vehicles, machinery and our grounds, amongst other tasks.',
      'Our members even maintain this website, do the accounting and our legal work!',
      'Whilst previous experience is helpful, we welcome anyone wanting to broaden their horizons and develop new skills.',
    ],
  },
  {
    q: 'Are there any club expeditions?',
    a: [
      'Part of the joy of gliding is the culture of visiting other sites, aka ‘going on an expedition’.',
      'It gives us the chance to fly in new areas, with different topography, weather, and people.',
      'Flying from Camphill, we are spoilt for scenery. Taking an expedition to a flat site though opens up other options.',
      'We have a regular trip to Yorkshire to take advantage of aerotows. We also exploit our hill soaring skills with trips to other nationally renowned ridge and wave sites.',
    ],
  },
  {
    q: 'Can I learn to aerotow?',
    a: ['We have reciprocal membership arrangements with other sites where aerotow is the norm.', 'Our members join club expeditions to learn this skill.'],
  },
  {
    q: 'What can I do besides learning to fly?',
    a: [
      'Gliding is what we are all about, but there is so much else going on that for some people the gliding is just an excuse to be ‘on the hill’.',
      'Tasks include digging, mowing, mending, teaching, winching, walking, writing, marketing and greeting new visitors and guests. Not to mention the members’ bar!',
    ],
  },
  {
    q: 'Can I learn to fly a glider as a retirement hobby?',
    a: [
      'Absolutely! It is surprising how many of us come to gliding upon retirement, looking for a new lifestyle hobby.',
      'Many of us were Air Training Corps (ATC) cadets who’ve finally found the time to devote to flying.',
      'Others have developed an interest later in life, with no prior experience of flying.',
      'As long as you are moderately fit and healthy, you should be able to learn to glide and develop new skills for many years ahead.',
    ],
  },
  {
    q: 'What is the relationship between DLGC and “Camphill”?',
    a: [
      'All gliding clubs seem to name themselves after the site on which they are located, whilst serving a large geographic area.',
      'Our club is located on the site of Camphill Farm (itself named after Camphill, the site of an old fort perched at one end of the airfield).',
      'For more information about the history of our gliding club, [visit the History page](/history).',
    ],
  },
];

/* ── The pages ──────────────────────────────────────────────────────────── */

export const PAGES: InfoPage[] = [
  {
    slug: 'the-flight',
    menu: 'The flight, step by step',
    title: 'What to expect on the day',
    eyebrow: 'Glider Flight Experience',
    lead: 'Soar above the stunning Derbyshire countryside with our Glider Flight Experience: the ultimate way to experience the pure magic of gliding in the heart of the Peak District.',
    description: 'What happens on a Glider Flight Experience at Camphill, from the briefing and the winch launch to the landmarks you fly over and your certificate.',
    hero: { file: '2024/06/GDEFE5-1024x683.jpeg', alt: 'A glider climbing on the winch cable into a clear blue sky, seen from below.' },
    next: 'flight',
    blocks: [
      { t: 'p', text: 'A unique birthday or Christmas gift! Treat someone special to a truly unforgettable gift, or even kick-start a thrilling new hobby.' },
      { t: 'p', text: 'Plus, with plenty of action to watch from the ground, you can bring the whole family along for a brilliant day out.' },
      { t: 'h', text: 'Before you fly' },
      { t: 'p', text: 'Our aim is to keep you flying for around ten minutes in the stunning Peak District National Park. Your flight could be thermalling upwards under a cloud, or drifting along one of our ridges.' },
      { t: 'p', text: 'A fully qualified and experienced instructor conducts the pre-flight briefing before taking you to your two-seat glider, explaining how things work. You also have the chance to get photos of the glider.' },
      { t: 'p', text: 'Then it will be time to don a parachute, and be settled into the glider: another good opportunity for some souvenir photos.' },
      { t: 'p', text: 'The instructor will make sure you are comfortable and safely strapped in, before describing the important cockpit instruments and controls. Not that you are expected to fly the glider, but so that you can better understand and enjoy the experience.' },
      { t: 'photo', photo: P.twoInThePuchacz },
      { t: 'p', text: 'If you haven’t done so already, and before taking off, ask the instructor if you can use your camera (and ideally have it securely strapped to your wrist, to enable this), or simply enjoy the serenity of the occasion.' },
      { t: 'h', text: 'The launch' },
      { t: 'p', text: 'Once settled in and checks complete, the glider will be “hooked on” and is ready to launch.' },
      { t: 'p', text: 'The wings will be levelled and seconds later the powerful winch will accelerate the glider to around 60mph and you will swiftly be airborne, before the pilot in command gently eases the stick back, causing the glider’s nose to rise and direct you skyward.' },
      { t: 'p', text: 'After a minute or so, you will have climbed to a thousand feet or more above the airfield, the rush of air will have turned to silence, and the panorama will be before and all around you.' },
      { t: 'p', text: 'At this point the instructor will be looking for some lift to sustain your flight.' },
      { t: 'h', text: 'What you will see' },
      { t: 'p', text: 'During the Glider Flight Experience, subject to the weather at the time, you will be able to see many major landmarks.' },
      { t: 'photo', photo: P.viewUnderTheWing },
      { t: 'p', text: 'To the north is Mam Tor, with the Great Ridge running east to Lose Hill, and Win Hill opposite. Edale and the Ladybower Reservoirs lie beyond (where 617 Squadron, The Dambusters, trained during WW2). Looking south you see the Hope Valley, perhaps catching a glimpse of Hathersage, before crossing Abney Moor flying south towards Eyam, the historic plague village.' },
      { t: 'p', text: 'Further away is Bakewell, in the Wye valley, which catches the eye along Miller’s Dale all the way to Buxton. On a good day you can pick out Chatsworth House, the ancestral home of the Dukes of Devonshire, with its gleaming gilt window frames.' },
      { t: 'p', text: 'Closer to home is Tideswell, home of the 14th century St John the Baptist church, which is known as the “Cathedral of the Peak”.' },
      { t: 'h', text: 'After you land' },
      { t: 'p', text: 'After landing, you walk back to the launch point with the glider, and you’ll be asking how you can join the club, or reminiscing about the highlights of your flight.' },
      { t: 'p', text: 'Once returned to your guests, there’ll be another “photo-op” as you are presented with your flight certificate.' },
      { t: 'h', text: 'Before you buy' },
      { t: 'p', text: 'Glider Flight Experiences take place from March until October and are subject to a number of essential criteria.' },
      {
        t: 'facts',
        items: [
          ['Height', 'Between 1.52 m and 1.88 m'],
          ['Weight', 'Minimum 45 kg, maximum 95 kg when dressed for flying'],
          ['Agility', 'Able to get in and out of a bath unaided'],
          ['General health', 'You should be physically fit and well'],
          ['Overall health', 'You must be able to hear and follow instructions'],
        ],
      },
      { t: 'p', text: 'If the purchaser or the prospective recipient of the gift doesn’t meet all of our criteria for flying, please contact the office to discuss whether we can meet your requirements.' },
      { t: 'p', text: 'If you proceed to purchase a Glider Flight Experience you are acknowledging that you (or the recipient if it’s for a gift) are eligible and satisfy all our criteria for flying. Should you fail to satisfy any of our requirements you will not be able to fly and there will be no refund.' },
      { t: 'p', text: 'For operational reasons, and so that you have an opportunity to settle in, we will normally book you in for a morning or an afternoon slot.' },
      { t: 'docs', items: [{ label: 'Glider Flight Experience terms and conditions', file: '2024/10/Introductory-Flight-Terms-Conditions.pdf' }] },
    ],
  },

  {
    // The present website's "Our offer" page: the ways to fly, and the twenty
    // questions. /glide-with-us still works and lands here (next.config.mjs).
    // The courses have a page each under /courses.
    slug: 'learn-to-glide',
    menu: 'Learn to glide',
    title: 'Learn to glide',
    eyebrow: 'Glide with us',
    lead: 'A single flight, a course or a lifetime’s hobby. The ways to start, and the questions people ask before they do.',
    description: 'Learning to glide at Camphill in the Peak District: the ways to start, the courses, and answers to twenty common questions.',
    hero: P.yellowOnTheWire,
    next: 'join',
    blocks: [
      { t: 'h', text: 'Ways to start' },
      {
        t: 'pages',
        items: [
          { href: '/the-flight', title: 'Glider experiences', text: 'Glider Flight Experiences start with a pre-flight briefing, one winch launch and flying for around 10 minutes.' },
          { href: '/membership', title: 'Join our club', text: 'Become a member to access all the facilities of our club: learn to glide, fly your own glider, and take part in social activities.' },
          { href: '/courses', title: 'Courses', text: 'Solo in Summer, four weeks with solo as the aim; and our week-long residential courses, with flights and simulator time.' },
          { href: '/fleet', title: 'Our fleet', text: 'Learn more about the aircraft that the Derbyshire & Lancashire Gliding Club operates.' },
        ],
      },
      { t: 'h', text: 'Courses', id: 'courses' },
      {
        t: 'pages',
        items: [
          { href: '/courses/solo-in-summer', title: 'Solo in Summer', text: 'Four weeks in the school summer holidays, with one aim: flying a glider on your own. New for summer 2027.' },
          { href: '/courses/five-day', title: 'Five-day residential course', text: 'Our week-long residential courses include flights and simulator time, with the aim of progressing towards pilots going solo. £995.' },
        ],
      },
      { t: 'h', text: 'Frequently asked questions', id: 'questions' },
      { t: 'faq', items: glidingFaq },
    ],
  },

  {
    slug: 'membership',
    menu: 'Membership',
    title: 'Membership',
    eyebrow: 'Join the club',
    lead: 'Fly with us at Camphill and be a part of the family at the only gliding club in the Peak District.',
    description: 'Join the Derbyshire & Lancashire Gliding Club: learn to fly at Camphill, year-round training, a modern workshop and a three-screen simulator. No joining fee.',
    hero: P.longGrass,
    next: 'join',
    blocks: [
      {
        t: 'pages',
        items: [{ href: '/membership/apply', title: 'Apply for membership', text: 'Fill in the application here, on this website. It takes about ten minutes.' }],
      },
      { t: 'docs', items: [{ label: 'Membership fees 2026', file: '2026/02/Membership-fees-2026.pdf' }] },
      { t: 'p', text: 'At DLGC, we pride ourselves on our legacy as, since 1935, we have been the only gliding club in Derbyshire.' },
      { t: 'p', text: 'We are a family of glider pilots, instructors and support personnel, with the experience and facilities to provide insight, educate and inspire you to develop your skills as a pilot, mechanic and member of our community here at Derbyshire & Lancashire Gliding Club.' },
      { t: 'photo', photo: P.besideTheGlider },
      { t: 'p', text: 'Pilots learning to fly at Camphill will be highly trained and well respected, becoming skilled to fly at almost any other gliding site in the country without further instruction.' },
      { t: 'p', text: 'Although the club is known as a hill-top ridge site, you will learn to exploit thermals and wave lift as well. In the right conditions, it is possible to experience all three forms of lift in a single flight, staying aloft for hours if you choose!' },
      { t: 'p', text: 'We operate almost every day, so your membership gives you access to year-round training and gliding. Fly as much as you have time for!' },
      { t: 'h', text: 'A workshop, and people to help' },
      { t: 'p', text: 'Another benefit of becoming a part of our community is access to our fully equipped, modern workshop.' },
      { t: 'p', text: 'Our team and other members will be on hand to assist you in all aspects of glider maintenance.' },
      { t: 'photo', photo: P.workshop },
      { t: 'h', text: 'When the weather keeps us on the ground' },
      { t: 'p', text: 'Even when the weather doesn’t allow for extended soaring or in-flight training, instruction is available in the clubhouse briefing room.' },
      { t: 'p', text: 'Our modern and highly immersive three-screen flight simulator, also located in the clubhouse in its own dedicated room, enables realistic glider flight training without leaving the ground.' },
      { t: 'p', text: 'So if you can’t get airborne, you can still take to the skies to progress your training, whether pre-solo or advancing cross-country skills.' },
      { t: 'photo', photo: P.simulator },
      { t: 'photo', photo: P.capstanOldDays },
      {
        t: 'pages',
        items: [
          { href: '/junior-gliding', title: 'Junior gliding', text: 'Under 26? Discounted membership, launches and soaring, and free launches earned through the Junior Credit Scheme.' },
          { href: '/learn-to-glide#questions', title: 'Questions about learning to fly', text: 'What it costs, how long it takes, how old you need to be, and what members do at the club.' },
        ],
      },
    ],
  },

  {
    slug: 'junior-gliding',
    menu: 'Junior gliding',
    title: 'Junior gliding',
    eyebrow: 'Under 26',
    lead: 'Soaring the skies at 15 and solo from the age of 16. Welcome to the world of junior gliding at Camphill!',
    description: 'Junior gliding at Camphill, a BGA Junior Gliding Centre: discounted membership and flying for under-21s and students under 26, and the Junior Credit Scheme.',
    hero: P.steepClimb,
    next: 'join',
    blocks: [
      { t: 'p', text: 'If you are under 26 and are thinking about starting gliding, or just want to know more about what Camphill does for juniors, this page is for you.' },
      { t: 'p', text: 'Camphill is a BGA Junior Gliding Centre. That means that the club has received accreditation from the BGA recognising that the club has policies, procedures and support systems in place to encourage pilots under 26 to fly.' },
      { t: 'p', text: 'At Camphill, flying members up to 21, or under the age of 26 and in full-time education, are eligible for discounts on membership, launches and soaring fees.' },
      { t: 'p', text: 'This includes a discounted membership fee and discounts off all soaring and launch fees, making gliding an incredibly affordable way to break into the aviation game. Not to mention the number of scholarships available.' },
      { t: 'h', text: 'The Junior Credit Scheme' },
      { t: 'p', text: 'However, Camphill goes further than that! We have recently launched our new and improved ‘Junior Credit Scheme’ as a way to make gliding as affordable as possible for those under 21, or under 26 in full-time education. In return for a few hours of ‘work’ at the club, free launches are earned.' },
      { t: 'p', text: 'Examples include helping in the workshop and tractor driving for courses.' },
      { t: 'p', text: 'The aim of this is to encourage juniors to spend more time at the club, especially during school holidays, whilst helping them to fund their flying.' },
      { t: 'p', text: 'For those who are already solo and are looking at flying with us, the Junior Credit Scheme paired with the free 45 minutes of soaring that we offer in our Ka 8 gliders means close-to-free flying. And who doesn’t want that?!' },
      { t: 'photo', photo: P.t21 },
      { t: 'h', text: 'What gliding gives a young person' },
      { t: 'p', text: 'Aside from being fun, gliding can bring lots to a young person’s life. It teaches responsibility, instils confidence, creates endless opportunities to make friends and provides the chance to become part of an ever-growing community. It also looks amazing on a CV!' },
      { t: 'h', text: 'What our junior members say' },
      {
        t: 'quotes',
        items: [
          { text: 'It’s such a unique experience to have access to, and in such a welcoming and homely environment too!', who: 'Rosie, under-21 member' },
          {
            text: 'Gliding at Camphill is a blast, you fly surrounded by the beautiful scenery of the peak district, and the Camphill weather means no two flying days are the same. While Camphill is a challenging site to fly, the view from the top of the launch and the idea of exploring the peak district from above motivated me to overcome the challenges faced, and I feel like I’m learning to gain another freedom (kind of like when I first learnt driving, except more fun). The community at Camphill has been great and very supportive, more than willing to answer my questions.',
            who: 'Jingtian, student member',
          },
          { text: 'Gliding has changed my life for the better! From having my first flights to flying solo at 17, it has given me the confidence and skills to go and pursue my dreams. The club has become a second family to me!', who: 'Emily, under-21 member' },
        ],
      },
    ],
  },

  {
    slug: 'fleet',
    menu: 'Our fleet',
    title: 'Our fleet',
    eyebrow: 'The gliders',
    lead: 'The two-seaters you learn in, and the single-seaters you move on to.',
    description: 'The gliders of the Derbyshire & Lancashire Gliding Club: Puchacz, ASK 13 and Slingsby T.21 two-seaters, and Ka 8 and ASK 18 single-seaters.',
    hero: P.puchaczOnTheHill,
    next: 'join',
    blocks: [
      { t: 'h', text: 'Two-seaters' },
      { t: 'p', text: 'The club uses two-seat gliders to offer training and introductory flights. All have dual controls, enabling the glider to be flown from either seat. The normal format is a tandem arrangement, where the instructor sits in the rear, and the student sits in the front.' },
      { t: 'p', text: 'This layout prepares the student for solo flight, where you’ll be on your own. After training, your first solo flights will be taken in the two-seater, sitting in the front seat as usual, with only the memories of the instructor’s voice floating forward from the rear to accompany you.' },
      { t: 'h', text: 'Puchacz' },
      { t: 'p', text: 'Our three Puchacz gliders are the cornerstone of the club’s fleet. The Puchacz is specifically designed as a training glider, reacting as it should in all circumstances. Made of fibreglass, they are very robust, sleek and modern in appearance, and relatively efficient aerodynamically.' },
      { t: 'p', text: 'Their handling is ‘solid’, requiring the pupil to make deliberate control movements to aid their development of the required control co-ordination skills. In steady flight they will benefit from more subtle, but still co-ordinated, control movements to maintain smooth flight.' },
      { t: 'p', text: 'Equipped with three wheels, which are fixed in the ‘undercarriage down’ position, these gliders can be identified as “trainers”. It all helps with those early landings! Further clues are the powerful airbrakes for controlled descents, and the lack of flaps, matching them to the gliders that will be flown by the early ‘solo’ pilot.' },
      { t: 'photo', photo: P.puchaczParked },
      { t: 'h', text: 'Schleicher ASK 13' },
      { t: 'p', text: 'Or K13 for short. This is an incredibly popular training glider, of which more than 700 were made. Constructed of a steel tubing framework, and covered in plywood, fibreglass and fabric, the K13 is reliable and robust.' },
      { t: 'p', text: 'Their handling is predictable, always responding as expected, with easy recovery from stalls and other out-of-position scenarios. The cockpit is roomy, allowing for those extra few layers on a winter’s day. The K13 has quite an upright seating position, lending the air of a gentleman’s carriage rather than a speed machine; you’ll find yourself more prone in the Puchacz.' },
      { t: 'p', text: 'Their docile handling and slow flight makes them well suited to flights ranging from early training, through the first solos and on to lazy days floating in our ridge, wave or thermal lift.' },
      { t: 'photo', photo: P.ask13 },
      { t: 'h', text: 'Slingsby T.21' },
      { t: 'p', text: 'Reminiscent of a flying barge, the T21 will be familiar to many an Air Cadet from the 1960s and 70s. Very slow flying and arranged in an open cockpit side-by-side seating pattern, they are a sociable and relaxed way to fly.' },
      { t: 'p', text: 'Less often used for tuition, many are now being restored for the pleasure of their simple flying and feel for the air. On a thermic day, the barge will stay aloft until it is time for tea and cakes.' },
      { t: 'p', text: 'Our T21 is known as the ‘Ken Hardy’ in honour of the gentleman who performed much of the restoration.' },
      { t: 'photo', photo: P.t21 },
      { t: 'h', text: 'Single-seaters' },
      { t: 'p', text: 'Derbyshire & Lancashire Gliding Club owns and operates four single-seater gliders: two each of the K8 and K18 types. These gliders come from the same stable as the K13, so there is a natural progression from one to the next.' },
      { t: 'p', text: 'They are well suited to early pilots, all the way up to Silver height, and the K18 especially for the Silver distance and endurance flights. We have found over the years that they are very well suited to early forays ‘local flying’ in and around the Peak District.' },
      { t: 'h', text: 'Schleicher Ka 8' },
      { t: 'p', text: 'We have two K8 gliders, one fitted with a conventional perspex bubble canopy, and the other with an open ‘cabriolet’ variant. The former is comfortable if a little draughty by modern standards. The latter requires goggles and Biggles-style headgear. It doesn’t half put you in touch with flying ‘old-school’, and is very popular in summer. Fortunately, we can revert to the normal enclosed bubble when we need to.' },
      { t: 'p', text: 'The Ka 8 is very similar to the K13, essentially being a single-seater variant. Hence it is the glider our new soloists fly after their two-seater solo. It is easy to handle, and talks to you if you’re not quite coordinated. Short landings are the norm, so there’s always room to get back onto the airfield, building pilots’ confidence with each flight. Experienced pilots will often opt for the K8 for its ability to out-climb almost anything in light thermals.' },
      { t: 'h', text: 'Schleicher ASK 18' },
      { t: 'p', text: 'We operate two ASK 18s for the intermediate solo pilots. The “K18” is arguably the ultimate in so-called wooden gliders, being the last such construction to be designed and built by Schleichers. Overlapping the newer fibreglass gliders in construction eras, it wasn’t built in large numbers, so we are fortunate to have two such fine examples.' },
      { t: 'p', text: 'They are docile, communicative and safe to handle for new pilots, yet have more performance than the K8. They are able to penetrate into wind, and climb well. With a low stall speed and high wings, they are suited to landing out and facilitate accurate landings. These gliders tend to be the pick of the keen Peaks explorer.' },
    ],
  },

  {
    slug: 'facilities',
    menu: 'Facilities',
    title: 'Facilities',
    eyebrow: 'Our non-flying facilities',
    lead: 'Flying is important at Camphill, but so too are the non-flying facilities.',
    description: 'The clubhouse, bunkrooms, bar, workshop, launch point bus and flight simulator at the Derbyshire & Lancashire Gliding Club, Camphill.',
    hero: P.camphillStone,
    next: 'visit',
    blocks: [
      { t: 'p', text: 'Being a hill-top site, with almost a century of experience, we have developed a range of facilities to be amongst the best, most hospitable you’ll find.' },
      { t: 'h', text: 'The clubhouse' },
      { t: 'p', text: 'The clubhouse offers a warm welcome from John and Sylvia, who provide excellent accommodation and catering for all our guests. A hearty breakfast to start your day, midday sandwiches at the launch point and a two-course dinner in the bar to round off your day! All enabling you to make the most of your flying time.' },
      { t: 'h', text: 'Bunkrooms' },
      { t: 'p', text: 'Bunkroom accommodation is also available in the clubhouse to both members and visitors, in cosy single or twin bedded rooms (bedding included), with hot showers in shared bathroom facilities.' },
      { t: 'photo', photo: P.bunkroom },
      { t: 'h', text: 'The bar' },
      { t: 'p', text: 'The bar is steeped in the history of the club and gliding memories, the perfect place to relax and unwind with friends after a day’s flying. As well as providing excellent bar meals, John ensures it is always well stocked with a wide range of drinks, alcohol-free options and always a guest beer or two to keep it interesting. The courtyard just outside is a natural suntrap for warm summer evenings.' },
      { t: 'photo', photo: P.bar },
      { t: 'h', text: 'The workshop' },
      { t: 'p', text: 'Our workshop is modern, large, and well equipped. Being the warmest place on the airfield, it makes a good resting place between jobs too.' },
      { t: 'h', text: 'The launch point bus' },
      { t: 'p', text: 'On the airfield, the launch point bus provides shelter, food and hot and cold drinks, and access to the internet if you need it during the flying day.' },
      { t: 'h', text: 'The simulator' },
      { t: 'p', text: 'The simulator has a dedicated room in the clubhouse, adjacent to the briefing room. It is built around a two-seater cockpit, with a three-screen display, using Condor for realistic gliding simulation. As a visitor you may find it useful to practise some local flying, or some of those BR tasks. It is an excellent training tool, especially if the weather isn’t co-operating.' },
      { t: 'photo', photo: P.simulator },
    ],
  },

  {
    slug: 'history',
    menu: 'History',
    title: 'History',
    eyebrow: 'Since 1935',
    lead: 'Amazing flights have started from Camphill.',
    description: 'The history of gliding at Camphill since the 1930s, the club’s record flights, and film of the National Meetings of 1936 and 1937.',
    hero: P.kslMono,
    next: 'flight',
    blocks: [
      { t: 'p', text: 'Glider pilots have been flying from Camphill since 1936. In that time, some remarkable flights have taken place, showing just what can be achieved in a glider.' },
      { t: 'docs', items: [{ label: 'Record flights from Camphill', file: '2024/04/DLGC-Club-Records.pdf' }] },
      { t: 'h', text: 'Camphill on film in the 1930s' },
      { t: 'p', text: 'Scenes from Camphill in the late 1930s, including the National Meetings in 1936 and 1937, the latter featuring a visit from the German pilot Hanna Reitsch.' },
      { t: 'p', text: 'There are also aerial shots, and footage of the Slingsby Gull II glider and the Golden Wren.' },
      {
        t: 'film',
        photo: P.film1930s,
        href: 'https://player.bfi.org.uk/free/film/watch-scenes-at-the-derbyshire-and-lancashire-gliding-club-1935-online',
        text: 'Watch the film of Camphill Farm in its early years on BFI Player',
      },
      { t: 'h', text: 'Today' },
      { t: 'p', text: 'Today, we offer a great place to experience glider flight or to learn to fly.' },
      { t: 'p', text: 'Drawing on over 85 years’ experience of flying gliders and teaching people to glide, we have developed an extensive knowledge of flying in the Peak District.' },
      { t: 'p', text: 'Whilst our ‘safety first’ attitude underpins everything we do, we provide a supportive and welcoming environment for everyone.' },
      { t: 'p', text: 'We are here for you, whether you want to learn to fly, or are already a glider pilot who wants to enjoy flying from our beautiful location, using the rich variety of lift available to us.' },
      { t: 'p', text: 'With excellent on-site accommodation, catering and social facilities, we have all bases covered.' },
      { t: 'photo', photo: P.filmCrowd },
    ],
  },

  {
    slug: 'vintage-rally',
    menu: 'Vintage Rally',
    title: 'Vintage Rally 2026',
    eyebrow: 'What’s on',
    lead: 'Every year we welcome our friends from all over the country for a week of flying vintage gliders over the spectacular Peak District countryside.',
    description: 'The Camphill Vintage Rally: a week of vintage gliders over the Peak District, Saturday 20th to Saturday 27th June 2026.',
    hero: P.vintageApproach,
    next: 'visit',
    blocks: [
      { t: 'facts', items: [['When', 'Saturday 20th to Saturday 27th of June 2026'], ['To attend', 'Email the rally team for a registration form. Places are limited.']] },
      { t: 'p', text: 'The 2026 event will run from Saturday 20th to Saturday 27th of June.' },
      { t: 'p', text: 'Each day starts with a briefing during which tasks are set. However, they are always quite relaxed and informal. As well as a bottle of wine for a good performance on the previous day, pilots also try to avoid being awarded the infamous “horn” for any indiscretions.' },
      { t: 'p', text: 'Many of our club members volunteer to ensure the smooth running of the airfield during the day and to join in with our own club aircraft, which are also available for our guests to enjoy. These include our very own beloved T21 “Ken Hardy”. If the wind is in the right direction we do have a set of bungees to enable us to launch aircraft directly onto our ridge, which is always an interesting experience for pilots who haven’t done it before.' },
      { t: 'photos', photos: [P.t21, P.vintageOnTheWire] },
      { t: 'h', text: 'The evenings' },
      { t: 'p', text: 'It’s become a tradition that everyone gathers at the gin tent at the end of the day to enjoy a sundowner before retiring to our clubhouse, which offers a well stocked bar with a range of local ales for our guests to enjoy.' },
      { t: 'p', text: 'Our catering facilities also offer a range of food for each evening. This includes the welcome buffet, the ever popular curry night and the more formal Grand Capstan Gala Dinner, which is held on the Thursday evening.' },
      { t: 'p', text: 'Big Bob’s Bar Quiz proved to be a big hit in 2025 and returned in 2026. There will also be the hotly contested horseshoe competition, which takes place on the Friday evening. The trophy was taken away from Camphill by Team Feshi in 2025 and so the Camphill Billies will have revenge in mind in 2026!' },
      { t: 'h', text: 'Coming to the rally' },
      { t: 'p', text: 'This has become an increasingly popular event over the last few years and so places are limited. If you would like to attend this year please send an email to [vintage-rally@glidingclub.org.uk](mailto:vintage-rally@glidingclub.org.uk) for a registration form.' },
      { t: 'photo', photo: P.lineOnTheField },
    ],
  },

  {
    slug: 'gallery',
    menu: 'Gallery',
    title: 'Gallery',
    eyebrow: 'Camphill in pictures',
    lead: 'The airfield, the gliders and the view.',
    description: 'Photographs of gliding at Camphill, home of the Derbyshire & Lancashire Gliding Club in the Peak District.',
    next: 'flight',
    blocks: [{ t: 'gallery' }],
  },

  {
    slug: 'contact',
    menu: 'Contact',
    title: 'Contact',
    eyebrow: 'Get in touch',
    lead: 'Ring, write, or come up the hill and find us.',
    description: 'How to contact the Derbyshire & Lancashire Gliding Club at Camphill Farm, Great Hucklow: telephone numbers, email, office hours and directions.',
    next: 'flight',
    blocks: [{ t: 'contact' }],
  },
];


/* ── The courses: a page each, under /courses ───────────────────────────── */

/**
 * SOLO IN SUMMER is a new course, set out by the club's website editor in
 * November 2026: four weeks, about £2,000, two courses in the school summer
 * holidays, six people at most on each, and half-price membership for the
 * first year afterwards. THAT IS
 * ALL THAT HAS BEEN DECIDED, so that is all the page promises. The dates, the
 * final price and what it covers are still to come: when the club has them,
 * put them in `soloInSummer` below and in the page's words. Until then the
 * page takes names, not bookings or money.
 *
 * IT DOES NOT PROMISE THAT ANYBODY WILL GO SOLO. Nobody can: a pilot flies
 * alone when their instructor says they are ready, and the weather has its
 * say. The page says so in the club's own words. Do not harden "the aim" into
 * a guarantee.
 */
export const soloInSummer = {
  name: 'Solo in Summer',
  length: 'Four weeks',
  price: 'About £2,000',
  when: 'Two courses in the school summer holidays, 2027',
  /** '' until the club has fixed them */
  dates: '',
  after: 'Half-price club membership for your first year after you complete the course',
  places: `${COURSE_PLACES === 6 ? 'Six' : COURSE_PLACES} people at most on each course`,
};

export const COURSE_PAGES: (InfoPage & { slug: CourseId; card: string })[] = [
  {
    slug: 'solo-in-summer',
    menu: 'Solo in Summer',
    card: 'Four weeks in the school summer holidays, with one aim: flying a glider on your own. About £2,000, and half-price membership for your first year afterwards.',
    title: 'Solo in Summer',
    eyebrow: 'New for summer 2027',
    lead: 'Four weeks of flying in the school summer holidays, with one aim: to take you from your first launch to flying a glider on your own.',
    description: 'Solo in Summer: a four-week gliding course at Camphill in the school summer holidays, aiming to take you to your first solo flight. About £2,000, with half-price membership for the first year afterwards.',
    hero: P.steepClimb,
    next: 'course',
    blocks: [
      {
        t: 'facts',
        items: [
          ['Length', soloInSummer.length],
          ['When', `${soloInSummer.when}. Dates to be announced`],
          ['Price', `${soloInSummer.price}. The final price, and what it covers, will be published with the dates`],
          ['Places', soloInSummer.places],
          ['Afterwards', soloInSummer.after],
        ],
      },
      { t: 'p', text: 'Most people learn to glide a day at a time, fitted in around everything else. Solo in Summer is the other way to do it: four weeks set aside, flying as often as the weather allows, with the same instructors and the same gliders the club trains all its pilots in.' },
      { t: 'p', text: 'We plan to run two courses in the school summer holidays of 2027. The dates are not fixed yet. Leave your name below and you will be the first to hear when they are.' },
      { t: 'enquire', course: 'solo-in-summer' },
      { t: 'h', text: 'How you learn' },
      { t: 'p', text: 'All training flights are done in a two-seater, dual control glider, with an instructor. The normal format is a tandem arrangement, where the instructor sits in the rear, and the student sits in the front.' },
      { t: 'p', text: 'Although the club is known as a hill-top ridge site, you will learn to exploit thermals and wave lift as well.' },
      { t: 'p', text: 'Even when the weather doesn’t allow for extended soaring or in-flight training, instruction is available in the clubhouse briefing room, and our three-screen flight simulator enables realistic glider flight training without leaving the ground.' },
      { t: 'photo', photo: P.twoInThePuchacz },
      { t: 'h', text: 'About going solo' },
      { t: 'p', text: '“Flying solo” is when you fly the glider without an instructor. It is the first step towards becoming a licensed pilot.' },
      { t: 'p', text: 'You will only fly solo when you feel ready and your instructor agrees that you are fully prepared for it. Everyone learns at their own pace, and gliding is very weather dependent, so solo is the aim of the course and not something anybody can promise by a date.' },
      { t: 'p', text: 'Before flying solo you will have to give the club a medical self-declaration, endorsed by your GP unless exempt by BGA rules, that you meet DVLA Group 1 medical standards. The club can provide the form.' },
      { t: 'h', text: 'Afterwards' },
      { t: 'p', text: 'Complete the course and your first year of club membership is half price, so you can keep flying while it is fresh.' },
      { t: 'p', text: 'Going solo is just the first step on a much longer journey of development and discovery if you so choose. Others go on to gain skills and endorsements allowing them to fly aerobatics, or cross-country.' },
      {
        t: 'pages',
        items: [
          { href: '/membership', title: 'Membership', text: 'What being a member of the club gives you, and what it asks of you.' },
          { href: '/junior-gliding', title: 'Junior gliding', text: 'Under 26? Discounts on membership, launches and soaring, and the Junior Credit Scheme.' },
        ],
      },
      { t: 'h', text: 'Before you put your name down' },
      { t: 'p', text: 'Gliders are built to limits, so everybody flying needs to meet these:' },
      {
        t: 'facts',
        items: [
          ['Height', 'Between 1.52 m and 1.88 m (5′ and 6′1″)'],
          ['Weight', 'Maximum 95 kg / 210 lbs / 15 stone'],
          ['Agility', 'Able to get in and out of a bath unaided'],
          ['General health', 'You should be physically fit and well. The nature of our airfield may limit access for the less physically able.'],
        ],
      },
      { t: 'p', text: 'If you are under 18, a parent or guardian will need to give their consent. Not sure whether the course is right for you? Ring the office on [01298 871270](tel:01298871270) and ask.' },
    ],
  },
  {
    slug: 'five-day',
    menu: 'Five-day residential course',
    card: 'Five days at Camphill with your own instructor for the week. £995 including flying, five nights’ accommodation and all main meals. Three weeks in summer 2027.',
    title: 'Five-day residential course',
    eyebrow: 'Five days at Camphill',
    lead: 'Our immersive five-day residential courses cost £995, which includes your flying fees, five nights’ accommodation from Sunday and all main meals.',
    description: 'Five-day residential gliding courses in the Peak District: £995 including flying, five nights’ accommodation and main meals. Summer 2027 dates.',
    hero: P.bigSky,
    next: 'course',
    blocks: [
      {
        t: 'facts',
        items: [
          ['Price', '£995 per person'],
          ['Includes', 'Flying fees, five nights’ accommodation from Sunday, and all main meals'],
          ['Group', 'Three course members to their own dedicated instructor for the week'],
          ['Places', 'Six people at most on each course'],
          ['Summer 2027', 'Weeks commencing 5th July, 19th July and 9th August'],
          ['To reserve', '£200 deposit per person, per course'],
        ],
      },
      { t: 'p', text: 'You will become a temporary member of the club for the duration of your stay and three months afterwards, which enables you to use all of our facilities accordingly.' },
      { t: 'p', text: 'With a ratio of three course members to their own dedicated instructor for the week, the team of four work together to become self-sufficient on the airfield, supporting and encouraging each other completing various tasks including manoeuvring and retrieving gliders on the airfield, whilst also reinforcing the theory learned in the classroom.' },
      { t: 'photos', photos: [P.twoInThePuchacz, P.alongTheWing] },
      { t: 'p', text: 'Our residential courses are led by highly experienced, qualified gliding instructors and include all flying and instruction in our dual-control gliders and the chance to experience time on our three-screen flight simulator; the overall aim of our courses is to give your new gliding hobby a real head start.' },
      { t: 'h', text: 'Who the courses are for' },
      { t: 'p', text: 'The courses are aimed at those who are typically going to be gliding or flying enthusiasts who may have flown a little or not at all and who are interested in learning to fly.' },
      { t: 'p', text: 'The courses are also suitable for those who want to come to the Peak District to learn a wide variety of skills, to become better, safer, and well-rounded pilots.' },
      { t: 'h', text: 'Flying, and the weather' },
      { t: 'p', text: 'Our aim is to provide you with as much instruction and flying time as is reasonably safe and practical within our normal flying operations.' },
      { t: 'p', text: 'However, gliding is very weather dependent, and our airfield is 1,350 ft above sea level, so we cannot give any commitment on the amount of time you’ll be offered. If adverse weather conditions prevent flying, then detailed ground briefings will be given along with the use of our flight simulator to continue flight instruction.' },
      { t: 'photos', photos: [P.headOn, P.overTheValley, P.puchaczParked] },
      { t: 'h', text: 'Summer 2027 dates, and how to book', id: 'course-dates' },
      { t: 'courseWeeks' },
      { t: 'p', text: 'In summer 2027 we will be running courses on the weeks commencing 5th July, 19th July and 9th August.' },
      { t: 'p', text: 'To reserve your place please pay the £200 deposit (per person, per course). Please contact the office on [01298 871207](tel:01298871207) or email [dlgc@glidingclub.org.uk](mailto:dlgc@glidingclub.org.uk).' },
      { t: 'h', text: 'Ask for a place', id: 'ask' },
      { t: 'p', text: 'Or send us your details here and the office will come back to you about the week you want and the deposit.' },
      { t: 'enquire', course: 'five-day' },
      { t: 'h', text: 'Before you book' },
      { t: 'p', text: 'Before you book on to one of our residential courses it is important that you satisfy the following criteria:' },
      {
        t: 'facts',
        items: [
          ['Height', 'Between 1.52 m and 1.88 m (5′ and 6′1″)'],
          ['Weight', 'Maximum 95 kg / 210 lbs / 15 stone'],
          ['Agility', 'Able to get in and out of a bath unaided'],
          ['General health', 'You should be physically fit and well. The nature of our airfield may limit access for the less physically able.'],
          ['Overall health', 'You will be asked to declare your fitness to fly a glider, free from certain physical or mental conditions that might specifically impact on your ability to fly in a glider and that might put your own or another’s safety at risk.'],
        ],
      },
      { t: 'p', text: 'Please contact us to discuss your requirements (dietary or otherwise) and we’ll do our best to accommodate you.' },
      { t: 'p', text: 'Terms and conditions apply.' },
    ],
  },
];

export const coursePage = (slug: string) => COURSE_PAGES.find((p) => p.slug === slug);

/* ── Visiting pilots ────────────────────────────────────────────────────── */

export const visiting = {
  title: 'Visiting pilots',
  eyebrow: 'Fly from Camphill',
  lead: 'Camphill is a great place for expeditions: ridge, wave and thermal soaring from one amazing site.',
  description: 'Information for glider pilots visiting Camphill: finding us by air, what we offer, fees, the Blue Flying Card, local tasks and landing fields.',
  hero: P.waveEvening,
  offerTitle: 'What we offer',
  offer: [
    'Stunning scenery flying over the Peak District',
    'Full-time summer instructor available for site checks',
    'Full-time summer winch operator',
    'Accommodation in our single and twin bedrooms, or bring your campervan or tent',
    'Members’ clubhouse with on-site catering and licensed bar',
    'Triple-screen flight simulator with photo-realistic local scenery',
    'Well-equipped, modern workshop',
    'Ridge, wave and thermal soaring from one amazing site',
  ],
  photo: P.fieldFromAbove,
};

export const VISITING_PAGES: InfoPage[] = [
  {
    slug: 'pilots-manual',
    menu: 'Camphill Pilots Manual',
    title: 'Camphill Pilots Manual',
    eyebrow: 'All you need to know',
    lead: 'The Pilots Manual is written for the Camphill pilot, covering all aspects of our operation.',
    description: 'The Camphill Pilots Manual, covering all aspects of flying at the Derbyshire & Lancashire Gliding Club.',
    hero: P.windsockEvening,
    next: 'visit',
    blocks: [
      { t: 'p', text: 'Many sections will be useful to the visiting pilot, as well as local and experienced flyers.' },
      { t: 'p', text: 'Don’t worry, you will not be expected to have fully digested the entire contents of the manual.' },
      { t: 'p', text: 'Once you have completed a couple of flights, you will be on your way to receiving your Blue Card.' },
      { t: 'docs', items: [{ label: 'The Pilots Manual', file: '2025/02/Pilots-Manual-May-2024.pdf', note: 'May 2024 edition' }] },
    ],
  },
  {
    slug: 'reciprocal-membership',
    menu: 'Reciprocal membership',
    title: 'Reciprocal membership',
    eyebrow: 'Membership agreements',
    lead: 'Visiting from another club? Your membership may already be covered.',
    description: 'Reciprocal membership arrangements between the Derbyshire & Lancashire Gliding Club and other gliding clubs.',
    hero: P.launchPointBus,
    next: 'visit',
    blocks: [
      { t: 'p', text: 'If you are visiting Camphill as a member of another club, check the reciprocal arrangements for a potential cost-free membership for the duration of your stay. Hopefully your club is on the list!' },
      { t: 'p', text: 'If you would like to reach out from another club to discuss an agreement, please [visit our contact page](/contact).' },
      { t: 'docs', items: [{ label: 'Reciprocal membership arrangements', file: '2024/05/Reciprocal-Membership.pdf' }] },
    ],
  },
  {
    slug: 'blue-flying-card',
    menu: 'Blue Flying Card',
    title: 'Blue Flying Card',
    eyebrow: 'Our Blue Flying Card',
    lead: 'How a visiting pilot’s skills and experience are matched into the Camphill system.',
    description: 'The Blue Flying Card for pilots visiting Camphill, part of the club’s Flying Card system.',
    hero: P.gridOfGliders,
    next: 'visit',
    blocks: [
      { t: 'p', text: 'Here at Camphill we operate a ‘Flying Card’ system for all pilots, designed to track pilot experience and progression, with varying colours awarded as certain skills are verified.' },
      { t: 'p', text: 'A pilot’s card is then matched to day-to-day weather conditions, ensuring that all pilots are flying within appropriately safe conditions.' },
      { t: 'p', text: 'Visitors do not have these cards, so we offer the Blue Card to these non-member flyers. This allows visiting pilots’ skills and experience to be assessed and matched into the Camphill system.' },
      { t: 'p', text: 'Visiting pilots will retain this card for future visits, and can progress through our tier system over time.' },
      { t: 'docs', items: [{ label: 'The Blue Card document', file: '2024/05/DLGC-Blue-Flying-Card-Document-2.pdf' }] },
    ],
  },
  {
    slug: 'remote-landings',
    menu: 'Remote landings',
    title: 'Remote landings',
    eyebrow: 'Local fields for landing',
    lead: 'Tried and tested fields near Camphill, for the day you do not make it home.',
    description: 'Local fields for landing out near Camphill in the Peak District.',
    hero: P.alongTheSlope,
    next: 'visit',
    blocks: [
      { t: 'p', text: 'An obvious concern when visiting another site is the availability of suitable fields for an out landing.' },
      { t: 'p', text: 'Given that the Peak District is known for its hills and stone walls, it is good news to know that many decent, tried and tested fields are available locally.' },
      { t: 'p', text: 'Camphill is a hill-top site. A major advantage of this is that you can see it from a long way off. Another benefit is that if it becomes apparent you’re not going to make it home, you have an extra three to five hundred feet to descend so there is much more time to plan. Better still, we have used that height to find some fields for you.' },
      { t: 'p', text: 'The local field landing document describes fields we have used to land out safely. It’s worth looking at this in conjunction with Google Earth, and fixing some options in your mind.' },
      { t: 'docs', items: [{ label: 'Remote landing fields', file: '2024/04/Remote%20Landing%20Fields.pdf' }] },
    ],
  },
  {
    slug: 'local-tasks',
    menu: 'Local tasks',
    title: 'Local tasks',
    eyebrow: 'The Blake-Robertshaw tasks',
    lead: 'Fancy a little local competition, or a helping hand?',
    description: 'The Blake-Robertshaw (BR) local soaring tasks from Camphill, from 13 km round the Three Masts to Gold and Diamond goal flights.',
    hero: P.peakFromTheAir,
    next: 'visit',
    blocks: [
      { t: 'p', text: 'Our Blake-Robertshaw (BR) tasks make a perfect itinerary for learning about flying in and around the Peak District.' },
      { t: 'p', text: 'Aimed at developing our solo pilots, here’s a set of forty-plus tasks, ranging from BR01, 13 km around the Three Masts (all visible from the launch point), to a couple of Gold or Diamond goal tasks which will easily fill a summer’s afternoon.' },
      { t: 'p', text: 'The early tasks should all be in range, subject to the wave. These tasks provide fantastic views of the local area, and allow visitors to build confidence in flying locally, within touch of the airfield and local landable fields.' },
      { t: 'p', text: 'Task BR06 (41 km) is a favourite, especially in a thermic south-westerly, taking you to Ladybower Reservoir with views up the Derwent valley and dams, along Froggatt Edge to Chatsworth House, before flying over Bakewell and on to Tideswell for a view of “The Cathedral of the North”, then turning for a downwind dash to Camphill.' },
      { t: 'p', text: 'The Task List provides details of each task. We have maps for each at the launch point (available as a separate download).' },
      { t: 'p', text: 'The BR turning points have almost all been photographed by an intrepid explorer, and are provided in the Task Waypoints document with tips on finding them.' },
      { t: 'p', text: 'The exceptions are the Three Masts, all of which can be seen from the launch point.' },
      {
        t: 'docs',
        items: [
          { label: 'Local tasks: the BR task list', file: '2024/04/BR-Task-List-2019-Present.pdf' },
          { label: 'Task waypoints, with photographs', file: '2024/04/Waypoints-Photos-4.pdf' },
        ],
      },
    ],
  },
  {
    slug: 'hairpin',
    menu: 'Negotiating the hairpin',
    title: 'Hairpin guidance',
    eyebrow: 'Arriving with a trailer',
    lead: 'How to get a towing vehicle and glider trailer round the tight hairpin on the way in to Camphill Farm.',
    description: 'Diagrams for towing a glider trailer round the hairpin bend on the road to Camphill Farm from the A623.',
    next: 'visit',
    blocks: [
      { t: 'p', text: 'We know that, with the length of towing vehicles and glider trailers, visitors can struggle to traverse the tight hairpin that comes from the main route in (from the A623) to our location at Camphill Farm.' },
      { t: 'p', text: 'We have created these diagrams to help make it easier to understand how to successfully navigate this tight corner.' },
      {
        t: 'docs',
        items: [
          { label: 'Directions: arriving', file: '2024/04/Gliding-Club-Directions-Arriving.pdf' },
          { label: 'Directions: leaving', file: '2024/04/Gliding-Club-Directions-Leaving.pdf' },
        ],
      },
      { t: 'p', text: 'If you are having issues arriving or leaving, don’t hesitate to get in touch by calling the office on [01298 871270](tel:01298871270), or call the clubhouse on [01298 871207](tel:01298871207).' },
    ],
  },
  {
    slug: 'fees',
    menu: 'Visiting pilot fees',
    title: 'Charges for visiting pilots',
    eyebrow: 'Fees',
    lead: 'A winch launch at Camphill costs just £12.50.',
    description: 'What it costs to fly at Camphill as a visiting pilot: winch launches, daily membership and trailer parking.',
    next: 'visit',
    blocks: [
      {
        t: 'facts',
        items: [
          ['Winch launch', '£12.50'],
          ['Temporary membership', 'Free of charge for visiting pilots from clubs with a reciprocal membership arrangement'],
          ['Daily membership', '£8.00 per day for all other visiting pilots'],
          ['Trailer parking', '£9.00 per day for visiting pilots bringing their own aircraft'],
        ],
      },
      { t: 'p', text: 'Temporary membership is free of charge for visiting pilots from clubs with a [reciprocal membership arrangement](/visiting-pilots/reciprocal-membership), and a daily membership charge of £8.00 per day applies to all other visiting pilots.' },
      { t: 'p', text: 'Visiting pilots bringing their own aircraft pay £9.00 per day for trailer parking.' },
      { t: 'docs', items: [{ label: 'Charges for visiting pilots, in full', file: '2024/05/DLGC-Visiting-Pilots-ChargesFees.pdf' }] },
    ],
  },
  {
    // SAFETY WORDING. Carried word for word from the club's website. Do not reword.
    slug: 'bradwell-edge',
    menu: 'Soaring Bradwell Edge',
    title: 'Soaring Bradwell Edge',
    eyebrow: 'Hang gliding and paragliding at Bradwell Edge',
    lead: 'Any pilot visiting or intending to fly in Derbyshire should make themselves aware of the gliding club at Camphill airfield and the type of flying activities they are likely to encounter.',
    description: 'Guidance for hang glider and paraglider pilots flying Bradwell Edge beside Camphill airfield: winch launching, circuits and landing patterns.',
    next: 'visit',
    blocks: [
      { t: 'p', text: 'In more recent times, hang gliders and paragliders have seen the opportunities Bradwell Edge can offer in westerlies and on these occasions launch from open ground just north of the airfield. These guidelines have been produced to provide hang glider and paraglider pilots with information on the likely set up at Camphill airfield when westerly wind conditions occur, including information on launch and circuit patterns likely to be adopted by the gliding club on such days.' },
      { t: 'p', text: 'During periods when good soaring conditions are likely, the number of gliders operating from the airfield can expand to over 50, with the influx of visitors and pilots from other clubs.' },
      {
        t: 'warning',
        text: [
          'In addition to solo flying by club members and visitors, more than half of all flights on any day are training flights in two-seater gliders; where instructors (located in the rear seat of a glider) coach, train or test club members and visitors (located in the front seat of the glider).',
          'So, HG and PG pilots should be aware that although the trainee in the front seat of a training glider may have a good all-round view of activities going on in front and to the sides of the glider, the instructor in the rear will have a more limited view.',
        ],
      },
      { t: 'h', text: 'Winch Launching' },
      { t: 'p', text: 'At Camphill airfield, gliders are launched to a variety of heights, using high powered winches. These winches are mobile and are generally located on any flying day at the upwind end of the airfield, to provide glider pilots with a safe launch to the maximum height possible on the day.' },
      { t: 'h', text: 'Winch launching east to west' },
      { t: 'p', text: 'If the west wind is strong enough to sustain a glider whilst soaring along the line of the ridge, launching will take place from the east side of the airfield, with the winch launch vehicles located near the windsock. Gliders will be launched to a height of around 300ft – 800ft above the airfield, joining the ridge at this point.' },
      { t: 'p', text: 'On occasions, perhaps 2 or 3 per day, simulated launch failure exercises will be flown to test or train pilots. Here gliders will join the ridge at any height, before attempting to contact ridge lift and start climbing away.' },
      {
        t: 'warning',
        text: [
          'It is clear therefore that any HG or PG flying along the west side of the airfield when glider launches are taking place, could be placing themselves in danger of meeting a glider flying at 90° to the ridge, at speed, from either a launch or a launch failure (real or simulated).',
        ],
      },
      { t: 'docs', items: [{ label: 'Winch launching: diagram', file: '2024/05/Winch-Launching.pdf' }] },
      { t: 'h', text: 'Circuits & landings at Camphill' },
      { t: 'p', text: 'Regardless of the position of the winch launch vehicles & launch point, in west wind conditions glider pilots will usually land towards the west, into wind.' },
      { t: 'p', text: 'There are a number of circuits a pilot could adopt in these conditions, some of which are shown below. However, please be aware that these do not cover all landing options flown by DLGC pilots, or those flown by two-seater training gliders.' },
      { t: 'p', text: 'Those under training or those being tested will be regularly placed in challenging locations in and outside of a normal circuit, to test their skills. This will mean that not all gliders landing at Camphill will follow a set pattern.' },
      { t: 'p', text: 'Pilots are regularly trained and tested to cope with situations in circuit when things could go wrong; out of position – too low, too high, too close or too far away!' },
      { t: 'p', text: 'Most glider pilots who have chosen to land towards the west will fly over or close to the gulley (Deadman’s Clough) at heights between 400ft – 800ft, at speeds ranging from 45kts to 70kts (50 – 80mph).' },
      { t: 'p', text: 'The aim, to position the glider on the east, downwind side of the airfield, at a height of no less than 300ft (higher in strong winds) for a straight-in approach at between 50–70kts.' },
      { t: 'p', text: 'HG & PG pilots should be aware that when a glider is flying the down-wind leg of a west wind circuit, the ground speed of the glider will be its flying speed plus that of the speed of any tail-wind, so gliders flying east over or close to the gulley (Deadman’s Clough) are likely to be doing so with a ground speed of between 60 – 90mph.' },
      {
        t: 'warning',
        text: [
          'Encountering a hang glider or paraglider at that point could be very challenging for even the most experienced pilot, so HG and PG pilots are strongly advised to follow the ‘Rules of the Air’, the ‘Skyway Code’ & ‘SERA’ and NOT ATTEMPT to fly through or endeavour to climb in the airfield’s circuit: such actions could have deadly consequences.',
        ],
      },
      { t: 'photo', photo: P.airMap },
      {
        t: 'docs',
        items: [
          { label: 'Circuits at Camphill: overview', file: '2024/05/Circuits-at-CPH.pdf' },
          { label: 'Circuit 1', file: '2024/05/DLGC-Circuit-1.pdf' },
          { label: 'Circuit 2', file: '2024/05/DLGC-Circuit-2.pdf' },
          { label: 'Circuit 3', file: '2024/05/DLGC-Circuit-3.pdf' },
          { label: 'Left-hand circuit', file: '2024/05/DLGC-LH-Circuit.pdf' },
        ],
      },
    ],
  },
];

/* ── The gallery ────────────────────────────────────────────────────────── */

const g = (file: string, alt: string, credit?: string): Photo => ({ file, alt, ...(credit ? { credit } : {}) });

export const GALLERY: Photo[] = [
  P.aboveTheClouds,
  P.fieldFromAbove,
  P.yellowOnTheWire,
  P.t21,
  P.ask13,
  P.puchaczOnTheHill,
  P.peakFromTheAir,
  P.viewUnderTheWing,
  P.bigSky,
  P.launchPointBus,
  P.alongTheSlope,
  P.gridOfGliders,
  P.waveEvening,
  P.windsockEvening,
  P.lineOnTheField,
  P.vintageOnTheWire,
  P.vintageApproach,
  g('2024/04/JPT-in-Johns-Field.jpg', 'A glider sitting in a green field after landing out, trees and blue sky behind.'),
  g('2024/04/simulator-1024x683.webp', 'A hand on the control stick in the flight simulator, the instrument screen glowing beside it.'),
  P.simulator,
  P.workshop,
  P.longGrass,
  P.besideTheGlider,
  P.capstanOldDays,
  P.kslMono,
  P.film1930s,
  P.filmCrowd,
  g('2024/06/Instruments2-1024x683.jpeg', 'A close view through a glider’s canopy to the instrument panel.'),
  g('2024/06/GDHGL20-1024x683.jpeg', 'Two people beside a glider on the grass at Camphill, one waving to the camera, the valley beyond.'),
  g('2024/06/GDHGL-Liz-bw-1024x683.jpeg', 'A black and white photograph of a pilot seated in a single-seat glider with the canopy open.'),
  g('2024/06/GDHGL6-1024x683.jpeg', 'A glider passing low over stone farm buildings and trees.'),
  g('2024/06/GDEFE12-1024x683.jpeg', 'A glider flying along the green hillside, a mast on the skyline behind.'),
  g('2024/06/GDEFE4-1024x683.jpeg', 'A pilot standing beside a white glider with its canopy open, moorland behind.'),
  g('2024/06/GDEFE3-1024x683.jpeg', 'A glider flying low over the airfield, the launch point in the distance.'),
  g('2024/06/GDEFE5-1024x683.jpeg', 'A glider climbing on the winch cable into a clear blue sky, seen from below.'),
  g('2024/06/GCKMB11-1024x683.jpeg', 'A sleek white glider making a low pass above the trees.'),
  g('2024/06/GCKMB5-1024x683.jpeg', 'A white glider flying low across the valley.'),
  g('2024/06/GCJPM5-1024x683.jpeg', 'A glider seen head-on as it comes in over the edge of the hill.'),
  g('2024/06/DKOPS9bw-1024x683.jpeg', 'A black and white photograph of a glider banking against the clouds.'),
  g('2024/06/DKOPS7-1024x683.jpeg', 'An orange and white glider about to touch down beside the trees.'),
  g('2024/06/DKOPS3-1024x683.jpeg', 'A glider flying over the launch point bus and the windsock.'),
  g('2024/06/Cockpit-bw-1024x683.jpeg', 'A black and white close-up of a glider cockpit under its canopy.'),
  g('2024/06/Capstan5-1024x683.jpeg', 'A club member steadying a blue and white glider on the grass, fields and hills behind.'),
  P.headOn,
  P.overTheValley,
  P.puchaczParked,
  P.twoInThePuchacz,
  P.alongTheWing,
  P.steepClimb,
  P.camphillStone,
  P.bar,
  P.bunkroom,
];

/* ── Menus ──────────────────────────────────────────────────────────────── */

export const page = (slug: string) => PAGES.find((p) => p.slug === slug);
export const visitingPage = (slug: string) => VISITING_PAGES.find((p) => p.slug === slug);

/** The club's paper application form, for anybody who would rather post one. */
export const membershipFormPdf: Doc = { label: 'The paper application form', file: '2024/06/Gliding-Club-Membership.pdf' };

/** The whole public site, grouped, for the menu and the foot of every page. */
export const SITE_MENU: { title: string; items: { href: string; text: string }[] }[] = [
  {
    title: 'Fly for a day',
    items: [
      { href: '/', text: 'Glider Flight Experience' },
      { href: '/the-flight', text: 'The flight, step by step' },
      { href: '/book', text: 'Booking calendar' },
      { href: '/gift', text: 'Give as a gift' },
      { href: '/redeem', text: 'Use a voucher or change a date' },
    ],
  },
  {
    title: 'Learn to glide',
    items: [
      { href: '/learn-to-glide', text: 'Learn to glide' },
      { href: '/membership', text: 'Membership' },
      { href: '/membership/apply', text: 'Apply for membership' },
      { href: '/junior-gliding', text: 'Junior gliding' },
      { href: '/fleet', text: 'Our fleet' },
    ],
  },
  {
    title: 'Courses',
    items: [
      { href: '/courses', text: 'All courses' },
      { href: '/courses/solo-in-summer', text: 'Solo in Summer' },
      { href: '/courses/five-day', text: 'Five-day residential course' },
    ],
  },
  {
    title: 'The club',
    items: [
      { href: '/facilities', text: 'Facilities' },
      { href: '/history', text: 'History' },
      { href: '/gallery', text: 'Gallery' },
      { href: '/vintage-rally', text: 'Vintage Rally' },
      { href: '/contact', text: 'Contact' },
    ],
  },
  {
    title: 'Visiting pilots',
    items: [{ href: '/visiting-pilots', text: 'Information for visiting pilots' }, ...VISITING_PAGES.map((p) => ({ href: `/visiting-pilots/${p.slug}`, text: p.menu }))],
  },
];
