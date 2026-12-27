import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ZodiacName =
  | "Aries"
  | "Taurus"
  | "Gemini"
  | "Cancer"
  | "Leo"
  | "Virgo"
  | "Libra"
  | "Scorpio"
  | "Sagittarius"
  | "Capricorn"
  | "Aquarius"
  | "Pisces";

const ZODIAC_ORDER: ZodiacName[] = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

interface SignMeta {
  index: number;
  element: "Fire" | "Earth" | "Air" | "Water";
  modality: "Cardinal" | "Fixed" | "Mutable";
  ruler: string;
  strength: string;
  shadow: string;
  adviceFocus: string;
}

const SIGN_META: Record<ZodiacName, SignMeta> = {
  Aries: {
    index: 0,
    element: "Fire",
    modality: "Cardinal",
    ruler: "Mars",
    strength: "fearless momentum, decisive courage, and electric initiative",
    shadow: "impatient snap decisions and picking fights out of boredom",
    adviceFocus: "channeling your drive into one high-impact move instead of five impulsive scraps",
  },
  Taurus: {
    index: 1,
    element: "Earth",
    modality: "Fixed",
    ruler: "Venus",
    strength: "unshakeable grit, sensual taste, and rock-solid reliability",
    shadow: "stubbornly digging in your heels and comfort-spending",
    adviceFocus: "leaning into steady progress while staying open to one overdue pivot",
  },
  Gemini: {
    index: 2,
    element: "Air",
    modality: "Mutable",
    ruler: "Mercury",
    strength: "razor-fast wit, social adaptability, and brilliant pattern-spotting",
    shadow: "scattered focus and 47 open mental tabs",
    adviceFocus: "closing the loop on one great idea before jumping to the next shiny thing",
  },
  Cancer: {
    index: 3,
    element: "Water",
    modality: "Cardinal",
    ruler: "Moon",
    strength: "psychic emotional intuition, fierce loyalty, and magnetic warmth",
    shadow: "retreating into your shell or hinting instead of speaking plainly",
    adviceFocus: "trusting your gut read while stating one boundary cleanly out loud",
  },
  Leo: {
    index: 4,
    element: "Fire",
    modality: "Fixed",
    ruler: "Sun",
    strength: "natural star power, huge generosity, and bold creative leadership",
    shadow: "pride-driven sensitivity and keeping quiet score of applause",
    adviceFocus: "owning your spotlight generously without letting ego steer the wheel",
  },
  Virgo: {
    index: 5,
    element: "Earth",
    modality: "Mutable",
    ruler: "Mercury",
    strength: "surgical clarity, high craftsmanship, and clutch problem-solving",
    shadow: "perfectionist overthinking and micromanaging people you care about",
    adviceFocus: "shipping strong work at 85% instead of torturing yourself over tiny tweaks",
  },
  Libra: {
    index: 6,
    element: "Air",
    modality: "Cardinal",
    ruler: "Venus",
    strength: "effortless charm, diplomatic intelligence, and killer aesthetic taste",
    shadow: "indecision and saying yes when you actually mean no",
    adviceFocus: "making one clean call in two minutes without polling three group chats",
  },
  Scorpio: {
    index: 7,
    element: "Water",
    modality: "Fixed",
    ruler: "Pluto",
    strength: "x-ray emotional depth, fierce resilience, and unstoppable focus",
    shadow: "over-investigating motives and holding grudges like collector's items",
    adviceFocus: "using your sharp intuition to build trust instead of running secret loyalty tests",
  },
  Sagittarius: {
    index: 8,
    element: "Fire",
    modality: "Mutable",
    ruler: "Jupiter",
    strength: "infectious optimism, big-picture vision, and fearless honesty",
    shadow: "dodging boring logistics and foot-in-mouth bluntness",
    adviceFocus: "knocking out one mundane responsibility so your freedom stays clean",
  },
  Capricorn: {
    index: 9,
    element: "Earth",
    modality: "Cardinal",
    ruler: "Saturn",
    strength: "executive discipline, dark dry wit, and long-game mastery",
    shadow: "workaholic emotional armor and treating rest like a crime",
    adviceFocus: "celebrating what you've already built and taking 30 guilt-free minutes off",
  },
  Aquarius: {
    index: 10,
    element: "Air",
    modality: "Fixed",
    ruler: "Uranus",
    strength: "original genius, cool objectivity, and zero-herd-mentality vision",
    shadow: "intellectualizing feelings to dodge real vulnerability",
    adviceFocus: "pairing your sharp ideas with one genuinely warm human check-in",
  },
  Pisces: {
    index: 11,
    element: "Water",
    modality: "Mutable",
    ruler: "Neptune",
    strength: "creative magic, deep empathy, and uncanny artistic instincts",
    shadow: "rose-tinted escapism and dodging practical deadlines",
    adviceFocus: "grounding your creative flow with one concrete calendar or budget check",
  },
};

const ZODIAC_SIGNS = new Set<string>(Object.keys(SIGN_META));

const VIBE_ART_KEYS = [
  "villain_throne",
  "chaotic_coffee",
  "burning_bridge",
  "delulu_clouds",
  "midnight_spiral",
  "unbothered_ufo",
  "money_magnet",
  "spotlight_stage",
  "cozy_recharge",
  "rocket_launch",
  "wizard_desk",
  "storm_surfer",
] as const;

const VIBE_ART_DESCRIPTIONS: Record<(typeof VIBE_ART_KEYS)[number], string> = {
  villain_throne: "owning the room, commanding power, taking charge, bold leadership",
  chaotic_coffee: "fast busy grind, caffeinated hustle, juggling tasks at high speed",
  burning_bridge: "sharp boundaries, cutting off nonsense, saying no without guilt",
  delulu_clouds: "dreamy romance, crushing hard, soft imagination, creative daydreaming",
  midnight_spiral: "deep late-night clarity, overthinking turning into an honest realization",
  unbothered_ufo: "peacefully detached, dodging drama, protecting your calm",
  money_magnet: "career luck, payday wins, negotiation leverage, financial opportunity",
  spotlight_stage: "social magnetism, flirting, party energy, everyone noticing you",
  cozy_recharge: "rest, comfort food, unplugging, healing your nervous system, slow pace",
  rocket_launch: "bold risks, fresh starts, impulsive leaps, travel or big momentum",
  wizard_desk: "brainy breakthroughs, studying, building, clever problem-solving",
  storm_surfer: "riding stressful/tense transits smoothly, turning pressure into badass flow",
};

const VIBE_ART_SET = new Set<string>(VIBE_ART_KEYS);
const recentVibeArts: string[] = [];

function recordRecentVibeArt(key: string): void {
  const idx = recentVibeArts.indexOf(key);
  if (idx !== -1) recentVibeArts.splice(idx, 1);
  recentVibeArts.unshift(key);
  if (recentVibeArts.length > 5) {
    recentVibeArts.length = 5;
  }
}

const FOCUS_LENSES = [
  "career momentum, ambition, and smart moves",
  "money, taste, and resource strategy",
  "friendships, communication, and social energy",
  "creative breakthroughs and finishing what matters",
  "confidence, boundaries, and personal power",
  "mental clarity, rest, and nervous-system balance",
  "public reputation vs. private peace",
  "timing, luck, and spotting real opportunities",
  "honest conversations and cutting through nonsense",
  "self-respect, independence, and asking for backup",
];

const CELEBRITY_POOLS = [
  "Bollywood, Tollywood, or Indian cinema icon (real actor/director OR unforgettable movie character)",
  "90s or 2000s comedy/sitcom TV character (e.g. sharp workplace, mockumentary, or chaotic roommate comedy)",
  "Classical composer, jazz legend, or eccentric real-world musician from outside the US",
  "Sci-fi cinema or cyberpunk character (space opera, dystopian film, or classic sci-fi TV)",
  "K-drama, Korean cinema, or East Asian real-world pop/film trailblazer",
  "Greek, Norse, Hindu, Japanese, or Egyptian mythological deity or trickster",
  "Eccentric real-world chef, fashion designer, architect, or art-world icon",
  "Animated film character (Studio Ghibli, Pixar, DreamWorks, or stop-motion — skip overused leads)",
  "Real-world chess grandmaster, F1 driver, Olympic rebel, or legendary athlete",
  "Gothic, detective, or classic 19th-century literature character",
  "Real-world historical monarch, general, diplomat, or political firebrand (Africa, Asia, Europe, or Americas)",
  "Iconic video game character, rogue, or unforgettable boss/rival",
  "Latin American real-world musician, painter, filmmaker, poet, or iconic telenovela/film character",
  "British or European crime, mystery, or period-drama TV character",
  "Sharp real-world stand-up comedian, satirist, or talk-show icon",
  "80s, 90s, or 2000s rockstar, pop provocateur, or hip-hop legend",
  "Cult-favorite anime supporting character, mentor, or wild rival (NOT the #1 overused anime protagonist)",
  "Renaissance, Baroque, Surrealist, or Pop Art painter/sculptor",
  "Morally grey heist movie, thriller, or neo-noir character",
  "Real-world eccentric scientist, mathematician, explorer, or astronaut",
  "African or Caribbean music legend, filmmaker, writer, or historical leader",
  "80s or 90s cult-classic movie character",
  "French, Italian, Spanish, or Nordic auteur filmmaker or film character",
  "High-fantasy novel, comic book, or tabletop/RPG character",
  "Real-world business maverick, tech pioneer, or infamous media mogul",
  "Pre-1970s Golden Age Hollywood, Bollywood, or world-cinema star",
  "Unforgettable cartoon or adult-animation character",
  "Real-world philosopher, playwright, or sharp-tongued historical writer",
  "Prestige drama TV antihero, fixer, or scheming strategist",
  "Middle Eastern, Persian, or Mediterranean poet, polymath, or historical legend",
  "Horror, supernatural, or dark-comedy movie character",
  "Modern indie film, Broadway musical, or theater icon (real or fictional)",
];

const OVERUSED_CELEB_TWINS = [
  "Satoru Gojo",
  "Gojo Satoru",
  "Levi Ackerman",
  "Fleabag",
  "Frida Kahlo",
  "Lelouch vi Britannia",
  "Lelouch Lamperouge",
  "L",
  "L Lawliet",
  "Hermione Granger",
  "Dolly Parton",
  "Howl Pendragon",
  "Walter White",
  "Cleopatra",
  "Salvador Dalí",
  "Nikola Tesla",
  "Napoleon Bonaparte",
  "Yor Forger",
];

const recentCelebTwins: string[] = [];

function recordRecentCelebTwin(name: string): void {
  const cleaned = name.trim();
  if (!cleaned) return;
  const idx = recentCelebTwins.findIndex(
    (item) => item.toLowerCase() === cleaned.toLowerCase()
  );
  if (idx !== -1) recentCelebTwins.splice(idx, 1);
  recentCelebTwins.unshift(cleaned);
  if (recentCelebTwins.length > 40) {
    recentCelebTwins.length = 40;
  }
}

const MUSIC_GENRE_LANES = [
  "70s or 80s funk, disco, or glam rock classic",
  "90s alternative rock, trip-hop, or R&B staple",
  "2000s pop, hip-hop, or electro-groove banger",
  "2010s or 2020s indie pop, synthpop, or alt-R&B track",
  "classic rock, post-punk, or new wave anthem",
  "smooth neo-soul, jazz-rap, or groove-heavy track",
  "upbeat electronic, French house, or nu-disco gem",
  "global crossover hit (Latin, K-pop, Afrobeats, city pop, or French pop)",
];

const FALLBACK_GIF_QUERIES = [
  "smug smile",
  "cheers celebration",
  "side eye",
  "nodding yes",
];

const FALLBACK_SONGS = [
  { title: "Smooth Operator", artist: "Sade", youtubeId: "4TYv2PhG89A" },
  { title: "Psycho Killer", artist: "Talking Heads", youtubeId: "eauZzwt8Ci8" },
  { title: "Redbone", artist: "Childish Gambino", youtubeId: "nxuzYWcY2O0" },
  { title: "Feel Good Inc.", artist: "Gorillaz", youtubeId: "HyHNuVaZJ-k" },
];

