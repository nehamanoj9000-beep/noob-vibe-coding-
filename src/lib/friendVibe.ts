import { ZODIAC_ORDER } from "../data/constants";
import type {
  FriendProfile,
  FriendVibeReading,
  RelationshipTag,
  UserProfile,
  ZodiacSign,
} from "../types";

type ElementType = "Fire" | "Earth" | "Air" | "Water";

const SIGN_ELEMENTS: Record<ZodiacSign, ElementType> = {
  Aries: "Fire",
  Leo: "Fire",
  Sagittarius: "Fire",
  Taurus: "Earth",
  Virgo: "Earth",
  Capricorn: "Earth",
  Gemini: "Air",
  Libra: "Air",
  Aquarius: "Air",
  Cancer: "Water",
  Scorpio: "Water",
  Pisces: "Water",
};

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pick<T>(items: T[], seed: number, salt: number): T {
  const idx = hashSeed(`${seed}:${salt}`) % items.length;
  return items[idx];
}

function elementScore(a: ElementType, b: ElementType): number {
  if (a === b) return 22;
  if (
    (a === "Fire" && b === "Air") ||
    (a === "Air" && b === "Fire") ||
    (a === "Earth" && b === "Water") ||
    (a === "Water" && b === "Earth")
  ) {
    return 25;
  }
  if (
    (a === "Fire" && b === "Water") ||
    (a === "Water" && b === "Fire") ||
    (a === "Air" && b === "Earth") ||
    (a === "Earth" && b === "Air")
  ) {
    return 14;
  }
  return 18;
}

function signDistance(a: ZodiacSign, b: ZodiacSign): number {
  const ia = ZODIAC_ORDER.indexOf(a);
  const ib = ZODIAC_ORDER.indexOf(b);
  const diff = Math.abs(ia - ib);
  return Math.min(diff, 12 - diff);
}

function describeAspect(dist: number): { label: string; bonus: number } {
  switch (dist) {
    case 0:
      return { label: "Conjunction", bonus: 16 };
    case 2:
      return { label: "Sextile", bonus: 15 };
    case 4:
      return { label: "Trine", bonus: 19 };
    case 6:
      return { label: "Opposition", bonus: 13 };
    case 3:
      return { label: "Square", bonus: 10 };
    default:
      return { label: "Quincunx", bonus: 12 };
  }
}

const ARCHETYPES_HIGH = [
  "Telepathic Menaces",
  "Certified Enablers",
  "Same Brain Cell",
  "Chaos Syndicate",
  "Co-Stars",
];

const ARCHETYPES_MID = [
  "Sweet & Spicy",
  "Chaotic Good",
  "Debate Club",
  "Low-Key Obsessed",
  "Wildcard Duo",
];

const ARCHETYPES_SPICY = [
  "Nuclear Side-Eye",
  "Roast Champions",
  "No-Filter Alliance",
  "Mutual Delusion",
];

const TAG_FLAVOR: Record<RelationshipTag, string> = {
  Bestie: "bestie telepathy",
  "Chaos Twin": "double-trouble chaos",
  Crush: "cinematic tension",
  Situationship: "chaotic mixed signals",
  "Work Wife": "secret work-chat alliance",
  Sibling: "roast-and-defend energy",
  Roommate: "midnight kitchen debriefs",
};

