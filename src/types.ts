export type ZodiacSign =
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

export type ActiveTab =
  | "daily-roast"
  | "daily-vibe"
  | "celebrity"
  | "love-life"
  | "cosmic-8ball"
  | "chart";

export type EightBallVerdict = "YES" | "NO" | "CHAOTIC_MAYBE";

export type EntityType = "REAL" | "FICTIONAL";

export type VibeArtKey =
  | "villain_throne"
  | "chaotic_coffee"
  | "burning_bridge"
  | "delulu_clouds"
  | "midnight_spiral"
  | "unbothered_ufo"
  | "money_magnet"
  | "spotlight_stage"
  | "cozy_recharge"
  | "rocket_launch"
  | "wizard_desk"
  | "storm_surfer";

export interface UserProfile {
  name: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  latitude: number;
  longitude: number;
  timezone: string;
  sunSign: ZodiacSign;
  moonSign: ZodiacSign;
  risingSign: ZodiacSign;
  sunDegree?: number;
  moonDegree?: number;
  risingDegree?: number;
}

export interface LovePreferences {
  genderIdentity: string;
  sexualOrientation: string;
}

export interface BigThreeResult {
  sunSign: ZodiacSign;
  moonSign: ZodiacSign;
  risingSign: ZodiacSign;
  sunDegree: number;
  moonDegree: number;
  risingDegree: number;
}

export interface CitySuggestion {
  label: string;
  city: string;
  region?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface DailyRoastData {
  headline: string;
  roast: string;
  cosmic_win: string;
  cosmic_watchout: string;
  do_quest: string;
  dont_quest: string;
  transit_summary?: string;
  alignment_score?: number;
  gif_search_query: string;
}

export interface CachedRoast {
  dateKey: string;
  chartSignature: string;
  roast: DailyRoastData;
  gifUrl: string | null;
  gifTitle: string | null;
  generatedAt: number;
}

export interface DailyVibeData {
  art_key: VibeArtKey;
  vibe_title: string;
  quote: string;
  summary: string;
  cursed_item: string;
  chaos_score: number;
  vibe_meter_label?: string;
  scene_tag?: string;
  transit_note?: string;
}

export interface CachedDailyVibe {
  dateKey: string;
  chartSignature: string;
  vibe: DailyVibeData;
  generatedAt: number;
}

export interface DailyCelebrityData {
  name: string;
  entity_type: EntityType;
  country_or_era: string;
  category: string;
  vibe_match_percent: number;
  why_they_match: string;
  iconic_energy_quote: string;
  practical_takeaway: string;
  imageUrl: string | null;
  wikiUrl: string | null;
}

export interface CachedDailyCelebrity {
  dateKey: string;
  chartSignature: string;
  celebrity: DailyCelebrityData;
  generatedAt: number;
}

export interface DailySongData {
  trackName: string;
  artistName: string;
  vibe_label: string;
  why_this_song: string;
  youtubeVideoId: string | null;
  previewUrl: string | null;
  artworkUrl: string | null;
  trackViewUrl: string | null;
}

export interface CachedDailySong {
  dateKey: string;
  chartSignature: string;
  song: DailySongData;
  generatedAt: number;
}

export interface RomanticMatchData {
  name: string;
  entity_type: EntityType;
  origin: string;
  compatibility_percent: number;
  why_you_click: string;
  date_vibe: string;
  imageUrl: string | null;
}

export interface LoveLifeData {
  headline: string;
  love_quote: string;
  real_advice: string;
  green_flag: string;
  red_flag: string;
  match_sign: ZodiacSign;
  avoid_sign: ZodiacSign;
  transit_note?: string;
  romantic_match: RomanticMatchData;
}

export interface CachedLoveLife {
  dateKey: string;
  chartSignature: string;
  prefsSignature: string;
  love: LoveLifeData;
  generatedAt: number;
}

export interface EightBallResult {
  verdict: EightBallVerdict;
  answer: string;
  cosmic_excuse: string;
}

export interface EightBallHistoryItem {
  id: string;
  question: string;
  result: EightBallResult;
}
