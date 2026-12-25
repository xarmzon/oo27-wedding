const MINUTE = 60_000;
/** A build takes about two minutes. After this long, something has probably gone wrong. */
const LATE_AFTER = 10 * MINUTE;

export type PublishState = 'building' | 'live' | 'late';

/** The live site knows when its own content was read, so it can tell whether a publish arrived. */
export function publishState(
  startedAt: string,
  liveAt: string | null,
  now = Date.now(),
): PublishState {
  if (liveAt && liveAt >= startedAt) return 'live';
  return now - Date.parse(startedAt) < LATE_AFTER ? 'building' : 'late';
}

/** Changes to these reach guests only after a publish. The keys are entities in the audit log. */
export const changeAreas = {
  story_milestone: 'Our story',
  memory: 'Memory vault',
  moment: 'Moments',
  squad_member: 'Squad',
  faq: 'Questions',
  travel_tab: 'Travel',
  travel_item: 'Travel',
  colour: 'Colours of the day',
  love_note: 'Love-note jar',
  quiz_question: 'Quiz',
  likely_question: 'More likely',
  prediction: 'Predictions',
  puzzle_image: 'Photo puzzle',
  aso_package: 'Aso-ebi packages',
  setting: 'Settings',
} as const;

export const settingNames: Record<string, string> = {
  weddingDateTime: 'Wedding date',
  city: 'City',
  venue: 'Venue',
  venueVisible: 'Showing the venue',
  invitationReleased: 'Invitation',
  liveStreamOpensAt: 'Live-stream time',
  guestUploadsOpenAt: 'Guest photos time',
  bank: 'Gift account',
  signup: 'Sign-up choices',
  asoEbiDeadline: 'Aso-ebi deadline',
  seo: 'Page title, description and picture',
  shareText: 'Share message',
  secretMessage: 'Secret message',
  storyQuote: 'Story quote',
  storyVisible: 'Showing our story',
  memoriesVisible: 'Showing the memory vault',
  momentsVisible: 'Showing the moments',
  squadVisible: 'Showing the squad',
  faqVisible: 'Showing the questions',
  travelVisible: 'Showing the travel guide',
  coloursVisible: 'Showing the colours of the day',
  notesVisible: 'Showing the love-note jar',
  quiz: 'Questions per game',
  heroPhoto: 'Main photo',
  moderation: 'Approving wishes and songs',
  asoEbiMessage: 'Payment message',
  goingCountOffset: 'Extra people to count',
  liveStreamUrl: 'Live-stream link',
};
