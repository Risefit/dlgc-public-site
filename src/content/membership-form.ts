/**
 * THE MEMBERSHIP APPLICATION — what the online form asks and says.
 *
 * It is the club's own paper form, "Application for Flying Membership"
 * (Gliding-Club-Membership.pdf on the present website), question for
 * question. The declarations are the club's wording, word for word, with two
 * changes that a web form forces:
 *   - "I attach a medical statement from my GP" reads "I will send the club
 *     a medical statement from my GP", because nothing can be attached here;
 *   - a signature is the applicant typing their full name.
 * DO NOT REWORD A DECLARATION. If the club changes its form, change this to
 * match, in whole.
 *
 * The paper form says "remember to attach your payment". Nothing is paid
 * here: the office works out the fee and tells the applicant how to pay, as
 * the "club to complete" box on the paper form has it doing.
 *
 * Everything here is public. What applicants type is not: it goes to the
 * site's own database, where only signed-in staff can read it.
 */

export const membershipTypes = ['Annual Flying', 'Flying Start', 'Temporary Flying'] as const;
/** "Reduced fee applicable? (tick one)" on the paper form. The first is for nobody ticking one. */
export const reducedFees = ['None', 'Family', 'Student', 'Under 18', 'Under 21', 'Country'] as const;

/** Declarations 1 to 3: each has to be agreed to. */
export const declarations = [
  'I apply to be admitted to membership of the Derbyshire & Lancashire Gliding Club as a Flying Member of type as indicated above.',
  'I agree to be bound by and observe the Rules of the Club and to comply with the Flying Rules in the Club’s Pilots Manual and the Laws and Rules for Glider Pilots as published by the British Gliding Association.',
  'I understand and agree that as a Flying Member I will be expected to undertake scheduled and other tasks in support of flying operations.',
];

/** Declaration 4: one or the other. */
export const medicalChoices = [
  { id: 'licence', text: 'I have no medical condition that would prevent me holding a driving licence to drive a private car.' },
  { id: 'gp', text: 'I will send the club a medical statement from my GP stating that I meet the required medical standards.' },
] as const;

/** Declaration 5. */
export const soloDeclaration =
  'I understand that before flying solo I will have to supply to the Club a medical self declaration, endorsed by my GP unless exempt by BGA Rules, that I comply with DVLA Group 1 medical standards.';

/** For applicants under 18: a parent or guardian agrees. */
export const guardianConsent =
  'I consent to my son/daughter/ward becoming a member of the Club. I hereby accept on his/her behalf the terms and conditions of membership stated above.';

/** "Notes for applicants for flying membership", from the paper form. */
export const notes = [
  'To fly as a pupil/passenger, you must have no medical problem that would prevent you holding a licence to drive a private car. If you have any doubt about that you must provide a statement from your GP to that effect. The club can provide guidance and a form for your GP to complete.',
  'To fly solo you must submit a medical declaration endorsed by your GP that you meet DVLA Group 1 medical standards. The club can provide the necessary form. The medical standards and the form can be seen in Laws and Rules of the BGA.',
  'The Rules of the Club, the Pilots Manual and the Laws and Rules of the BGA can be seen at the club.',
];

export const dataNote = 'All personal data is retained on a secure computer system, is not passed to third parties and is used for club purposes only.';

export const canYouHelp =
  'The club depends to a great extent on skills, expertise and access to discounted services or supplies, provided by its members. If you can and are willing to provide any of these, for the benefit of the club, please enter below details of what you can offer.';

export const heardHint = 'Word of mouth, from a member? “Fly Like a Bird” leaflet? Newspaper (which)? Radio (which)? Trial lesson gift? Evening group? Website? Other?';
