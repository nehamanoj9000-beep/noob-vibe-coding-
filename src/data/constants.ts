import type { CitySuggestion, VibeArtKey, ZodiacSign } from "../types";

export const ZODIAC_LIST: Array<{
  sign: ZodiacSign;
  symbol: string;
  element: "Fire" | "Earth" | "Air" | "Water";
}> = [
  { sign: "Aries", symbol: "♈", element: "Fire" },
  { sign: "Taurus", symbol: "♉", element: "Earth" },
  { sign: "Gemini", symbol: "♊", element: "Air" },
  { sign: "Cancer", symbol: "♋", element: "Water" },
  { sign: "Leo", symbol: "♌", element: "Fire" },
  { sign: "Virgo", symbol: "♍", element: "Earth" },
  { sign: "Libra", symbol: "♎", element: "Air" },
  { sign: "Scorpio", symbol: "♏", element: "Water" },
  { sign: "Sagittarius", symbol: "♐", element: "Fire" },
  { sign: "Capricorn", symbol: "♑", element: "Earth" },
  { sign: "Aquarius", symbol: "♒", element: "Air" },
  { sign: "Pisces", symbol: "♓", element: "Water" },
];

export const ZODIAC_SYMBOLS: Record<ZodiacSign, string> = Object.fromEntries(
  ZODIAC_LIST.map((item) => [item.sign, item.symbol])
) as Record<ZodiacSign, string>;

export const ZODIAC_ORDER: ZodiacSign[] = ZODIAC_LIST.map((item) => item.sign);

export const GENDER_IDENTITY_OPTIONS = [
  "Woman",
  "Man",
  "Non-binary",
  "Genderqueer / Genderfluid",
  "Trans Woman",
  "Trans Man",
  "Agender",
  "Two-Spirit",
  "Prefer not to say",
  "Custom",
] as const;

export const SEXUAL_ORIENTATION_OPTIONS = [
  "Straight / Heterosexual",
  "Gay",
  "Lesbian",
  "Bisexual",
  "Pansexual",
  "Queer",
  "Asexual / Ace-spec",
  "Aromantic / Aro-spec",
  "Demisexual",
  "Omnisexual",
  "Questioning / Open",
  "Prefer not to say",
  "Custom",
] as const;

export const TAGLINES = [
  "Real transits. Unfiltered mouth.",
  "Blame the sky. Claim your wins.",
  "Actual astrology, zero bullshit.",
  "Unhinged honesty, real advice.",
  "Your daily sky report, uncensored.",
];

export const ROAST_LOADING_MESSAGES = [
  "Reading today's live transits...",
  "Checking your cosmic wins & traps...",
  "Tsuki is getting brutally honest...",
];

export const VIBE_LOADING_MESSAGES = [
  "Checking today's planetary weather...",
  "Pulling your real-time Day Card...",
  "Rendering today's cosmic mood...",
];

export const CELEBRITY_LOADING_MESSAGES = [
  "Scanning history & fiction for your twin...",
  "Matching today's transits to an icon...",
  "Pulling the global receipts...",
];

export const LOVE_LOADING_MESSAGES = [
  "Checking today's Venus & Moon transits...",
  "Finding your romantic match...",
  "Scanning real chemistry & watch-outs...",
];

export const EIGHTBALL_LOADING_MESSAGES = [
  "Checking today's sky for a real answer...",
  "Shaking the cosmic void...",
  "Consulting your Big Three...",
];

export const EIGHTBALL_PLACEHOLDERS = [
  "Should I shoot my shot today?",
  "Is this big purchase actually smart?",
  "Should I ask for what I deserve?",
  "Can I skip this meeting cleanly?",
  "Should I trust my gut on this?",
];

export const EIGHTBALL_QUICK_PROMPTS = [
  "Should I make the first move?",
  "Is today lucky for a bold risk?",
  "Should I say what I'm really thinking?",
  "Can I cancel my plans guilt-free?",
];

