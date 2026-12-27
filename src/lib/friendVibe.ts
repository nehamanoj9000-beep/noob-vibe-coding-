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
      return { label: "Mirror Conjunction (same brain cell)", bonus: 16 };
    case 2:
      return { label: "Sparkly Sextile (effortless banter)", bonus: 15 };
    case 4:
      return { label: "Golden Trine (telepathic flow)", bonus: 19 };
    case 6:
      return { label: "Magnetic Opposition (iconic tension)", bonus: 13 };
    case 3:
      return { label: "Spicy Square (chaotic comedy)", bonus: 10 };
    default:
      return { label: "Wildcard Quincunx (unpredictable plot twist)", bonus: 12 };
  }
}

const ARCHETYPES_HIGH = [
  "Telepathic Menaces",
  "Main Character Co-Stars",
  "Certified Enablers",
  "Unstoppable Chaos Syndicate",
  "Two Halves of One Bad Idea",
  "Cosmic Soul-Sibling Energy",
];

const ARCHETYPES_MID = [
  "Sweet & Spicy Plot Twist",
  "Chaotic Good Alliance",
  "Debate Club Besties",
  "Low-Key Obsessed Duo",
  "Drama-Free (Until 11 PM)",
  "High-Voltage Wildcards",
];

const ARCHETYPES_SPICY = [
  "Nuclear Side-Eye Duo",
  "Frenemies With Benefits (Snacks)",
  "Roast Battle Champions",
  "Unfiltered Truth Bombers",
  "Mutual Delusion Support Group",
];

const TAG_FLAVOR: Record<RelationshipTag, string> = {
  Bestie: "bestie-level telepathy",
  "Chaos Twin": "double-trouble chaos",
  Crush: "unreasonably cinematic tension",
  Situationship: "delightfully confusing mixed signals",
  "Work Wife": "secret Teams-chat alliance",
  Sibling: "lifelong roast-and-defend energy",
  Roommate: "kitchen-counter midnight debrief energy",
};

export function generateFriendVibeReading(
  me: UserProfile,
  friend: FriendProfile,
  dateKey: string,
  rerollNonce = 0
): FriendVibeReading {
  const myName = me.name.trim() || `${me.sunSign} Main`;
  const friendName = friend.name.trim() || `${friend.sunSign} Bestie`;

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

  // Transit jitter keeps daily vibe fresh each day while grounded in chart synastry
  const dailyTransitShift = (seed % 17) - 6; // -6 .. +10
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

  const headlines = [
    `${myName} × ${friendName}: Today's sky is actively funding your ${TAG_FLAVOR[friend.relationshipTag]}.`,
    `Warning: Your ${me.sunSign} Sun + ${friendName}'s ${friend.moonSign} Moon just formed a no-filter alliance.`,
    `Tsuki checked both charts and declared you two "${duoArchetype}" for the next 24 hours.`,
    `${myName}'s ${me.risingSign} Rising just unlocked ${friendName}'s ${friend.sunSign} audacity.`,
    `Zero adult supervision detected between ${myName} and ${friendName} today.`,
  ];

  const readings = [
    `With your ${me.sunSign} Sun linking to ${friendName}'s ${friend.sunSign} Sun via a ${sunAspect.label.toLowerCase()}, today's vibe is loud, weirdly accurate, and dangerously validating. Your ${me.moonSign} Moon senses what ${friendName}'s ${friend.moonSign} Moon is thinking before they even finish typing the three dots. Lean into ${TAG_FLAVOR[friend.relationshipTag]} — just don't make any irreversible haircut or impulse-flight decisions before dinner.`,
    `Today's transits spotlight the bridge between your ${me.moonSign} Moon and ${friendName}'s ${friend.risingSign} Rising. That means one casual "guess what" text between ${myName} and ${friendName} will immediately spiral into a 45-minute voice-note documentary. Your ${mySunEl}-${frSunEl} chemistry is running hot right now, making you the single best hype squad in the galaxy.`,
    `Honestly, Tsuki had to double-check this synastry: ${myName}'s ${me.risingSign} Rising and ${friendName}'s ${friend.moonSign} Moon are practically finishing each other's side-eyes today. Even if you two disagree on the small stuff, your ${moonAspect.label.toLowerCase()} keeps the loyalty locked at 100%. Expect an unhinged inside joke to spawn before midnight.`,
    `Your ${me.sunSign} Sun brings the spark while ${friendName}'s ${friend.sunSign} Sun brings the plot twist. Today's planetary weather turns ordinary errands into a full comedy special whenever you two link up. ${friendName} secretly needs your ${me.moonSign} Moon perspective right now, even if their ${friend.risingSign} Rising pretends they have it all figured out.`,
  ];

  const delusions = [
    `Convincing yourselves you can "just grab one quick iced drink" and NOT turn it into a 4-hour debrief.`,
    `Believing you could easily start a wildly successful podcast together by Friday.`,
    `Thinking nobody noticed the telepathic eye-contact you two just made across the room.`,
    `Assuming you'll both go to bed before midnight after sending "one last meme."`,
    `Acting like your combined ${me.sunSign}/${friend.sunSign} advice isn't slightly diabolical.`,
  ];

  const whoTexts =
    (seed + risingDist) % 2 === 0
      ? `${myName} texts first (your ${me.moonSign} Moon cannot hold onto tea for more than 11 minutes), and ${friendName} replies in 0.4 seconds with ALL CAPS.`
      : `${friendName} texts first with a suspiciously specific screenshot, and ${myName}'s ${me.risingSign} Rising immediately enables the whole situation.`;

  const hangouts = [
    `Overpriced snacks + people-watching + rating strangers' vibes on a 10-point scale.`,
    `Chaotic late-night food run where nobody picks the restaurant until 35 minutes in.`,
    `Cozy couch rot with a dramatic playlist and zero obligations.`,
    `Window-shopping things neither of you needs while pretending you're in a movie montage.`,
    `Voice-note exchange that accidentally exceeds the runtime of a feature film.`,
  ];

  const watchouts = [
    `Don't let ${friendName}'s ${friend.risingSign} Rising talk you into replying to that one person from 2024.`,
    `Watch out for mutual stubbornness around 6 PM — whoever buys the first treat automatically wins the argument.`,
    `Avoid making overly ambitious weekend plans while caffeinated; Tsuki knows you both love cancelling last minute.`,
    `Keep your screenshots double-checked so nobody sends tea to the exact person the tea is about.`,
  ];

  const excuses = [
    `"Sorry we were late, our ${me.moonSign} and ${friend.moonSign} Moons were in an emergency summit."`,
    `"Blame Tsuki — ${mySunEl} + ${frSunEl} synastry legally forbids us from acting normal today."`,
    `"It wasn't impulsive, it was a ${sunAspect.label.split(" ")[1]} transit mandate."`,
    `"We didn't gossip, we conducted peer-reviewed cosmic research."`,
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
    aspectSummary: `Sun: ${sunAspect.label} · Moon: ${moonAspect.label}`,
  };
}