export function generateFriendVibeReading(
  me: UserProfile,
  friend: FriendProfile,
  dateKey: string,
  rerollNonce = 0
): FriendVibeReading {
  const myName = me.name.trim() || me.sunSign;
  const friendName = friend.name.trim() || friend.sunSign;

  const mySunEl = SIGN_ELEMENTS[me.sunSign];
  const myMoonEl = SIGN_ELEMENTS[me.moonSign];
  const frSunEl = SIGN_ELEMENTS[friend.sunSign];
  const frMoonEl = SIGN_ELEMENTS[friend.moonSign];

  const sunDist = signDistance(me.sunSign, friend.sunSign);
  const moonDist = signDistance(me.moonSign, friend.moonSign);
  const risingDist = signDistance(me.risingSign, friend.risingSign);

  const sunAspect = describeAspect(sunDist);
  const moonAspect = describeAspect(moonDist);

  const seed = hashSeed(
    `${me.sunSign}|${me.moonSign}|${me.risingSign}|${friend.sunSign}|${friend.moonSign}|${friend.risingSign}|${friend.relationshipTag}|${dateKey}|${rerollNonce}`
  );

  const dailyTransitShift = (seed % 17) - 6;
  const rawVibe =
    34 +
    elementScore(mySunEl, frSunEl) +
    Math.round(elementScore(myMoonEl, frMoonEl) * 0.7) +
    Math.round((sunAspect.bonus + moonAspect.bonus) * 0.65) +
    dailyTransitShift;

  const vibeScore = Math.max(54, Math.min(99, rawVibe));
  const chaosScore = Math.max(
    28,
    Math.min(
      99,
      46 +
        (mySunEl === "Fire" || frSunEl === "Fire" ? 16 : 0) +
        (mySunEl === "Air" || frSunEl === "Air" ? 12 : 0) +
        (sunDist === 3 || sunDist === 6 ? 18 : 6) +
        ((seed >> 3) % 19)
    )
  );
  const telepathyScore = Math.max(
    45,
    Math.min(
      99,
      50 +
        (myMoonEl === frMoonEl ? 22 : 8) +
        (moonDist === 0 || moonDist === 4 ? 15 : 5) +
        ((seed >> 6) % 16)
    )
  );

  const duoArchetype =
    vibeScore >= 84
      ? pick(ARCHETYPES_HIGH, seed, 1)
      : vibeScore >= 70
      ? pick(ARCHETYPES_MID, seed, 2)
      : pick(ARCHETYPES_SPICY, seed, 3);

  // Ultra-crisp, punchy copy — easy to scan in 3 seconds
  const headlines = [
    `Zero adult supervision between you two today.`,
    `Peak ${TAG_FLAVOR[friend.relationshipTag]} — proceed with snacks.`,
    `${me.sunSign} × ${friend.sunSign}: loud, loyal, slightly unhinged.`,
    `Same brain cell, zero impulse control today.`,
    `Certified ${duoArchetype.toLowerCase()} energy right now.`,
  ];

  const readings = [
    `Your ${me.sunSign} Sun and ${friendName}'s ${friend.sunSign} Sun click fast today. One quick text turns into an hour-long debrief.`,
    `Your ${me.moonSign} Moon reads ${friendName} before they finish typing. Great day to link up — terrible day for impulse buys.`,
    `${mySunEl} meets ${frSunEl}: instant banter, 100% loyalty, and at least one diabolical inside joke before tonight.`,
    `${friendName} brings the plot twist; you bring the verdict. Keep plans loose and let the comedy happen.`,
  ];

  const delusions = [
    `"One quick iced coffee" (actually 4 hours).`,
    `Thinking you two should start a podcast.`,
    `Believing nobody noticed that side-eye.`,
    `"One last meme" at 1:30 AM.`,
    `Acting like your joint advice is innocent.`,
  ];

  const whoTexts =
    (seed + risingDist) % 2 === 0
      ? `${myName} texts first; ${friendName} replies in 0.4s.`
      : `${friendName} drops a screenshot; ${myName} enables it immediately.`;

  const hangouts = [
    `Overpriced snacks + people-watching.`,
    `Late-night food run, 35 mins deciding where.`,
    `Couch rot + dramatic playlist.`,
    `Window-shopping stuff you don't need.`,
    `6-minute voice notes back and forth.`,
  ];

  const watchouts = [
    `Don't text that 2024 ex together.`,
    `Double-check recipients before sending screenshots.`,
    `Skip making big plans while over-caffeinated.`,
    `Whoever buys the first treat wins today's debate.`,
  ];

  const excuses = [
    `"${mySunEl} × ${frSunEl} synastry made us do it."`,
    `"Emergency ${me.moonSign}–${friend.moonSign} Moon summit."`,
    `"It wasn't gossip, it was peer-reviewed research."`,
    `"Blame the ${sunAspect.label.toLowerCase()} transit."`,
  ];

  return {
    dateKey,
    vibeScore,
    chaosScore,
    telepathyScore,
    duoArchetype,
    headline: pick(headlines, seed, 4),
    personalizedReading: pick(readings, seed, 5),
    sharedDelusion: pick(delusions, seed, 6),
    whoTextsFirst: whoTexts,
    hangoutVerdict: pick(hangouts, seed, 7),
    watchout: pick(watchouts, seed, 8),
    cosmicExcuse: pick(excuses, seed, 9),
    elementCombo: `${mySunEl} × ${frSunEl}`,
    aspectSummary: `Sun ${sunAspect.label} · Moon ${moonAspect.label}`,
  };
}