export const EIGHTBALL_PROMPT_TIERS: Array<{
  label: string;
  colorClass: string;
  prompts: string[];
}> = [
  {
    label: "LVL 1 · MILD",
    colorClass:
      "bg-[#0369a1]/12 dark:bg-[#38f9ff]/20 text-accent-cyan border-[#0369a1]/40 dark:border-[#38f9ff]/50",
    prompts: EIGHTBALL_QUICK_PROMPTS,
  },
  {
    label: "LVL 2 · PETTY",
    colorClass:
      "bg-[#4d9900]/12 dark:bg-[#c8ff2e]/20 text-accent-lime border-[#4d9900]/40 dark:border-[#c8ff2e]/50",
    prompts: [
      "Should I leave them on read for 6 hours just to build character?",
      "Should I post a suspiciously hot selfie knowing my ex's friend watches?",
      "Should I 'accidentally' reply-all to expose who broke the spreadsheet?",
      "Should I mute the group chat and pretend I joined a silent monastery?",
      "Should I Venmo request them $4.50 from three months ago out of principle?",
      "Should I buy the overpriced iced latte and call it emotional infrastructure?",
    ],
  },
  {
    label: "LVL 3 · UNHINGED",
    colorClass:
      "bg-[#a16207]/12 dark:bg-[#ffe45e]/20 text-accent-yellow border-[#a16207]/40 dark:border-[#ffe45e]/50",
    prompts: [
      "Should I text my situationship 'we need to talk' then turn my phone off for 45 mins?",
      "Should I fake a frozen Zoom screen while making dead eye contact?",
      "Should I walk in 20 minutes late holding a fresh iced coffee like nothing happened?",
      "Should I plant a tiny harmless rumor at brunch just to find the snitch?",
      "Should I move my coworker's stapler 2 inches to the left every Tuesday?",
      "Should I reply 'per my last email' in 14pt bold crimson font?",
    ],
  },
  {
    label: "LVL 4 · MENACE",
    colorClass:
      "bg-[#c2410c]/12 dark:bg-[#ff9f1c]/20 text-accent-amber border-[#c2410c]/40 dark:border-[#ff9f1c]/50",
    prompts: [
      "Should I like their ex's 2019 beach photo at 2:14 AM and never explain?",
      "Should I book a one-way flight to Lisbon before checking my bank account?",
      "Should I send an 11-second voice note that is just ominous sighing?",
      "Should I RSVP 'Yes' to the wedding purely to steal the floral centerpiece?",
      "Should I tell the person who ghosted me that I married a French pastry chef?",
      "Should I leave a mysterious 3-star review on my hater's favorite brunch spot?",
    ],
  },
  {
    label: "LVL 5 · DIABOLICAL",
    colorClass:
      "bg-[#be185d]/12 dark:bg-[#ff4fd8]/20 text-accent-pink border-[#be185d]/45 dark:border-[#ff4fd8]/60",
    prompts: [
      "Should I make a burner LinkedIn just to endorse my rival for 'Microsoft Paint'?",
      "Should I Venmo my ex $0.01 on their birthday with the memo 'keep the change'?",
      "Should I walk into my nemesis's coffee shop in a trench coat and order hot water?",
      "Should I whisper 'the prophecy is near' to the loudest person in the elevator?",
      "Should I debut a fake Italian accent at the party and commit to it for 4 hours?",
      "Should I answer spam calls in a haunted Victorian orphan voice until they cry?",
    ],
  },
  {
    label: "LVL 6 · SUPERVILLAIN",
    colorClass:
      "bg-[#be123c]/14 dark:bg-[#ff2a55]/25 text-accent-rose border-[#be123c]/50 dark:border-[#ff2a55]/70",
    prompts: [
      "Should I buy my nemesis's full-name domain and redirect it to a wet pigeon?",
      "Should I show up to casual coffee in velvet black-tie with a locked briefcase?",
      "Should I hire a Mariachi band to follow my situationship into Trader Joe's?",
      "Should I send my boss a calendar invite called 'Final Reckoning' with no agenda?",
      "Should I move to a coastal lighthouse, go by 'The Count', and ghost everyone?",
      "Should I anonymously mail my hater a glitter envelope with one lukewarm soup recipe?",
    ],
  },
];

export const MOOD_BADGES = [
  { emoji: "💅", label: "Unbothered & Aligned" },
  { emoji: "⚡", label: "Main Character Momentum" },
  { emoji: "🦝", label: "Sharp Midnight Strategist" },
  { emoji: "🪩", label: "Certified Cosmic Menace" },
  { emoji: "🕯️", label: "Protecting Your Peace" },
  { emoji: "🛸", label: "Operating on Higher Transits" },
];

export const VIBE_ART_MAP: Record<
  VibeArtKey,
  { src: string; alt: string; accent: string; tag: string }