const DEG_TO_RAD = Math.PI / 180;

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function lonToZodiac(lon: number): { sign: ZodiacName; degree: number } {
  const n = normalizeDeg(lon);
  const idx = Math.floor(n / 30) % 12;
  return { sign: ZODIAC_ORDER[idx], degree: Math.round(n % 30) };
}

function getJulianDay(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt =
    Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)
      ? new Date(Date.UTC(y, m - 1, d, 12, 0, 0))
      : new Date();
  return dt.getTime() / 86400000 + 2440587.5;
}

function calcSunLon(jd: number): number {
  const t = (jd - 2451545) / 36525;
  const meanLon = normalizeDeg(280.46646 + 36000.76983 * t);
  const m = normalizeDeg(357.52911 + 35999.05029 * t) * DEG_TO_RAD;
  const eq = 1.9146 * Math.sin(m) + 0.02 * Math.sin(2 * m);
  return normalizeDeg(meanLon + eq);
}

function calcMoonLon(jd: number): number {
  const t = (jd - 2451545) / 36525;
  const lp = normalizeDeg(218.3165 + 481267.8813 * t);
  const d = normalizeDeg(297.8502 + 445267.1115 * t) * DEG_TO_RAD;
  const m = normalizeDeg(357.5291 + 35999.0503 * t) * DEG_TO_RAD;
  const mp = normalizeDeg(134.9634 + 477198.8676 * t) * DEG_TO_RAD;
  const sum =
    6.2888 * Math.sin(mp) +
    1.274 * Math.sin(2 * d - mp) +
    0.6583 * Math.sin(2 * d) +
    0.2136 * Math.sin(2 * mp) -
    0.1851 * Math.sin(m);
  return normalizeDeg(lp + sum);
}

// Low-precision geocentric planetary longitudes (accurate within ~1-2° for real-time sign & aspect transits)
function calcPlanetLon(
  jd: number,
  L0: number,
  rate: number,
  w: number,
  e: number,
  a: number
): number {
  const d = jd - 2451545;
  const earthL = normalizeDeg(100.466 + 0.9856474 * d);
  const earthM = normalizeDeg(357.529 + 0.9856003 * d) * DEG_TO_RAD;
  const earthLon = normalizeDeg(earthL + 1.915 * Math.sin(earthM)) * DEG_TO_RAD;
  const earthR = 1.0 - 0.0167 * Math.cos(earthM);

  const pL = normalizeDeg(L0 + rate * d);
  const pM = normalizeDeg(pL - w) * DEG_TO_RAD;
  const pLon =
    normalizeDeg(pL + (2 * e * (180 / Math.PI)) * Math.sin(pM)) * DEG_TO_RAD;
  const pR = a * (1 - e * Math.cos(pM));

  const x = pR * Math.cos(pLon) - earthR * Math.cos(earthLon);
  const y = pR * Math.sin(pLon) - earthR * Math.sin(earthLon);
  return normalizeDeg((Math.atan2(y, x) * 180) / Math.PI);
}

interface TransitReport {
  sun: { sign: ZodiacName; degree: number };
  moon: { sign: ZodiacName; degree: number; phase: string };
  mercury: { sign: ZodiacName; degree: number };
  venus: { sign: ZodiacName; degree: number };
  mars: { sign: ZodiacName; degree: number };
  jupiter: { sign: ZodiacName; degree: number };
  saturn: { sign: ZodiacName; degree: number };
  positiveAspects: string[];
  tenseAspects: string[];
  overallMood: string;
  alignmentScore: number;
  shortHeader: string;
}

function getMoonPhaseName(sunLon: number, moonLon: number): string {
  const diff = normalizeDeg(moonLon - sunLon);
  if (diff < 22.5 || diff >= 337.5) return "New Moon";
  if (diff < 67.5) return "Waxing Crescent";
  if (diff < 112.5) return "First Quarter Moon";
  if (diff < 157.5) return "Waxing Gibbous";
  if (diff < 202.5) return "Full Moon";
  if (diff < 247.5) return "Waning Gibbous";
  if (diff < 292.5) return "Last Quarter Moon";
  return "Waning Crescent";
}

function computeTodayTransits(
  todayKey: string,
  natalSun: ZodiacName,
  natalMoon: ZodiacName,
  natalRising: ZodiacName
): TransitReport {
  const jd = getJulianDay(todayKey);
  const sunLon = calcSunLon(jd);
  const moonLon = calcMoonLon(jd);
  const mercuryLon = calcPlanetLon(jd, 252.251, 4.09233445, 77.456, 0.2056, 0.3871);
  const venusLon = calcPlanetLon(jd, 181.98, 1.60213034, 131.533, 0.0068, 0.7233);
  const marsLon = calcPlanetLon(jd, 355.433, 0.52403295, 336.041, 0.0934, 1.5237);
  const jupiterLon = calcPlanetLon(jd, 34.351, 0.08309121, 14.331, 0.0485, 5.2026);
  const saturnLon = calcPlanetLon(jd, 50.077, 0.03345965, 93.057, 0.0555, 9.5549);

  const sun = lonToZodiac(sunLon);
  const moon = { ...lonToZodiac(moonLon), phase: getMoonPhaseName(sunLon, moonLon) };
  const mercury = lonToZodiac(mercuryLon);
  const venus = lonToZodiac(venusLon);
  const mars = lonToZodiac(marsLon);
  const jupiter = lonToZodiac(jupiterLon);
  const saturn = lonToZodiac(saturnLon);

  const positiveAspects: string[] = [];
  const tenseAspects: string[] = [];

  const checkAspect = (
    tName: string,
    tSign: ZodiacName,
    nName: string,
    nSign: ZodiacName,
    benefic = false
  ) => {
    const diff = Math.abs(SIGN_META[tSign].index - SIGN_META[nSign].index);
    const dist = Math.min(diff, 12 - diff);
    if (dist === 0) {
      if (tName === "Mars" || tName === "Saturn") {
        tenseAspects.push(`Transit ${tName} in ${tSign} conjunct your ${nName} (high heat / pressure to act wisely)`);
      } else {
        positiveAspects.push(`Transit ${tName} in ${tSign} conjunct your ${nName} (spotlight boost & direct momentum)`);
      }
    } else if (dist === 4) {
      positiveAspects.push(`Transit ${tName} in ${tSign} trine your ${nName} (${benefic ? "lucky effortless flow" : "smooth green-light harmony"})`);
    } else if (dist === 2) {
      positiveAspects.push(`Transit ${tName} in ${tSign} sextile your ${nName} (helpful opening & easy win)`);
    } else if (dist === 3) {
      tenseAspects.push(`Transit ${tName} in ${tSign} square your ${nName} (friction testing patience or boundaries)`);
    } else if (dist === 6) {
      tenseAspects.push(`Transit ${tName} in ${tSign} opposite your ${nName} (push-pull tension needing balance)`);
    }
  };

  checkAspect("Sun", sun.sign, "Natal Sun", natalSun);
  checkAspect("Moon", moon.sign, "Natal Moon", natalMoon);
  checkAspect("Moon", moon.sign, "Natal Rising", natalRising);
  checkAspect("Venus", venus.sign, "Natal Sun", natalSun, true);
  checkAspect("Venus", venus.sign, "Natal Moon", natalMoon, true);
  checkAspect("Jupiter", jupiter.sign, "Natal Sun", natalSun, true);
  checkAspect("Jupiter", jupiter.sign, "Natal Rising", natalRising, true);
  checkAspect("Mars", mars.sign, "Natal Sun", natalSun);
  checkAspect("Mars", mars.sign, "Natal Moon", natalMoon);
  checkAspect("Saturn", saturn.sign, "Natal Rising", natalRising);

  if (positiveAspects.length === 0) {
    positiveAspects.push(
      `Transit Venus in ${venus.sign} & ${moon.phase} in ${moon.sign} give steady background charm and clear instincts`
    );
  }
  if (tenseAspects.length === 0) {
    tenseAspects.push(
      `Transit Mars in ${mars.sign} adds minor impatience if you rush details`
    );
  }

  const posCount = positiveAspects.length;
  const tenseCount = tenseAspects.length;
  const alignmentScore = Math.min(
    96,
    Math.max(42, Math.round(62 + posCount * 8 - tenseCount * 6))
  );

  let overallMood = "BALANCED MIX (real openings + one clear watch-out)";
  if (posCount >= tenseCount + 2) {
    overallMood = "STRONG GREEN-LIGHT DAY (genuinely lucky, smooth, and favorable transits — celebrate the wins!)";
  } else if (posCount > tenseCount) {
    overallMood = "MOSTLY FAVORABLE DAY (solid tailwinds with minor friction to sidestep)";
  } else if (tenseCount >= posCount + 2) {
    overallMood = "SPICY HIGH-FRICTION DAY (real astrological tension — stay sharp, plus leverage your core strength)";
  }

  const shortHeader = `${moon.phase} in ${moon.sign} · Sun in ${sun.sign} · Venus in ${venus.sign}`;

  return {
    sun,
    moon,
    mercury,
    venus,
    mars,
    jupiter,
    saturn,
    positiveAspects: positiveAspects.slice(0, 3),
    tenseAspects: tenseAspects.slice(0, 3),
    overallMood,
    alignmentScore,
    shortHeader,
  };
}

const VOICE_AND_OBJECTIVITY_RULES = [
  'VOICE: You are "Tsuki" — hilariously unhinged, blunt, and laugh-out-loud funny. Curse words (shit, fuck, damn, ass, hell, bullshit, badass, goddamn) are welcome for punch — never slurs or hate.',
  "OBJECTIVE REAL-TIME ASTROLOGY: Read the ACTUAL transits provided. Be honest about BOTH positives/wins AND watch-outs. If transits are great, celebrate their luck; if tense, call it out straight.",
  "PLAIN ENGLISH & CRISP (CRITICAL): Users skim in 3 seconds. ZERO vague horoscope fluff or abstract metaphors ('channel your energy', 'cosmic dance', 'align your spirit', 'embrace your journey', 'natural charm upgrade'). Translate astrology into crystal-clear everyday life (work, texts, money, sleep, boundaries, dating) so the gist hits instantly.",
  "SHORT & PUNCHY: Cut filler words ruthlessly. Short sentences only. Never list 'Your X sun, Y moon, Z rising'.",
].join("\n");

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getAspectBetween(signA: ZodiacName, signB: ZodiacName): string {
  const diff = Math.abs(SIGN_META[signA].index - SIGN_META[signB].index);
  const dist = Math.min(diff, 12 - diff);
  switch (dist) {
    case 0:
      return "Conjunction (fused focus and double intensity)";
    case 1:
      return "Semisextile (two contrasting gears that keep life interesting)";
    case 2:
      return "Sextile (smooth creative synergy between drive and instinct)";
    case 3:
      return "Square (dynamic tension pushing growth between ego and feelings)";
    case 4:
      return "Trine (natural ease and effortless alignment)";
    case 5:
      return "Quincunx (unexpected quirky contrast between goals and comfort)";
    case 6:
    default:
      return "Opposition (magnetic polarity balancing two opposite superpowers)";
  }
}

function getBirthTimeArchetype(birthTime: string): string {
  const hour = Number((birthTime || "12:00").split(":")[0]);
  if (!Number.isFinite(hour)) return "midday arrival";
  if (hour < 5) return "late-night / witching-hour arrival";
  if (hour < 9) return "early-morning arrival";
  if (hour < 14) return "high-noon arrival";
  if (hour < 19) return "golden-hour arrival";
  return "after-dark arrival";
}

interface ChartDossier {
  summaryBlock: string;
  transits: TransitReport;
  focusLens: string;
  celebPool: string;
  musicLane: string;
  seedHash: number;
}