> = {
  villain_throne: {
    src: "/src/assets/images/vibe_villain_throne_1798276304933.jpg",
    alt: "Pixel-art cosmic throne floating in a neon starry void",
    accent: "#ff4fd8",
    tag: "COMMANDING ENERGY",
  },
  chaotic_coffee: {
    src: "/src/assets/images/vibe_chaotic_coffee_1798276305372.jpg",
    alt: "Pixel-art neon cosmic coffee mug overflowing with lightning",
    accent: "#c8ff2e",
    tag: "HIGH VOLTAGE",
  },
  burning_bridge: {
    src: "/src/assets/images/vibe_burning_bridge_1798276308169.jpg",
    alt: "Pixel-art neon bridge glowing under a purple moon",
    accent: "#ff2a55",
    tag: "CRISP BOUNDARIES",
  },
  delulu_clouds: {
    src: "/src/assets/images/vibe_delulu_clouds_1798276305353.jpg",
    alt: "Pixel-art pastel neon cosmic clouds with floating stars",
    accent: "#38f9ff",
    tag: "DREAMY FLOW",
  },
  midnight_spiral: {
    src: "/src/assets/images/vibe_midnight_spiral_1798276307633.jpg",
    alt: "Pixel-art glowing midnight vortex spiral with neon planets",
    accent: "#c084fc",
    tag: "DEEP CLARITY",
  },
  unbothered_ufo: {
    src: "/src/assets/images/vibe_unbothered_ufo_1798276308471.jpg",
    alt: "Pixel-art neon UFO beaming up into peaceful deep space",
    accent: "#ffe45e",
    tag: "PEACEFULLY UNBOTHERED",
  },
  money_magnet: {
    src: "/src/assets/images/vibe_money_magnet_1798282734142.jpg",
    alt: "Pixel-art neon cosmic arcade slot machine and treasure chest bursting with glowing coins",
    accent: "#c8ff2e",
    tag: "COSMIC JACKPOT",
  },
  spotlight_stage: {
    src: "/src/assets/images/vibe_spotlight_stage_1798282734956.jpg",
    alt: "Pixel-art cosmic rooftop disco stage with neon laser beams and glowing disco ball",
    accent: "#ff4fd8",
    tag: "MAIN STAGE MAGNETISM",
  },
  cozy_recharge: {
    src: "/src/assets/images/vibe_cozy_recharge_1798282732857.jpg",
    alt: "Pixel-art midnight rooftop ramen nook with a sleeping black cat under a glowing purple moon",
    accent: "#c084fc",
    tag: "COZY RECHARGE",
  },
  rocket_launch: {
    src: "/src/assets/images/vibe_rocket_launch_1798282736592.jpg",
    alt: "Pixel-art neon rocket blasting through golden Saturn rings and electric lime clouds",
    accent: "#38f9ff",
    tag: "FULL SEND LAUNCH",
  },
  wizard_desk: {
    src: "/src/assets/images/vibe_wizard_desk_1798282736082.jpg",
    alt: "Pixel-art mystical floating cosmic desk with glowing spellbooks, computer, and constellations",
    accent: "#ffe45e",
    tag: "GENIUS MODE",
  },
  storm_surfer: {
    src: "/src/assets/images/vibe_storm_surfer_1798282736365.jpg",
    alt: "Pixel-art neon hoverboard surfer riding a giant electric cosmic wave under a golden crescent moon",
    accent: "#38f9ff",
    tag: "SURFING THE HEAT",
  },
};