function buildChartDossier(params: {
  name?: unknown;
  birthDate?: unknown;
  birthTime?: unknown;
  birthPlace?: unknown;
  sunSign: ZodiacName;
  moonSign: ZodiacName;
  risingSign: ZodiacName;
  sunDegree?: unknown;
  moonDegree?: unknown;
  risingDegree?: unknown;
  todayKey: string;
  isReroll?: boolean;
}): ChartDossier {
  const safeName =
    typeof params.name === "string" && params.name.trim()
      ? params.name.trim().slice(0, 40)
      : "";
  const safeBirthDate =
    typeof params.birthDate === "string" ? params.birthDate.trim().slice(0, 20) : "";
  const safeBirthTime =
    typeof params.birthTime === "string" ? params.birthTime.trim().slice(0, 10) : "";
  const safeBirthPlace =
    typeof params.birthPlace === "string"
      ? params.birthPlace.trim().slice(0, 80)
      : "";
  const shortCity = safeBirthPlace ? safeBirthPlace.split(",")[0].trim() : "";

  const sun = SIGN_META[params.sunSign];
  const moon = SIGN_META[params.moonSign];
  const rising = SIGN_META[params.risingSign];

  const transits = computeTodayTransits(
    params.todayKey,
    params.sunSign,
    params.moonSign,
    params.risingSign
  );

  const elemCounts: Record<string, number> = {
    Fire: 0,
    Earth: 0,
    Air: 0,
    Water: 0,
  };
  elemCounts[sun.element] += 1;
  elemCounts[moon.element] += 1;
  elemCounts[rising.element] += 1;

  const presentElems = Object.entries(elemCounts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([el, count]) => `${el} (${count})`)
    .join(", ");
  const missingElems = Object.entries(elemCounts)
    .filter(([, count]) => count === 0)
    .map(([el]) => el)
    .join(" & ");

  const seedInput = [
    safeName,
    safeBirthDate,
    safeBirthTime,
    safeBirthPlace,
    params.sunSign,
    params.moonSign,
    params.risingSign,
    params.todayKey,
    params.isReroll ? String(Date.now()) : "daily",
  ].join("|");
  const seedHash = hashString(seedInput);

  const focusLens = FOCUS_LENSES[seedHash % FOCUS_LENSES.length];
  const celebPool = CELEBRITY_POOLS[(seedHash >> 3) % CELEBRITY_POOLS.length];
  const musicLane = MUSIC_GENRE_LANES[(seedHash >> 6) % MUSIC_GENRE_LANES.length];

  const lines = [
    safeName ? `Person: ${safeName}` : "Person: User",
    safeBirthDate || safeBirthTime || shortCity
      ? `Birth Context: ${[
          safeBirthDate || null,
          safeBirthTime
            ? `${safeBirthTime} (${getBirthTimeArchetype(safeBirthTime)})`
            : null,
          shortCity ? `born in ${safeBirthPlace}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}`
      : null,
    `Natal Big Three: ${params.sunSign} Sun | ${params.moonSign} Moon | ${params.risingSign} Rising (Chart Ruler: ${rising.ruler})`,
    `Elemental Mix: ${presentElems} | Missing: ${missingElems || "None"}`,
    `Natal Sun-Moon Aspect: ${getAspectBetween(params.sunSign, params.moonSign)}`,
    `Natal Strengths: ${sun.strength}; ${moon.strength}; ${rising.strength}`,
    `Natal Watch-Outs: ${sun.shadow}; ${moon.shadow}; ${rising.shadow}`,
    `REAL-TIME SKY TODAY (${params.todayKey}): Sun in ${transits.sun.sign} ${transits.sun.degree}°, ${transits.moon.phase} in ${transits.moon.sign} ${transits.moon.degree}°, Mercury in ${transits.mercury.sign}, Venus in ${transits.venus.sign}, Mars in ${transits.mars.sign}, Jupiter in ${transits.jupiter.sign}, Saturn in ${transits.saturn.sign}.`,
    `TODAY'S OBJECTIVE ASTROLOGICAL WEATHER: ${transits.overallMood} (Alignment Score: ${transits.alignmentScore}/100)`,
    `ACTIVE POSITIVE TRANSITS TODAY: ${transits.positiveAspects.join(" | ")}`,
    `ACTIVE TENSE TRANSITS TODAY: ${transits.tenseAspects.join(" | ")}`,
  ].filter(Boolean);

  return {
    summaryBlock: lines.join("\n"),
    transits,
    focusLens,
    celebPool,
    musicLane,
    seedHash,
  };
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function sanitizeGifQuery(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 4)
    .join(" ");
}

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Check your Settings > Secrets panel."
    );
  }
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedAiClient;
}

const FAST_MODEL = "gemini-3.5-flash-lite";

interface GiphySearchResponse {
  data?: Array<{
    title?: string;
    images?: {
      fixed_height?: { url?: string };
      downsized_medium?: { url?: string };
      original?: { url?: string };
    };
  }>;
}

async function queryGiphyOnce(
  giphyKey: string,
  q: string,
  seed: number
): Promise<{ url: string; title: string } | null> {
  const cleaned = sanitizeGifQuery(q);
  if (!cleaned) return null;

  try {
    const url = new URL("https://api.giphy.com/v1/gifs/search");
    url.searchParams.set("api_key", giphyKey);
    url.searchParams.set("q", cleaned);
    url.searchParams.set("limit", "10");
    url.searchParams.set("rating", "pg-13");

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as GiphySearchResponse;
    const validItems = (json.data ?? [])
      .map((item) => {
        const gifUrl =
          item?.images?.fixed_height?.url ||
          item?.images?.downsized_medium?.url ||
          item?.images?.original?.url;
        return gifUrl
          ? { url: gifUrl, title: item?.title?.trim() || cleaned }
          : null;
      })
      .filter((item): item is { url: string; title: string } => Boolean(item));

    if (validItems.length === 0) return null;
    const pool = validItems.slice(0, Math.min(6, validItems.length));
    return pool[seed % pool.length];
  } catch {
    return null;
  }
}

async function fetchReliableGiphy(
  query: string,
  seed = 0
): Promise<{ url: string; title: string } | null> {
  const giphyKey = process.env.GIPHY_API_KEY?.trim();
  if (!giphyKey) return null;

  const primary = await queryGiphyOnce(giphyKey, query, seed);
  if (primary) return primary;

  for (let i = 0; i < FALLBACK_GIF_QUERIES.length; i += 1) {
    const fallbackQuery =
      FALLBACK_GIF_QUERIES[(seed + i) % FALLBACK_GIF_QUERIES.length];
    const hit = await queryGiphyOnce(giphyKey, fallbackQuery, seed + i);
    if (hit) return hit;
  }

  return null;
}

interface ItunesSearchResult {
  results?: Array<{
    trackName?: string;
    artistName?: string;
    previewUrl?: string;
    artworkUrl100?: string;
    trackViewUrl?: string;
  }>;
}

async function queryItunesMeta(term: string): Promise<{
  trackName: string;
  artistName: string;
  previewUrl: string | null;
  artworkUrl: string | null;
  trackViewUrl: string | null;
} | null> {
  const cleaned = term.trim();
  if (!cleaned) return null;

  try {
    const url = new URL("https://itunes.apple.com/search");
    url.searchParams.set("term", cleaned);
    url.searchParams.set("media", "music");
    url.searchParams.set("entity", "song");
    url.searchParams.set("limit", "10");

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as ItunesSearchResult;
    const list = json.results ?? [];
    if (list.length === 0) return null;

    const isKnockoff = (
      item: NonNullable<ItunesSearchResult["results"]>[number]
    ) => {
      const combined = `${item.trackName ?? ""} ${item.artistName ?? ""}`.toLowerCase();
      return (
        combined.includes("karaoke") ||
        combined.includes("originally performed") ||
        combined.includes("backing track") ||
        combined.includes("tribute") ||
        combined.includes("lullaby") ||
        combined.includes("instrumental")
      );
    };

    const hit = list.find((item) => !isKnockoff(item)) ?? list[0];
    if (!hit) return null;

    const artworkUrl = hit.artworkUrl100
      ? hit.artworkUrl100.replace("100x100bb", "300x300bb")
      : null;

    return {
      trackName: hit.trackName?.trim() || cleaned,
      artistName: hit.artistName?.trim() || "Unknown Artist",
      previewUrl: hit.previewUrl ?? null,
      artworkUrl,
      trackViewUrl: hit.trackViewUrl ?? null,
    };
  } catch {
    return null;
  }
}