export const CURATED_CITIES: CitySuggestion[] = [
  { label: "Mumbai, Maharashtra, India", city: "Mumbai", region: "Maharashtra", country: "India", latitude: 19.076, longitude: 72.8777, timezone: "Asia/Kolkata" },
  { label: "New Delhi, Delhi, India", city: "New Delhi", region: "Delhi", country: "India", latitude: 28.6139, longitude: 77.209, timezone: "Asia/Kolkata" },
  { label: "Delhi, India", city: "Delhi", region: "Delhi", country: "India", latitude: 28.7041, longitude: 77.1025, timezone: "Asia/Kolkata" },
  { label: "Bengaluru, Karnataka, India", city: "Bengaluru", region: "Karnataka", country: "India", latitude: 12.9716, longitude: 77.5946, timezone: "Asia/Kolkata" },
  { label: "Bangalore, Karnataka, India", city: "Bangalore", region: "Karnataka", country: "India", latitude: 12.9716, longitude: 77.5946, timezone: "Asia/Kolkata" },
  { label: "Hyderabad, Telangana, India", city: "Hyderabad", region: "Telangana", country: "India", latitude: 17.385, longitude: 78.4867, timezone: "Asia/Kolkata" },
  { label: "Chennai, Tamil Nadu, India", city: "Chennai", region: "Tamil Nadu", country: "India", latitude: 13.0827, longitude: 80.2707, timezone: "Asia/Kolkata" },
  { label: "Kolkata, West Bengal, India", city: "Kolkata", region: "West Bengal", country: "India", latitude: 22.5726, longitude: 88.3639, timezone: "Asia/Kolkata" },
  { label: "Pune, Maharashtra, India", city: "Pune", region: "Maharashtra", country: "India", latitude: 18.5204, longitude: 73.8567, timezone: "Asia/Kolkata" },
  { label: "Ahmedabad, Gujarat, India", city: "Ahmedabad", region: "Gujarat", country: "India", latitude: 23.0225, longitude: 72.5714, timezone: "Asia/Kolkata" },
  { label: "Jaipur, Rajasthan, India", city: "Jaipur", region: "Rajasthan", country: "India", latitude: 26.9124, longitude: 75.7873, timezone: "Asia/Kolkata" },
  { label: "Chandigarh, India", city: "Chandigarh", country: "India", latitude: 30.7333, longitude: 76.7794, timezone: "Asia/Kolkata" },
  { label: "Kochi, Kerala, India", city: "Kochi", region: "Kerala", country: "India", latitude: 9.9312, longitude: 76.2673, timezone: "Asia/Kolkata" },
  { label: "New York, New York, United States", city: "New York", region: "New York", country: "United States", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" },
  { label: "Los Angeles, California, United States", city: "Los Angeles", region: "California", country: "United States", latitude: 34.0522, longitude: -118.2437, timezone: "America/Los_Angeles" },
  { label: "San Francisco, California, United States", city: "San Francisco", region: "California", country: "United States", latitude: 37.7749, longitude: -122.4194, timezone: "America/Los_Angeles" },
  { label: "Chicago, Illinois, United States", city: "Chicago", region: "Illinois", country: "United States", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" },
  { label: "Austin, Texas, United States", city: "Austin", region: "Texas", country: "United States", latitude: 30.2672, longitude: -97.7431, timezone: "America/Chicago" },
  { label: "Miami, Florida, United States", city: "Miami", region: "Florida", country: "United States", latitude: 25.7617, longitude: -80.1918, timezone: "America/New_York" },
  { label: "Seattle, Washington, United States", city: "Seattle", region: "Washington", country: "United States", latitude: 47.6062, longitude: -122.3321, timezone: "America/Los_Angeles" },
  { label: "London, England, United Kingdom", city: "London", region: "England", country: "United Kingdom", latitude: 51.5072, longitude: -0.1276, timezone: "Europe/London" },
  { label: "Paris, France", city: "Paris", country: "France", latitude: 48.8566, longitude: 2.3522, timezone: "Europe/Paris" },
  { label: "Berlin, Germany", city: "Berlin", country: "Germany", latitude: 52.52, longitude: 13.405, timezone: "Europe/Berlin" },
  { label: "Amsterdam, Netherlands", city: "Amsterdam", country: "Netherlands", latitude: 52.3676, longitude: 4.9041, timezone: "Europe/Amsterdam" },
  { label: "Tokyo, Japan", city: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" },
  { label: "Seoul, South Korea", city: "Seoul", country: "South Korea", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" },
  { label: "Singapore, Singapore", city: "Singapore", country: "Singapore", latitude: 1.3521, longitude: 103.8198, timezone: "Asia/Singapore" },
  { label: "Dubai, United Arab Emirates", city: "Dubai", country: "United Arab Emirates", latitude: 25.2048, longitude: 55.2708, timezone: "Asia/Dubai" },
  { label: "Toronto, Ontario, Canada", city: "Toronto", region: "Ontario", country: "Canada", latitude: 43.6532, longitude: -79.3832, timezone: "America/Toronto" },
  { label: "Vancouver, British Columbia, Canada", city: "Vancouver", region: "British Columbia", country: "Canada", latitude: 49.2827, longitude: -123.1207, timezone: "America/Vancouver" },
  { label: "Sydney, New South Wales, Australia", city: "Sydney", region: "New South Wales", country: "Australia", latitude: -33.8688, longitude: 151.2093, timezone: "Australia/Sydney" },
  { label: "Melbourne, Victoria, Australia", city: "Melbourne", region: "Victoria", country: "Australia", latitude: -37.8136, longitude: 144.9631, timezone: "Australia/Melbourne" },
  { label: "Sao Paulo, Brazil", city: "Sao Paulo", country: "Brazil", latitude: -23.5505, longitude: -46.6333, timezone: "America/Sao_Paulo" },
  { label: "Mexico City, Mexico", city: "Mexico City", country: "Mexico", latitude: 19.4326, longitude: -99.1332, timezone: "America/Mexico_City" },
  { label: "Manila, Philippines", city: "Manila", country: "Philippines", latitude: 14.5995, longitude: 120.9842, timezone: "Asia/Manila" },
  { label: "Jakarta, Indonesia", city: "Jakarta", country: "Indonesia", latitude: -6.2088, longitude: 106.8456, timezone: "Asia/Jakarta" },
  { label: "Bangkok, Thailand", city: "Bangkok", country: "Thailand", latitude: 13.7563, longitude: 100.5018, timezone: "Asia/Bangkok" },
];