async function findEmbeddableYoutubeVideo(
  query: string
): Promise<string | null> {
  const cleaned = query.trim();
  if (!cleaned) return null;

  try {
    const searchUrl =
      "https://www.youtube.com/results?search_query=" +
      encodeURIComponent(`${cleaned} official audio`);
    const res = await fetch(searchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;

    const html = await res.text();
    const ids = [
      ...new Set(
        [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((m) => m[1])
      ),
    ].slice(0, 6);

    for (const id of ids) {
      try {
        const oe = await fetch(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`,
          { signal: AbortSignal.timeout(2000) }
        );
        if (oe.ok) {
          return id;
        }
      } catch {
        // Try next candidate
      }
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !["the", "of", "and", "in", "from", "fictional", "real", "character"].includes(w));
}

function isValidPortraitImage(url: string | null | undefined): url is string {
  if (!url) return false;
  const lower = url.toLowerCase();
  const badFragments = [
    ".svg",
    "flag_of",
    "coat_of_arms",
    "logo",
    "wordmark",
    "titlecard",
    "title_card",
    "intertitle",
    "opening_title",
    "map_of",
    "manga_volume",
    "vol._",
    "volume_1",
    "book_cover",
    "dvd_cover",
    "box_art",
    "soundtrack",
    "symbol",
    "question_book",
    "nuvola",
    "disambig",
    "default.jpg",
    "placeholder",
  ];
  return !badFragments.some((frag) => lower.includes(frag));
}

function isMatchingWikiPage(params: {
  pageTitle: string;
  description: string;
  name: string;
  entityType: "REAL" | "FICTIONAL";
}): boolean {
  const titleLower = params.pageTitle.toLowerCase();
  const descLower = params.description.toLowerCase();

  if (descLower.includes("disambiguation") || titleLower.includes("(disambiguation)")) {
    return false;
  }
  if (titleLower.startsWith("list of ")) {
    return false;
  }

  const nameTokens = normalizeTokens(params.name);
  const titleTokens = normalizeTokens(params.pageTitle);

  // For single-letter names like "L", require fictional context in title or description
  if (params.name.trim().length <= 2) {
    return (
      descLower.includes("character") ||
      descLower.includes("fictional") ||
      titleLower.includes("(")
    );
  }

  const hasNameOverlap = nameTokens.some((tok) => titleTokens.includes(tok));
  if (!hasNameOverlap) return false;

  if (params.entityType === "FICTIONAL") {
    // Reject generic franchise/series/novel pages unless the page IS named after the character (e.g. Fleabag, Hamlet, Dracula)
    const isFranchisePage =
      /\b(manga series|anime television|television series|film series|video game series|franchise|novel series|comic book series)\b/.test(
        descLower
      );
    const exactTitleMatch =
      titleLower.replace(/\s*\(.*?\)\s*/g, "").trim() ===
      params.name.toLowerCase().trim();
    if (isFranchisePage && !exactTitleMatch) {
      return false;
    }
  }

  return true;
}

interface MediaWikiQueryResponse {
  query?: {
    pages?: Record<
      string,
      {
        index?: number;
        title?: string;
        description?: string;
        thumbnail?: { source?: string };
        fullurl?: string;
        missing?: string;
      }
    >;
  };
}

async function fetchWikiPagePortrait(params: {
  title: string;
  name: string;
  entityType: "REAL" | "FICTIONAL";
}): Promise<{
  imageUrl: string | null;
  wikiUrl: string | null;
  description: string | null;
} | null> {
  const trimmed = params.title.trim();
  if (!trimmed) return null;

  try {
    const u = new URL("https://en.wikipedia.org/w/api.php");
    u.searchParams.set("action", "query");
    u.searchParams.set("titles", trimmed);
    u.searchParams.set("redirects", "1");
    u.searchParams.set("prop", "pageimages|description|info");
    u.searchParams.set("inprop", "url");
    u.searchParams.set("piprop", "thumbnail");
    u.searchParams.set("pilicense", "any");
    u.searchParams.set("pithumbsize", "600");
    u.searchParams.set("format", "json");

    const res = await fetch(u.toString(), {
      headers: { "User-Agent": "BlameTsukiApp/1.0" },
      signal: AbortSignal.timeout(2800),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as MediaWikiQueryResponse;
    const page = Object.values(json.query?.pages ?? {})[0];
    if (!page || "missing" in page || !page.title) return null;

    if (
      !isMatchingWikiPage({
        pageTitle: page.title,
        description: page.description ?? "",
        name: params.name,
        entityType: params.entityType,
      })
    ) {
      return null;
    }

    const img = isValidPortraitImage(page.thumbnail?.source)
      ? page.thumbnail!.source!
      : null;

    return {
      imageUrl: img,
      wikiUrl: page.fullurl ?? null,
      description: page.description ?? null,
    };
  } catch {
    return null;
  }
}

async function searchWikiPortrait(params: {
  query: string;
  name: string;
  entityType: "REAL" | "FICTIONAL";
}): Promise<{
  imageUrl: string | null;
  wikiUrl: string | null;
  description: string | null;
} | null> {
  const trimmed = params.query.trim();
  if (!trimmed) return null;

  try {
    const u = new URL("https://en.wikipedia.org/w/api.php");
    u.searchParams.set("action", "query");
    u.searchParams.set("generator", "search");
    u.searchParams.set("gsrsearch", trimmed);
    u.searchParams.set("gsrlimit", "4");
    u.searchParams.set("prop", "pageimages|description|info");
    u.searchParams.set("inprop", "url");
    u.searchParams.set("piprop", "thumbnail");
    u.searchParams.set("pilicense", "any");
    u.searchParams.set("pithumbsize", "600");
    u.searchParams.set("format", "json");

    const res = await fetch(u.toString(), {
      headers: { "User-Agent": "BlameTsukiApp/1.0" },
      signal: AbortSignal.timeout(2800),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as MediaWikiQueryResponse;
    const pages = Object.values(json.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    for (const page of pages) {
      if (!page.title) continue;
      if (
        !isMatchingWikiPage({
          pageTitle: page.title,
          description: page.description ?? "",
          name: params.name,
          entityType: params.entityType,
        })
      ) {
        continue;
      }
      if (isValidPortraitImage(page.thumbnail?.source)) {
        return {
          imageUrl: page.thumbnail!.source!,
          wikiUrl: page.fullurl ?? null,
          description: page.description ?? null,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface AniListCharResponse {
  data?: {
    Page?: {
      characters?: Array<{
        name?: { full?: string };
        image?: { large?: string };
        media?: {
          nodes?: Array<{
            title?: { english?: string | null; romaji?: string | null };
          }>;
        };
      }>;
    };
  };
}

async function fetchAniListCharacterPortrait(
  name: string,
  franchise: string
): Promise<string | null> {
  const queries = [name.trim()];
  const firstWord = name.trim().split(/\s+/)[0];
  if (firstWord && firstWord.length >= 2 && firstWord !== name.trim()) {
    queries.push(firstWord);
  }
  const franchiseTokens = normalizeTokens(franchise);
  const nameTokens = normalizeTokens(name);

  for (const q of queries) {
    try {
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `query ($s: String) { Page(perPage: 5) { characters(search: $s) { name { full } image { large } media(perPage: 4) { nodes { title { english romaji } } } } } }`,
          variables: { s: q },
        }),
        signal: AbortSignal.timeout(2600),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as AniListCharResponse;
      const chars = json.data?.Page?.characters ?? [];

      for (const ch of chars) {
        const img = ch.image?.large;
        if (!isValidPortraitImage(img)) continue;
        const fullName = (ch.name?.full ?? "").toLowerCase();
        const mediaTitles = (ch.media?.nodes ?? [])
          .flatMap((n) => [n.title?.english ?? "", n.title?.romaji ?? ""])
          .join(" ")
          .toLowerCase();

        const mediaMatch =
          franchiseTokens.length > 0 &&
          franchiseTokens.some((tok) => mediaTitles.includes(tok));
        const exactNameMatch =
          nameTokens.length >= 2 &&
          nameTokens.every((tok) => fullName.includes(tok));

        if (mediaMatch || exactNameMatch) {
          return img;
        }
      }
    } catch {
      // Ignore transient AniList failure
    }
  }
  return null;
}

interface TvMazeShowResponse {
  _embedded?: {
    cast?: Array<{
      character?: { name?: string; image?: { medium?: string; original?: string } };
    }>;
  };
}

async function fetchTvMazeCharacterPortrait(
  name: string,
  franchise: string
): Promise<string | null> {
  const cleanShow = franchise
    .split(/[·\-–—|]/)[0]
    .replace(/\b(fictional|tv|series|show|anime|film|movie|novel|book|game)\b/gi, "")
    .trim();
  if (!cleanShow || cleanShow.length < 2) return null;

  try {
    const res = await fetch(
      `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(cleanShow)}&embed=cast`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as TvMazeShowResponse;
    const cast = json._embedded?.cast ?? [];
    const nameTokens = normalizeTokens(name);

    for (const member of cast) {
      const charName = (member.character?.name ?? "").toLowerCase();
      if (!charName) continue;
      const charTokens = normalizeTokens(charName);
      const matches =
        charName === name.toLowerCase().trim() ||
        (nameTokens.length > 0 &&
          nameTokens.some((tok) => charTokens.includes(tok)));
      if (matches) {
        const img =
          member.character?.image?.original || member.character?.image?.medium;
        if (isValidPortraitImage(img)) return img;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchEntityPortrait(params: {
  wikiTitle: string;
  name: string;
  entityType: "REAL" | "FICTIONAL";
  franchiseOrOrigin?: string;
}): Promise<{
  imageUrl: string | null;
  wikiUrl: string | null;
  description: string | null;
}> {
  const { wikiTitle, name, entityType, franchiseOrOrigin = "" } = params;

  // 1. Exact Wikipedia article lookup (using pilicense=any for character portraits too)
  const direct = await fetchWikiPagePortrait({
    title: wikiTitle || name,
    name,
    entityType,
  });
  if (direct?.imageUrl) return direct;

  if (entityType === "FICTIONAL") {
    // 2. Try AniList (exact anime/manga/Studio Ghibli character portrait) & TVMaze (exact TV character portrait) in parallel
    const [aniImg, tvImg] = await Promise.all([
      fetchAniListCharacterPortrait(name, franchiseOrOrigin),
      fetchTvMazeCharacterPortrait(name, franchiseOrOrigin),
    ]);
    const bestCharImg = aniImg || tvImg;
    if (bestCharImg) {
      return {
        imageUrl: bestCharImg,
        wikiUrl: direct?.wikiUrl ?? null,
        description: direct?.description ?? null,
      };
    }

    // 3. Last resort: Wikipedia search explicitly scoped to the character
    const wikiCharSearch = await searchWikiPortrait({
      query: `${name} ${franchiseOrOrigin} character`,
      name,
      entityType: "FICTIONAL",
    });
    if (wikiCharSearch?.imageUrl) return wikiCharSearch;

    return direct ?? { imageUrl: null, wikiUrl: null, description: null };
  }

  // Real person fallback search
  const wikiRealSearch = await searchWikiPortrait({
    query: name,
    name,
    entityType: "REAL",
  });
  if (wikiRealSearch?.imageUrl) return wikiRealSearch;

  return direct ?? { imageUrl: null, wikiUrl: null, description: null };
}

function getSafeToday(todayFormatted?: unknown, todayKey?: unknown) {
  const safeTodayFormatted =
    typeof todayFormatted === "string" && todayFormatted.trim()
      ? todayFormatted.trim().slice(0, 60)
      : new Intl.DateTimeFormat("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        }).format(new Date());
  const safeTodayKey =
    typeof todayKey === "string" && todayKey.trim()
      ? todayKey.trim().slice(0, 20)
      : new Date().toISOString().slice(0, 10);
  return { safeTodayFormatted, safeTodayKey };
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    lower.includes("api_key") ||
    lower.includes("api key") ||
    lower.includes("permission_denied") ||
    lower.includes("401") ||
    lower.includes("403")
  ) {
    return {
      status: 500,
      message:
        "Tsuki could not authenticate with Gemini. Check your API key in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message:
        "The cosmos is rate-limited right now. Wait a moment and try again.",
    };
  }
  return {
    status: 502,
    message: raw || "Tsuki stared into the void and returned nothing. Try again.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/gif", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : "smug smile";
    const giphy = await fetchReliableGiphy(q, Math.floor(Math.random() * 100));
    return res.json({
      gifUrl: giphy?.url ?? null,
      gifTitle: giphy?.title ?? null,
    });
  });

  app.post("/api/roast", async (req, res) => {
    try {
      const {
        name = "",
        birthDate = "",
        birthTime = "",
        birthPlace = "",
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayFormatted,
        todayKey,
        isReroll = false,
      } = req.body ?? {};

      if (
        !ZODIAC_SIGNS.has(sunSign) ||
        !ZODIAC_SIGNS.has(moonSign) ||
        !ZODIAC_SIGNS.has(risingSign)
      ) {
        return res
          .status(400)
          .json({ error: "Invalid Big Three zodiac placements provided." });
      }

      const { safeTodayFormatted, safeTodayKey } = getSafeToday(
        todayFormatted,
        todayKey
      );
      const dossier = buildChartDossier({
        name,
        birthDate,
        birthTime,
        birthPlace,
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayKey: safeTodayKey,
        isReroll: Boolean(isReroll),
      });

      const systemInstruction = [
        VOICE_AND_OBJECTIVITY_RULES,
        "Deliver a super-crisp, easy-to-scan real-time daily horoscope. Show BOTH what's genuinely going right (cosmic_win) AND the real watch-out (cosmic_watchout) in plain, everyday human English — no vague astro-babble.",
        "do_quest and dont_quest MUST be dead-simple, concrete real-life actions anyone immediately gets (e.g. 'Ask for that favor before 5 PM' / 'Don't reply to annoying texts tonight').",
        "Return compact valid JSON matching the schema.",
      ].join("\n");

      const userPrompt = [
        `Date: ${safeTodayFormatted} (${safeTodayKey})`,
        dossier.summaryBlock,
        `Today's Life Focus Lens: ${dossier.focusLens}`,
        isReroll
          ? "Fresh funny angle, still 100% grounded in today's real transits and super brief."
          : "Give today's objective sky read in crisp, hilarious, blunt plain English (swearing welcome).",
        "STRICT WORD BUDGETS (for short attention spans):",
        "- headline: 3-5 punchy words reflecting today's ACTUAL vibe",
        "- roast: 1-2 short, funny, blunt sentences giving the instant gist of today (max 24 words total)",
        "- cosmic_win: 1 crisp plain-English sentence on what's actually going great today — zero jargon (max 15 words)",
        "- cosmic_watchout: 1 crisp plain-English sentence on the real trap/annoyance to watch out for today (max 15 words)",
        "- do_quest: 1 concrete, dead-simple action to take today (max 11 words)",
        "- dont_quest: 1 concrete, dead-simple thing to skip today (max 11 words)",
        "- gif_search_query: 2-3 word mainstream reaction meme matching today's real mood",
      ].join("\n");

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: FAST_MODEL,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
          temperature: 1.05,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              headline: { type: "string" },
              roast: { type: "string" },
              cosmic_win: { type: "string" },
              cosmic_watchout: { type: "string" },
              do_quest: { type: "string" },
              dont_quest: { type: "string" },
              gif_search_query: { type: "string" },
            },
            required: [
              "headline",
              "roast",
              "cosmic_win",
              "cosmic_watchout",
              "do_quest",
              "dont_quest",
              "gif_search_query",
            ],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: "Tsuki stared into the void and returned nothing. Try again.",
        });
      }

      const parsed = JSON.parse(stripMarkdownFences(rawText)) as Record<
        string,
        unknown
      >;
      const roast = {
        headline: String(parsed.headline || "Today's Real Sky Read").trim(),
        roast: String(parsed.roast || "").trim(),
        cosmic_win: String(parsed.cosmic_win || "").trim(),
        cosmic_watchout: String(parsed.cosmic_watchout || "").trim(),
        do_quest: String(parsed.do_quest || "").trim(),
        dont_quest: String(parsed.dont_quest || "").trim(),
        transit_summary: dossier.transits.shortHeader,
        alignment_score: dossier.transits.alignmentScore,
        gif_search_query: String(
          parsed.gif_search_query || "smug smile"
        ).trim(),
      };

      const giphy = await fetchReliableGiphy(
        roast.gif_search_query,
        dossier.seedHash
      );

      return res.json({
        roast,
        gifUrl: giphy?.url ?? null,
        gifTitle: giphy?.title ?? null,
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post("/api/daily-vibe", async (req, res) => {
    try {
      const {
        name = "",
        birthDate = "",
        birthTime = "",
        birthPlace = "",
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayFormatted,
        todayKey,
        isReroll = false,
      } = req.body ?? {};

      if (
        !ZODIAC_SIGNS.has(sunSign) ||
        !ZODIAC_SIGNS.has(moonSign) ||
        !ZODIAC_SIGNS.has(risingSign)
      ) {
        return res
          .status(400)
          .json({ error: "Invalid Big Three zodiac placements provided." });
      }

      const { safeTodayFormatted, safeTodayKey } = getSafeToday(
        todayFormatted,
        todayKey
      );
      const dossier = buildChartDossier({
        name,
        birthDate,
        birthTime,
        birthPlace,
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayKey: safeTodayKey,
        isReroll: Boolean(isReroll),
      });

      // Exclude recently served scenes and deterministically rotate candidate order per chart
      // so every unique horoscope gets a genuinely distinct, situation-matched illustration!
      const freshArtKeys = VIBE_ART_KEYS.filter(
        (key) => !recentVibeArts.includes(key)
      );
      const poolKeys =
        freshArtKeys.length >= 4 ? [...freshArtKeys] : [...VIBE_ART_KEYS];
      const offset = dossier.seedHash % poolKeys.length;
      const rotatedKeys = [
        ...poolKeys.slice(offset),
        ...poolKeys.slice(0, offset),
      ];

      const artOptionsLines = rotatedKeys.map(
        (key) => `- ${key}: ${VIBE_ART_DESCRIPTIONS[key]}`
      );

      const systemInstruction = [
        VOICE_AND_OBJECTIVITY_RULES,
        "Generate a collectible Daily Day Card (quote + situation-matched retro-cosmic artwork) tailored specifically to THIS person's natal chart, focus lens, and today's LIVE transits.",
        "ARTWORK SELECTION (CRITICAL): Pick the art_key from the exact options below whose visual scene best matches this person's SPECIFIC real-life situation today (money/career, social charm, rest/recharge, bold risk, smart work, boundaries, romance, riding friction, etc.). Do NOT default to the first option!",
        "Available art_key scenes:",
        ...artOptionsLines,
        "Return compact valid JSON matching the schema.",
      ].join("\n");

      const userPrompt = [
        `Date: ${safeTodayFormatted} (${safeTodayKey})`,
        dossier.summaryBlock,
        `Today's Specific Situation Lens: ${dossier.focusLens}`,
        "Sum up today's real transit situation for this chart in ultra-crisp, plain-English, funny language (swearing fine).",
        "STRICT WORD BUDGETS:",
        `- art_key: pick the single best situation match from: ${rotatedKeys.join(" | ")}`,
        "- scene_tag: 2-3 punchy uppercase words tagging this exact situation (e.g. 'PAYDAY MOMENTUM', 'DO NOT DISTURB', 'SOCIAL MAGNET', 'BOUNDARY CHECK')",
        "- vibe_title: 2-3 punchy words matching today's actual mood",
        "- quote: 1 iconic, hilarious quote summing up today (max 12 words)",
        "- summary: 1-2 tiny plain-English sentences: today's upside + 1 clear watch-out (max 22 words total)",
        "- cursed_item: 2-3 word funny lucky charm of the day",
        "- vibe_meter_label: 2-3 word accurate label (e.g. 'Cosmic Luck', 'Smooth Momentum', 'Balanced Heat', 'Spicy Friction')",
      ].join("\n");

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: FAST_MODEL,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
          temperature: 1.1,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              art_key: {
                type: "string",
                enum: rotatedKeys,
              },
              scene_tag: { type: "string" },
              vibe_title: { type: "string" },
              quote: { type: "string" },
              summary: { type: "string" },
              cursed_item: { type: "string" },
              vibe_meter_label: { type: "string" },
            },
            required: [
              "art_key",
              "scene_tag",
              "vibe_title",
              "quote",
              "summary",
              "cursed_item",
              "vibe_meter_label",
            ],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: "Tsuki dropped today's card into a black hole. Try again.",
        });
      }

      const parsed = JSON.parse(stripMarkdownFences(rawText)) as Record<
        string,
        unknown
      >;
      const rawArt = String(parsed.art_key || rotatedKeys[0]).trim();
      const art_key = VIBE_ART_SET.has(rawArt) ? rawArt : rotatedKeys[0];
      recordRecentVibeArt(art_key);

      return res.json({
        vibe: {
          art_key,
          scene_tag: String(parsed.scene_tag || "").trim() || undefined,
          vibe_title: String(parsed.vibe_title || "Cosmic Alignment").trim(),
          quote: String(
            parsed.quote || "Play your damn cards right and let the scoreboard talk."
          ).trim(),
          summary: String(parsed.summary || "").trim(),
          cursed_item: String(parsed.cursed_item || "Lucky Espresso Shot").trim(),
          chaos_score: dossier.transits.alignmentScore,
          vibe_meter_label: String(
            parsed.vibe_meter_label || "Cosmic Alignment"
          ).trim(),
          transit_note: dossier.transits.shortHeader,
        },
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post("/api/daily-celebrity", async (req, res) => {
    try {
      const {
        name = "",
        birthDate = "",
        birthTime = "",
        birthPlace = "",
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayFormatted,
        todayKey,
        isReroll = false,
        excludeName = "",
        entityPreference = "any",
      } = req.body ?? {};

      if (
        !ZODIAC_SIGNS.has(sunSign) ||
        !ZODIAC_SIGNS.has(moonSign) ||
        !ZODIAC_SIGNS.has(risingSign)
      ) {
        return res
          .status(400)
          .json({ error: "Invalid Big Three zodiac placements provided." });
      }

      const { safeTodayFormatted, safeTodayKey } = getSafeToday(
        todayFormatted,
        todayKey
      );
      const dossier = buildChartDossier({
        name,
        birthDate,
        birthTime,
        birthPlace,
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayKey: safeTodayKey,
        isReroll: Boolean(isReroll),
      });
      const safeExclude =
        typeof excludeName === "string" ? excludeName.trim().slice(0, 60) : "";

      const banList = [
        ...OVERUSED_CELEB_TWINS,
        ...recentCelebTwins,
        ...(safeExclude ? [safeExclude] : []),
      ];
      const uniqueBanList = [...new Set(banList)].slice(0, 45);
      const exactRealOrFictionalHint =
        dossier.seedHash % 2 === 0
          ? "You may pick a REAL person or FICTIONAL character—whichever inside the assigned lane is the most hilarious, hyper-specific horoscope match."
          : "You may pick a FICTIONAL character or REAL person—whichever inside the assigned lane is the sharpest, most unexpected horoscope match.";

      const systemInstruction = [
        VOICE_AND_OBJECTIVITY_RULES,
        "Pick ONE hyper-specific, unexpected, unforgettable REAL person OR FICTIONAL character strictly from the assigned Cultural Lane below that genuinely matches this person's natal chart + today's live transits.",
        exactRealOrFictionalHint,
        "UNIQUENESS IS MANDATORY: Never default to the first cliché name that pops into your head. Dig deep into global culture, cinema, TV, history, music, sports, literature, anime, games, and comedy so EVERY user gets a wildly original twin.",
        "VISUAL ACCURACY RULE: Pick a recognizable figure or character with a real face/portrait. For wikipedia_title, ALWAYS give the exact English Wikipedia page for THAT SPECIFIC PERSON OR CHARACTER — NEVER a general series or franchise page.",
        "Return compact valid JSON matching the schema.",
      ].join("\n");

      const userPrompt = [
        `Date: ${safeTodayFormatted} (${safeTodayKey})`,
        dossier.summaryBlock,
        `ASSIGNED UNIQUE CULTURAL LANE (MUST PICK FROM THIS LANE): ${dossier.celebPool}`,
        `STRICTLY BANNED / RECENTLY USED NAMES (DO NOT PICK ANY OF THESE): ${uniqueBanList.join(", ")}`,
        "STRICT WORD BUDGETS:",
        "- name: exact full name of the chosen person or character",
        "- entity_type: 'REAL' or 'FICTIONAL'",
        "- wikipedia_title: exact English Wikipedia article title for THIS specific person or character (include disambiguation in parentheses if needed, never a generic show page)",
        "- franchise_or_show: for FICTIONAL, exact anime/TV/movie/book/game title; for REAL, empty string ''",
        "- country_or_era: short label — for REAL: '<Country> · <Role>'; for FICTIONAL: '<Franchise> · <Medium>'",
        "- category: 2-3 word fun archetype",
        "- vibe_match_percent: integer 84 to 99",
        "- why_they_match: 1-2 crisp, funny, plain-English sentences on why your chart + today's transits match their exact energy (max 24 words total)",
        "- iconic_energy_quote: 1 punchy motto in their vibe today (max 12 words)",
        "- practical_takeaway: 1 dead-simple, concrete real-life tip inspired by them (max 13 words)",
      ].join("\n");

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: FAST_MODEL,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
          temperature: 1.25,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              name: { type: "string" },
              entity_type: { type: "string", enum: ["REAL", "FICTIONAL"] },
              wikipedia_title: { type: "string" },
              franchise_or_show: { type: "string" },
              country_or_era: { type: "string" },
              category: { type: "string" },
              vibe_match_percent: { type: "integer" },
              why_they_match: { type: "string" },
              iconic_energy_quote: { type: "string" },
              practical_takeaway: { type: "string" },
            },
            required: [
              "name",
              "entity_type",
              "wikipedia_title",
              "franchise_or_show",
              "country_or_era",
              "category",
              "vibe_match_percent",
              "why_they_match",
              "iconic_energy_quote",
              "practical_takeaway",
            ],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: "History and fiction both left you on read. Try again.",
        });
      }

      const parsed = JSON.parse(stripMarkdownFences(rawText)) as Record<
        string,
        unknown
      >;
      const celebName = String(parsed.name || "Grace Jones").trim();
      const wikiTitle = String(parsed.wikipedia_title || celebName).trim();
      const franchiseOrShow = String(
        parsed.franchise_or_show || parsed.country_or_era || ""
      ).trim();
      const entityType =
        parsed.entity_type === "FICTIONAL" ? "FICTIONAL" : "REAL";
      const rawPct = Number(parsed.vibe_match_percent);
      const vibe_match_percent = Number.isFinite(rawPct)
        ? Math.min(99, Math.max(80, Math.round(rawPct)))
        : 94;

      recordRecentCelebTwin(celebName);

      const portrait = await fetchEntityPortrait({
        wikiTitle,
        name: celebName,
        entityType,
        franchiseOrOrigin: franchiseOrShow,
      });

      return res.json({
        celebrity: {
          name: celebName,
          entity_type: entityType,
          country_or_era: String(
            parsed.country_or_era || portrait.description || "Global Icon"
          ).trim(),
          category: String(parsed.category || "Cosmic Twin").trim(),
          vibe_match_percent,
          why_they_match: String(parsed.why_they_match || "").trim(),
          iconic_energy_quote: String(parsed.iconic_energy_quote || "").trim(),
          practical_takeaway: String(parsed.practical_takeaway || "").trim(),
          imageUrl: portrait.imageUrl,
          wikiUrl: portrait.wikiUrl,
        },
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post("/api/daily-song", async (req, res) => {
    try {
      const {
        name = "",
        birthDate = "",
        birthTime = "",
        birthPlace = "",
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayFormatted,
        todayKey,
        isReroll = false,
        excludeTrack = "",
      } = req.body ?? {};

      if (
        !ZODIAC_SIGNS.has(sunSign) ||
        !ZODIAC_SIGNS.has(moonSign) ||
        !ZODIAC_SIGNS.has(risingSign)
      ) {
        return res
          .status(400)
          .json({ error: "Invalid Big Three zodiac placements provided." });
      }

      const { safeTodayFormatted, safeTodayKey } = getSafeToday(
        todayFormatted,
        todayKey
      );
      const dossier = buildChartDossier({
        name,
        birthDate,
        birthTime,
        birthPlace,
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayKey: safeTodayKey,
        isReroll: Boolean(isReroll),
      });
      const safeExclude =
        typeof excludeTrack === "string" ? excludeTrack.trim().slice(0, 80) : "";

      const systemInstruction = [
        VOICE_AND_OBJECTIVITY_RULES,
        "Curate ONE real, famous, widely available full song that fits today's ACTUAL transit weather for this chart (confident/euphoric/groovy on positive transits, sharp/cathartic on tense ones).",
        "Follow the assigned genre/era lane closely so different charts get totally different artists and genres.",
        "Return compact valid JSON matching the schema.",
      ].join("\n");

      const userPrompt = [
        `Date: ${safeTodayFormatted} (${safeTodayKey})`,
        dossier.summaryBlock,
        `Assigned Genre/Era Lane: ${dossier.musicLane}`,
        safeExclude
          ? `Do NOT pick "${safeExclude}". Choose a totally different song in the assigned genre lane.`
          : "Pick a real, iconic full song that matches today's objective transit vibe.",
        "Fields:",
        "- song_title: exact real song title",
        "- artist: exact primary artist name",
        "- vibe_label: 2-3 word mood tag matching today's transit vibe",
        "- why_this_song: 1 short funny, unhinged sentence (swearing fine) tying this song to today's actual transits (max 18 words)",
        "- fallback_query: backup famous 'Song Artist' query in the same genre lane",
      ].join("\n");

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: FAST_MODEL,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
          temperature: 1.1,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              song_title: { type: "string" },
              artist: { type: "string" },
              vibe_label: { type: "string" },
              why_this_song: { type: "string" },
              fallback_query: { type: "string" },
            },
            required: [
              "song_title",
              "artist",
              "vibe_label",
              "why_this_song",
              "fallback_query",
            ],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: "The cosmic DJ dropped the aux cord. Try again.",
        });
      }

      const parsed = JSON.parse(stripMarkdownFences(rawText)) as Record<
        string,
        unknown
      >;
      const songTitle = String(parsed.song_title || "Smooth Operator").trim();
      const artist = String(parsed.artist || "Sade").trim();
      const fallbackQuery = String(
        parsed.fallback_query || "Feel Good Inc Gorillaz"
      ).trim();

      const primaryTerm = `${songTitle} ${artist}`;
      const [ytPrimary, itunesMeta] = await Promise.all([
        findEmbeddableYoutubeVideo(primaryTerm),
        queryItunesMeta(primaryTerm),
      ]);

      let youtubeVideoId = ytPrimary;
      let finalTrackName = itunesMeta?.trackName ?? songTitle;
      let finalArtistName = itunesMeta?.artistName ?? artist;
      let finalArtwork = itunesMeta?.artworkUrl ?? null;
      let finalPreview = itunesMeta?.previewUrl ?? null;
      let finalViewUrl = itunesMeta?.trackViewUrl ?? null;

      if (!youtubeVideoId) {
        const [ytFallback, metaFallback] = await Promise.all([
          findEmbeddableYoutubeVideo(fallbackQuery),
          queryItunesMeta(fallbackQuery),
        ]);
        if (ytFallback) {
          youtubeVideoId = ytFallback;
          if (metaFallback) {
            finalTrackName = metaFallback.trackName;
            finalArtistName = metaFallback.artistName;
            finalArtwork = metaFallback.artworkUrl ?? finalArtwork;
            finalPreview = metaFallback.previewUrl ?? finalPreview;
            finalViewUrl = metaFallback.trackViewUrl ?? finalViewUrl;
          }
        } else {
          const guaranteed =
            FALLBACK_SONGS[dossier.seedHash % FALLBACK_SONGS.length];
          youtubeVideoId = guaranteed.youtubeId;
          finalTrackName = guaranteed.title;
          finalArtistName = guaranteed.artist;
        }
      }

      if (!finalArtwork && youtubeVideoId) {
        finalArtwork = `https://i.ytimg.com/vi/${youtubeVideoId}/hqdefault.jpg`;
      }

      return res.json({
        song: {
          trackName: finalTrackName,
          artistName: finalArtistName,
          vibe_label: String(parsed.vibe_label || "Daily Transit Anthem").trim(),
          why_this_song: String(parsed.why_this_song || "").trim(),
          youtubeVideoId,
          previewUrl: finalPreview,
          artworkUrl: finalArtwork,
          trackViewUrl: finalViewUrl,
        },
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  type MatchGenderCategory = "woman" | "man" | "non-binary";
  type MatchOrientationCategory =
    | "straight"
    | "gay"
    | "lesbian"
    | "bisexual"
    | "pansexual"
    | "queer"
    | "asexual"
    | "unspecified_canonical";

  interface LoveMatchRules {
    userGenderCategory: "woman" | "man" | "non-binary" | "unspecified";
    orientationMode:
      | "straight"
      | "lesbian"
      | "gay"
      | "bi_pan_queer"
      | "ace_aro"
      | "open_or_custom";
    allowedMatchGenders: MatchGenderCategory[];
    allowedOrientationsByMatchGender: Record<
      MatchGenderCategory,
      MatchOrientationCategory[]
    >;
    strictInstructions: string;
    isAceOrAro: boolean;
  }

  const recentLoveMatches: string[] = [];

  function recordRecentLoveMatch(name: string): void {
    const cleaned = name.trim();
    if (!cleaned) return;
    const idx = recentLoveMatches.findIndex(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (idx !== -1) recentLoveMatches.splice(idx, 1);
    recentLoveMatches.unshift(cleaned);
    if (recentLoveMatches.length > 30) {
      recentLoveMatches.length = 30;
    }
  }

  function buildLoveMatchRules(
    genderIdentity: string,
    sexualOrientation: string
  ): LoveMatchRules {
    const g = genderIdentity.toLowerCase().trim();
    const o = sexualOrientation.toLowerCase().trim();

    let userGenderCategory: LoveMatchRules["userGenderCategory"] = "unspecified";
    if (
      /\b(trans woman|woman|female|girl|femme|lady|she\/her)\b/.test(g) &&
      !/\b(non-binary|nonbinary|genderfluid|genderqueer|agender)\b/.test(g)
    ) {
      userGenderCategory = "woman";
    } else if (
      /\b(trans man|man|male|boy|guy|masc|he\/him)\b/.test(g) &&
      !/\b(woman|female|non-binary|nonbinary|genderfluid|genderqueer|agender)\b/.test(
        g
      )
    ) {
      userGenderCategory = "man";
    } else if (
      /\b(non-binary|nonbinary|enby|genderqueer|genderfluid|agender|two-spirit|they\/them|bigender|demiboy|demigirl)\b/.test(
        g
      )
    ) {
      userGenderCategory = "non-binary";
    }

    const isAceOrAro = /\b(asexual|ace-spec|ace|aromantic|aro-spec|aro)\b/.test(
      o
    );
    const isStraight = /\b(straight|heterosexual|heteroromantic)\b/.test(o);
    const isLesbian = /\b(lesbian|sapphic|wlw)\b/.test(o);
    const isGay = /\b(gay|homosexual|mlm|achillean)\b/.test(o) && !isLesbian;
    const isBiPanQueer =
      /\b(bisexual|bi|pansexual|pan|omnisexual|omni|queer|polysexual|fluid)\b/.test(
        o
      );

    // 1. Straight / Heterosexual
    if (isStraight) {
      if (userGenderCategory === "woman") {
        return {
          userGenderCategory,
          orientationMode: "straight",
          allowedMatchGenders: ["man"],
          allowedOrientationsByMatchGender: {
            man: ["straight", "bisexual", "pansexual", "queer"],
            woman: [],
            "non-binary": [],
          },
          isAceOrAro,
          strictInstructions: [
            "USER IS A STRAIGHT WOMAN (attracted to MEN).",
            "REQUIRED MATCH GENDER: MUST be a MAN (real man or fictional male character).",
            "REQUIRED MATCH SEXUAL ORIENTATION: MUST be publicly/canonically STRAIGHT, BISEXUAL, or PANSEXUAL (genuinely attracted to women).",
            "STRICTLY FORBIDDEN: NEVER pick a woman, NEVER pick a non-binary person, and NEVER pick a publicly gay man or canonically gay male character (e.g., never Jonathan Bailey, Matt Bomer, Freddie Mercury, Troye Sivan, Lil Nas X, Elton John, Andrew Scott, etc.).",
          ].join("\n"),
        };
      }
      if (userGenderCategory === "man") {
        return {
          userGenderCategory,
          orientationMode: "straight",
          allowedMatchGenders: ["woman"],
          allowedOrientationsByMatchGender: {
            woman: ["straight", "bisexual", "pansexual", "queer"],
            man: [],
            "non-binary": [],
          },
          isAceOrAro,
          strictInstructions: [
            "USER IS A STRAIGHT MAN (attracted to WOMEN).",
            "REQUIRED MATCH GENDER: MUST be a WOMAN (real woman or fictional female character).",
            "REQUIRED MATCH SEXUAL ORIENTATION: MUST be publicly/canonically STRAIGHT, BISEXUAL, or PANSEXUAL (genuinely attracted to men).",
            "STRICTLY FORBIDDEN: NEVER pick a man, NEVER pick a non-binary person, and NEVER pick a publicly lesbian woman or canonically lesbian female character (e.g., never Chappell Roan, Renee Rapp, Ellen Page/Elliot Page, Hayley Kiyoko, Jodie Foster, Kristen Stewart, Sarah Paulson, etc.).",
          ].join("\n"),
        };
      }
      if (userGenderCategory === "non-binary") {
        return {
          userGenderCategory,
          orientationMode: "straight",
          allowedMatchGenders: ["woman", "man", "non-binary"],
          allowedOrientationsByMatchGender: {
            woman: ["bisexual", "pansexual", "queer"],
            man: ["bisexual", "pansexual", "queer"],
            "non-binary": ["bisexual", "pansexual", "queer"],
          },
          isAceOrAro,
          strictInstructions: [
            `USER IDENTIFIES AS "${genderIdentity}" WITH ORIENTATION "${sexualOrientation}".`,
            "Pick a real or fictional person who is publicly/canonically BISEXUAL, PANSEXUAL, or QUEER so mutual attraction with a non-binary/gender-diverse person is authentic and respectful.",
          ].join("\n"),
        };
      }
    }

    // 2. Lesbian (or Woman + Gay)
    if (isLesbian || (isGay && userGenderCategory === "woman")) {
      const allowedMatchGenders: MatchGenderCategory[] =
        userGenderCategory === "non-binary"
          ? ["woman", "non-binary"]
          : ["woman"];
      return {
        userGenderCategory,
        orientationMode: "lesbian",
        allowedMatchGenders,
        allowedOrientationsByMatchGender: {
          woman: ["lesbian", "bisexual", "pansexual", "queer"],
          "non-binary":
            userGenderCategory === "non-binary"
              ? ["lesbian", "bisexual", "pansexual", "queer"]
              : [],
          man: [],
        },
        isAceOrAro,
        strictInstructions: [
          `USER IS ${isLesbian ? "LESBIAN / SAPPHIC" : "A GAY WOMAN"} (attracted to WOMEN${
            userGenderCategory === "non-binary" ? " / SAPPHIC FOLKS" : ""
          }).`,
          `REQUIRED MATCH GENDER: MUST be a WOMAN${
            userGenderCategory === "non-binary" ? " or sapphic non-binary person" : ""
          }.`,
          "REQUIRED MATCH SEXUAL ORIENTATION: MUST be publicly out as LESBIAN, BISEXUAL, PANSEXUAL, or QUEER (or a canonically sapphic/wlw fictional woman like Vi, Caitlyn Kiramman, Korra, Asami Sato, Evelyn Hugo, Villanelle, Luz Noceda, Amity Blight, Marceline, Princess Bubblegum, etc., OR a real openly lesbian/bi/pan/queer woman like Janelle Monáe, Tessa Thompson, Hayley Kiyoko, Chappell Roan, Victoria Monét, Aubrey Plaza, Stephanie Beatriz, Kristen Stewart, Samira Wiley, King Princess, Kehlani, Cara Delevingne, Brandi Carlile, etc.).",
          "STRICTLY FORBIDDEN: NEVER pick a man, NEVER pick a straight woman, and NEVER pick someone whose orientation is heterosexual or unconfirmed-straight!",
        ].join("\n"),
      };
    }

    // 3. Gay (Man / Non-binary / Unspecified)
    if (isGay) {
      const allowedMatchGenders: MatchGenderCategory[] =
        userGenderCategory === "non-binary" ? ["man", "non-binary"] : ["man"];
      return {
        userGenderCategory,
        orientationMode: "gay",
        allowedMatchGenders,
        allowedOrientationsByMatchGender: {
          man: ["gay", "bisexual", "pansexual", "queer"],
          "non-binary":
            userGenderCategory === "non-binary"
              ? ["gay", "bisexual", "pansexual", "queer"]
              : [],
          woman: [],
        },
        isAceOrAro,
        strictInstructions: [
          "USER IS GAY (attracted to MEN" +
            (userGenderCategory === "non-binary" ? " / QUEER MASC FOLKS" : "") +
            ").",
          `REQUIRED MATCH GENDER: MUST be a MAN${
            userGenderCategory === "non-binary" ? " or queer non-binary person" : ""
          }.`,
          "REQUIRED MATCH SEXUAL ORIENTATION: MUST be publicly out as GAY, BISEXUAL, PANSEXUAL, or QUEER (real openly gay/bi/queer men like Jonathan Bailey, Matt Bomer, Colman Domingo, Omar Apollo, Troye Sivan, Frank Ocean, Bowen Yang, Andrew Scott, Ricky Martin, Lil Nas X, Bad Bunny's queer-friendly peers, Luke Evans, Ben Whishaw, Dan Levy, Conrad Ricamora, OR canonically gay/bi fictional men like David Rose, Nick Nelson, Charlie Spring, Achilles, Patroclus, Victor Nikiforov, Yuuri Katsuki, Magnus Bane, Alec Lightwood, Raymond Holt, etc.).",
          "STRICTLY FORBIDDEN: NEVER pick a woman, NEVER pick a straight man, and NEVER pick someone whose orientation is heterosexual!",
        ].join("\n"),
      };
    }

    // 4. Bisexual / Pansexual / Omnisexual / Queer
    if (isBiPanQueer) {
      if (userGenderCategory === "woman") {
        return {
          userGenderCategory,
          orientationMode: "bi_pan_queer",
          allowedMatchGenders: ["woman", "man", "non-binary"],
          allowedOrientationsByMatchGender: {
            woman: ["lesbian", "bisexual", "pansexual", "queer"],
            man: ["straight", "bisexual", "pansexual", "queer"],
            "non-binary": ["lesbian", "bisexual", "pansexual", "queer"],
          },
          isAceOrAro,
          strictInstructions: [
            `USER IS A ${genderIdentity.toUpperCase()} WHO IDENTIFIES AS ${sexualOrientation.toUpperCase()}.`,
            "You may pick a woman, man, OR non-binary person, BUT MUTUAL ATTRACTION IS MANDATORY:",
            "- If you pick a WOMAN: she MUST be publicly/canonically LESBIAN, BISEXUAL, PANSEXUAL, or QUEER (NEVER a straight woman!).",
            "- If you pick a MAN: he MUST be publicly/canonically STRAIGHT, BISEXUAL, PANSEXUAL, or QUEER (NEVER a gay man!).",
            "- If you pick a NON-BINARY person: they MUST be publicly/canonically attracted to women (bi/pan/queer/sapphic).",
          ].join("\n"),
        };
      }
      if (userGenderCategory === "man") {
        return {
          userGenderCategory,
          orientationMode: "bi_pan_queer",
          allowedMatchGenders: ["woman", "man", "non-binary"],
          allowedOrientationsByMatchGender: {
            woman: ["straight", "bisexual", "pansexual", "queer"],
            man: ["gay", "bisexual", "pansexual", "queer"],
            "non-binary": ["gay", "bisexual", "pansexual", "queer"],
          },
          isAceOrAro,
          strictInstructions: [
            `USER IS A ${genderIdentity.toUpperCase()} WHO IDENTIFIES AS ${sexualOrientation.toUpperCase()}.`,
            "You may pick a woman, man, OR non-binary person, BUT MUTUAL ATTRACTION IS MANDATORY:",
            "- If you pick a MAN: he MUST be publicly/canonically GAY, BISEXUAL, PANSEXUAL, or QUEER (NEVER a straight man!).",
            "- If you pick a WOMAN: she MUST be publicly/canonically STRAIGHT, BISEXUAL, PANSEXUAL, or QUEER (NEVER a lesbian woman!).",
            "- If you pick a NON-BINARY person: they MUST be publicly/canonically attracted to men (bi/pan/queer).",
          ].join("\n"),
        };
      }
      return {
        userGenderCategory,
        orientationMode: "bi_pan_queer",
        allowedMatchGenders: ["woman", "man", "non-binary"],
        allowedOrientationsByMatchGender: {
          woman: ["bisexual", "pansexual", "queer"],
          man: ["bisexual", "pansexual", "queer"],
          "non-binary": ["bisexual", "pansexual", "queer"],
        },
        isAceOrAro,
        strictInstructions: [
          `USER IDENTIFIES AS "${genderIdentity}" AND "${sexualOrientation}".`,
          "REQUIRED MATCH ORIENTATION: Pick a real or fictional icon who is publicly/canonically BISEXUAL, PANSEXUAL, or QUEER so they are genuinely, mutually compatible with the user regardless of gender.",
        ].join("\n"),
      };
    }

    // 5. Asexual / Aromantic
    if (isAceOrAro) {
      return {
        userGenderCategory,
        orientationMode: "ace_aro",
        allowedMatchGenders: ["woman", "man", "non-binary"],
        allowedOrientationsByMatchGender: {
          woman: [
            "asexual",
            "bisexual",
            "pansexual",
            "queer",
            "lesbian",
            "straight",
            "unspecified_canonical",
          ],
          man: [
            "asexual",
            "bisexual",
            "pansexual",
            "queer",
            "gay",
            "straight",
            "unspecified_canonical",
          ],
          "non-binary": [
            "asexual",
            "bisexual",
            "pansexual",
            "queer",
            "unspecified_canonical",
          ],
        },
        isAceOrAro: true,
        strictInstructions: [
          `USER IDENTIFIES AS "${genderIdentity}" AND "${sexualOrientation}".`,
          "Focus warmly on deep emotional, intellectual, aesthetic, or queerplatonic soul-chemistry — ZERO forced sexualized tropes!",
          "Prefer canonically ace/aro icons (e.g., Todd Chavez, Saiki Kusuo, Alastor, Yasmin Benoit, Alice Oseman, Lilith Clawthorne, Sherlock Holmes, SpongeBob-free thoughtful icons like Caduceus Clay, Parvati Holcomb) OR warm deeply compatible soul-partner figures.",
        ].join("\n"),
      };
    }

    // 6. Demisexual / Questioning / Prefer not to say / Custom
    const mutualWomanOrientations: MatchOrientationCategory[] =
      userGenderCategory === "man"
        ? ["straight", "bisexual", "pansexual", "queer"]
        : userGenderCategory === "woman"
        ? ["lesbian", "bisexual", "pansexual", "queer"]
        : ["bisexual", "pansexual", "queer", "unspecified_canonical"];
    const mutualManOrientations: MatchOrientationCategory[] =
      userGenderCategory === "woman"
        ? ["straight", "bisexual", "pansexual", "queer"]
        : userGenderCategory === "man"
        ? ["gay", "bisexual", "pansexual", "queer"]
        : ["bisexual", "pansexual", "queer", "unspecified_canonical"];

    return {
      userGenderCategory,
      orientationMode: "open_or_custom",
      allowedMatchGenders: ["woman", "man", "non-binary"],
      allowedOrientationsByMatchGender: {
        woman:
          userGenderCategory === "unspecified"
            ? [
                "straight",
                "lesbian",
                "bisexual",
                "pansexual",
                "queer",
                "asexual",
                "unspecified_canonical",
              ]
            : mutualWomanOrientations,
        man:
          userGenderCategory === "unspecified"
            ? [
                "straight",
                "gay",
                "bisexual",
                "pansexual",
                "queer",
                "asexual",
                "unspecified_canonical",
              ]
            : mutualManOrientations,
        "non-binary": ["bisexual", "pansexual", "queer", "asexual"],
      },
      isAceOrAro,
      strictInstructions: [
        `USER GENDER IDENTITY: "${genderIdentity}". USER ORIENTATION: "${sexualOrientation}".`,
        "Carefully respect BOTH the user's exact gender identity and exact sexual/romantic orientation.",
        "Ensure TWO-WAY MUTUAL COMPATIBILITY: both the match's gender AND the match's publicly known/canonical sexual orientation must genuinely align with the user (for example, never match a woman with a gay man or a straight woman; never match a man with a lesbian woman or a straight man; when user is open/demisexual/custom, pick someone clearly bi/pan/queer or authentically attracted to the user's gender).",
      ].join("\n"),
    };
  }

  function validateLoveMatchCompatibility(
    rawMatch: Record<string, unknown>,
    rules: LoveMatchRules
  ): { ok: boolean; reason?: string } {
    const matchGender = String(rawMatch.match_gender || "").toLowerCase().trim() as MatchGenderCategory;
    const matchOrientation = String(rawMatch.match_known_orientation || "")
      .toLowerCase()
      .trim() as MatchOrientationCategory;
    const attractedToUser = Boolean(rawMatch.attracted_to_user_gender);

    if (!rules.allowedMatchGenders.includes(matchGender)) {
      return {
        ok: false,
        reason: `Chosen match gender "${matchGender}" is not allowed (must be one of: ${rules.allowedMatchGenders.join(
          ", "
        )}).`,
      };
    }

    const allowedOrientations =
      rules.allowedOrientationsByMatchGender[matchGender] ?? [];
    if (!allowedOrientations.includes(matchOrientation)) {
      return {
        ok: false,
        reason: `Chosen match (${matchGender}) has orientation "${matchOrientation}", which is NOT compatible with the user (must be one of: ${allowedOrientations.join(
          ", "
        )}).`,
      };
    }

    if (!attractedToUser && !rules.isAceOrAro) {
      return {
        ok: false,
        reason: "Match is not mutually attracted to the user's gender.",
      };
    }

    return { ok: true };
  }

  app.post("/api/love-life", async (req, res) => {
    try {
      const {
        name = "",
        birthDate = "",
        birthTime = "",
        birthPlace = "",
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        genderIdentity = "Prefer not to say",
        sexualOrientation = "Questioning / Open",
        todayFormatted,
        todayKey,
        isReroll = false,
      } = req.body ?? {};

      if (
        !ZODIAC_SIGNS.has(sunSign) ||
        !ZODIAC_SIGNS.has(moonSign) ||
        !ZODIAC_SIGNS.has(risingSign)
      ) {
        return res
          .status(400)
          .json({ error: "Invalid Big Three zodiac placements provided." });
      }

      const safeGender =
        typeof genderIdentity === "string" && genderIdentity.trim()
          ? genderIdentity.trim().slice(0, 60)
          : "Prefer not to say";
      const safeOrientation =
        typeof sexualOrientation === "string" && sexualOrientation.trim()
          ? sexualOrientation.trim().slice(0, 60)
          : "Questioning / Open";

      const { safeTodayFormatted, safeTodayKey } = getSafeToday(
        todayFormatted,
        todayKey
      );
      const dossier = buildChartDossier({
        name,
        birthDate,
        birthTime,
        birthPlace,
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayKey: safeTodayKey,
        isReroll: Boolean(isReroll),
      });

      const matchRules = buildLoveMatchRules(safeGender, safeOrientation);

      const LOVE_RESPONSE_SCHEMA = {
        type: "object",
        properties: {
          headline: { type: "string" },
          love_quote: { type: "string" },
          real_advice: { type: "string" },
          green_flag: { type: "string" },
          red_flag: { type: "string" },
          match_sign: { type: "string", enum: [...ZODIAC_SIGNS] },
          avoid_sign: { type: "string", enum: [...ZODIAC_SIGNS] },
          romantic_match: {
            type: "object",
            properties: {
              name: { type: "string" },
              entity_type: { type: "string", enum: ["REAL", "FICTIONAL"] },
              match_gender: {
                type: "string",
                enum: ["woman", "man", "non-binary"],
              },
              match_known_orientation: {
                type: "string",
                enum: [
                  "straight",
                  "gay",
                  "lesbian",
                  "bisexual",
                  "pansexual",
                  "queer",
                  "asexual",
                  "unspecified_canonical",
                ],
              },
              attracted_to_user_gender: { type: "boolean" },
              background_check_note: { type: "string" },
              wikipedia_title: { type: "string" },
              franchise_or_show: { type: "string" },
              origin: { type: "string" },
              compatibility_percent: { type: "integer" },
              why_you_click: { type: "string" },
              date_vibe: { type: "string" },
            },
            required: [
              "name",
              "entity_type",
              "match_gender",
              "match_known_orientation",
              "attracted_to_user_gender",
              "background_check_note",
              "wikipedia_title",
              "franchise_or_show",
              "origin",
              "compatibility_percent",
              "why_you_click",
              "date_vibe",
            ],
          },
        },
        required: [
          "headline",
          "love_quote",
          "real_advice",
          "green_flag",
          "red_flag",
          "match_sign",
          "avoid_sign",
          "romantic_match",
        ],
      };

      const systemInstruction = [
        VOICE_AND_OBJECTIVITY_RULES,
        "Deliver a real-time daily Love Life forecast based on today's ACTUAL Venus and Moon transits to this person's natal chart.",
        "OBJECTIVE BALANCE: Show both real romantic wins/chemistry AND honest watch-outs — never act like their love life is automatically doomed.",
        "ZERO-MISTAKE BACKGROUND CHECK ON GENDER & SEXUAL ORIENTATION (CRITICAL — GETTING THIS WRONG IS OFFENSIVE):",
        "Before choosing a romantic_match (real celebrity/public figure OR fictional character), you MUST perform a careful factual background check of BOTH:",
        "1. Their REAL-WORLD or CANONICAL gender identity (`match_gender`).",
        "2. Their REAL-WORLD publicly known or CANONICAL sexual/romantic orientation (`match_known_orientation`).",
        "3. Confirm TWO-WAY MUTUAL ATTRACTION (`attracted_to_user_gender: true`): the user must be attracted to the match's gender AND the match must be publicly/canonically attracted to the user's gender!",
        "NEVER guess or assume a celebrity's orientation when you are unsure — pick ONLY well-known real people or iconic fictional characters whose gender identity AND sexual orientation are unmistakably known and 100% compatible with the rules below!",
        "MANDATORY COMPATIBILITY RULES FOR THIS USER:",
        matchRules.strictInstructions,
        "Return compact valid JSON matching the schema.",
      ].join("\n");

      const baseUserPrompt = [
        `Date: ${safeTodayFormatted} (${safeTodayKey})`,
        dossier.summaryBlock,
        `User Gender Identity: ${safeGender}`,
        `User Sexual / Romantic Orientation: ${safeOrientation}`,
        recentLoveMatches.length > 0
          ? `Recently shown matches (pick someone fresh instead): ${recentLoveMatches
              .slice(0, 12)
              .join(", ")}`
          : "",
        isReroll
          ? "Give a brand-new romantic match and crisp angle grounded in today's Venus/Moon transits."
          : "Generate today's crisp, plain-English, funny daily love forecast + verified real or fictional romantic match.",
        "Pick from globally recognizable film, TV, music, anime, books, or pop culture — prioritize 100% factual gender + orientation accuracy above all else.",
        "STRICT WORD BUDGETS (easy to skim in 3 seconds, zero vague fluff):",
        "- headline: 3-4 punchy words reflecting today's actual Venus/Moon vibe",
        "- love_quote: 1 short, hilarious blunt quote about love today (max 13 words)",
        "- real_advice: 1-2 super clear, concrete plain-English sentences: what's going right + 1 dead-simple dating/love tip (max 24 words total)",
        "- green_flag: 1 concrete green flag to lean into today (max 8 words)",
        "- red_flag: 1 concrete watch-out to dodge today (max 8 words)",
        "- match_sign: exact zodiac sign matching their energy today",
        "- avoid_sign: exact zodiac sign (different from match_sign) that clashes today",
        "- romantic_match: { name, entity_type ('REAL'|'FICTIONAL'), match_gender ('woman'|'man'|'non-binary'), match_known_orientation, attracted_to_user_gender (true), background_check_note (1 short factual verification sentence), wikipedia_title (exact Wikipedia page for THIS specific person or character, NEVER a series page), franchise_or_show (exact anime/TV/film/book title if FICTIONAL, empty string if REAL), origin (e.g. 'South Korea · Actor' or 'Arcane · Animated Series'), compatibility_percent (84-99), why_you_click (1-2 crisp funny sentences, max 24 words total), date_vibe (1 short fun hangout vibe, max 9 words) }",
      ]
        .filter(Boolean)
        .join("\n");

      const ai = getAiClient();
      let parsed: Record<string, unknown> | null = null;
      let retryFeedback = "";

      for (let attempt = 0; attempt < 2; attempt += 1) {
        const promptInput = retryFeedback
          ? `${baseUserPrompt}\n\nCRITICAL CORRECTION FROM PREVIOUS ATTEMPT (DO NOT REPEAT THIS MISTAKE): ${retryFeedback}\nChoose a DIFFERENT, 100% verified person or character who strictly satisfies every gender and sexual orientation rule above.`
          : baseUserPrompt;

        const interaction = await ai.interactions.create({
          model: "gemini-helium",
          input: promptInput,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: "low",
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: LOVE_RESPONSE_SCHEMA,
          },
          store: false,
        });

        const rawText = interaction.output_text?.trim();
        if (!rawText) continue;

        const candidate = JSON.parse(stripMarkdownFences(rawText)) as Record<
          string,
          unknown
        >;
        const rawMatchCandidate = (candidate.romantic_match ?? {}) as Record<
          string,
          unknown
        >;
        const check = validateLoveMatchCompatibility(
          rawMatchCandidate,
          matchRules
        );
        if (check.ok && String(rawMatchCandidate.name || "").trim()) {
          parsed = candidate;
          break;
        }
        retryFeedback = `${String(rawMatchCandidate.name || "Previous pick")} failed compatibility check: ${
          check.reason || "gender/orientation mismatch"
        }`;
      }

      if (!parsed) {
        return res.status(502).json({
          error:
            "Cupid could not verify an accurate match for your preferences right now. Tap New Read to try again.",
        });
      }

      const matchSign = ZODIAC_SIGNS.has(String(parsed.match_sign))
        ? String(parsed.match_sign)
        : "Libra";
      const avoidCandidate = String(parsed.avoid_sign || "Gemini");
      const avoidSign =
        ZODIAC_SIGNS.has(avoidCandidate) && avoidCandidate !== matchSign
          ? avoidCandidate
          : matchSign === "Gemini"
            ? "Scorpio"
            : "Gemini";

      const rawMatch = (parsed.romantic_match ?? {}) as Record<string, unknown>;
      const matchName = String(rawMatch.name || "").trim();
      if (!matchName) {
        return res.status(502).json({
          error: "Cupid dropped the match name. Tap New Read to try again.",
        });
      }
      recordRecentLoveMatch(matchName);

      const matchWiki = String(rawMatch.wikipedia_title || matchName).trim();
      const matchEntityType =
        rawMatch.entity_type === "FICTIONAL" ? "FICTIONAL" : "REAL";
      const matchFranchise = String(
        rawMatch.franchise_or_show || rawMatch.origin || ""
      ).trim();
      const rawComp = Number(rawMatch.compatibility_percent);
      const compatibility_percent = Number.isFinite(rawComp)
        ? Math.min(99, Math.max(82, Math.round(rawComp)))
        : 93;

      const portrait = await fetchEntityPortrait({
        wikiTitle: matchWiki,
        name: matchName,
        entityType: matchEntityType,
        franchiseOrOrigin: matchFranchise,
      });

      return res.json({
        love: {
          headline: String(parsed.headline || "Venus Is Watching").trim(),
          love_quote: String(parsed.love_quote || "").trim(),
          real_advice: String(parsed.real_advice || "").trim(),
          green_flag: String(parsed.green_flag || "").trim(),
          red_flag: String(parsed.red_flag || "").trim(),
          match_sign: matchSign,
          avoid_sign: avoidSign,
          transit_note: `Venus in ${dossier.transits.venus.sign} · ${dossier.transits.moon.phase} in ${dossier.transits.moon.sign}`,
          romantic_match: {
            name: matchName,
            entity_type: matchEntityType,
            origin: String(
              rawMatch.origin || portrait.description || "Certified Icon"
            ).trim(),
            compatibility_percent,
            why_you_click: String(rawMatch.why_you_click || "").trim(),
            date_vibe: String(
              rawMatch.date_vibe || "Late-night snacks & zero small talk"
            ).trim(),
            imageUrl: portrait.imageUrl,
          },
        },
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post("/api/eightball", async (req, res) => {
    try {
      const {
        question,
        name = "",
        birthDate = "",
        birthTime = "",
        birthPlace = "",
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
      } = req.body ?? {};

      if (typeof question !== "string" || !question.trim()) {
        return res
          .status(400)
          .json({ error: "Ask a question so Tsuki can judge it." });
      }
      if (
        !ZODIAC_SIGNS.has(sunSign) ||
        !ZODIAC_SIGNS.has(moonSign) ||
        !ZODIAC_SIGNS.has(risingSign)
      ) {
        return res
          .status(400)
          .json({ error: "Invalid Big Three zodiac placements provided." });
      }

      const safeQuestion = question.trim().slice(0, 180);
      const { safeTodayKey } = getSafeToday();
      const dossier = buildChartDossier({
        name,
        birthDate,
        birthTime,
        birthPlace,
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
        todayKey: safeTodayKey,
        isReroll: true,
      });

      const systemInstruction = [
        VOICE_AND_OBJECTIVITY_RULES,
        "You are inside a Cosmic 8-Ball. Give an objective verdict grounded in today's real transits + their natal chart — YES when the transits back them up, NO when it's a trap, CHAOTIC_MAYBE when it's genuinely mixed.",
        'NEVER say plain "Yes", "No", or "Maybe" in "answer" — write a punchy 3-6 word verdict (swearing welcome!).',
        "In cosmic_excuse, give 1 super crisp, plain-English reason (max 16 words) that anyone gets instantly.",
        "Return compact valid JSON matching the schema.",
      ].join("\n");

      const userPrompt = [
        `Question: "${safeQuestion}"`,
        dossier.summaryBlock,
        'Fields: verdict ("YES"|"NO"|"CHAOTIC_MAYBE"), answer (3-6 funny blunt words), cosmic_excuse (1 crisp plain-English sentence, max 16 words).',
      ].join("\n");

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: FAST_MODEL,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
          temperature: 1.05,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              verdict: {
                type: "string",
                enum: ["YES", "NO", "CHAOTIC_MAYBE"],
              },
              answer: { type: "string" },
              cosmic_excuse: { type: "string" },
            },
            required: ["verdict", "answer", "cosmic_excuse"],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: "The void dropped your call. Try shaking again.",
        });
      }

      const parsed = JSON.parse(stripMarkdownFences(rawText)) as Record<
        string,
        unknown
      >;
      const rawVerdict = String(parsed.verdict || "CHAOTIC_MAYBE")
        .toUpperCase()
        .trim();
      const verdict =
        rawVerdict === "YES" ||
        rawVerdict === "NO" ||
        rawVerdict === "CHAOTIC_MAYBE"
          ? rawVerdict
          : rawVerdict.includes("YES")
            ? "YES"
            : rawVerdict.includes("NO")
              ? "NO"
              : "CHAOTIC_MAYBE";

      return res.json({
        verdict,
        answer: String(
          parsed.answer || "Hell yeah, run that shit"
        ).trim(),
        cosmic_excuse: String(parsed.cosmic_excuse || "").trim(),
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BLAME TSUKI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
