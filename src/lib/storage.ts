import type {
  CachedDailyCelebrity,
  CachedDailySong,
  CachedDailyVibe,
  CachedLoveLife,
  CachedRoast,
  FriendProfile,
  LovePreferences,
  StreakData,
  UserProfile,
} from "../types";

const KEY_PREFIX = "blame_tsuki_";
const ROAST_CACHE_KEY = "blame_tsuki_roast_cache_v7";
const VIBE_CACHE_KEY = "blame_tsuki_vibe_cache_v5";
const LOVE_CACHE_KEY = "blame_tsuki_love_cache_v5";
const LOVE_PREFS_KEY = "blame_tsuki_love_prefs_v1";
const CELEBRITY_CACHE_KEY = "blame_tsuki_celeb_cache_v5";
const SONG_CACHE_KEY = "blame_tsuki_song_cache_v3";
const AUDIO_PREFS_KEY = "blame_tsuki_audio_prefs_v2";
const GUEST_FRIENDS_KEY = "blame_tsuki_guest_friends_v1";
const GUEST_STREAKS_KEY = "blame_tsuki_guest_streaks_v1";
const DISMISSED_NOTIFS_KEY = "blame_tsuki_dismissed_notifs_v1";
const THEME_KEY = "blame_tsuki_theme_v1";

const DAILY_CACHE_KEYS = [
  ROAST_CACHE_KEY,
  VIBE_CACHE_KEY,
  LOVE_CACHE_KEY,
  CELEBRITY_CACHE_KEY,
  SONG_CACHE_KEY,
] as const;

const ACTIVE_STORAGE_KEYS = new Set<string>([
  ...DAILY_CACHE_KEYS,
  LOVE_PREFS_KEY,
  AUDIO_PREFS_KEY,
  GUEST_FRIENDS_KEY,
  GUEST_STREAKS_KEY,
  DISMISSED_NOTIFS_KEY,
  THEME_KEY,
]);

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

export function getTodayFormatted(): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

export function getChartSignature(profile: UserProfile): string {
  return [
    profile.name.trim(),
    profile.birthDate,
    profile.birthTime,
    profile.birthPlace.trim(),
    profile.sunSign,
    profile.moonSign,
    profile.risingSign,
  ].join("|");
}

export function getLovePrefsSignature(prefs: LovePreferences): string {
  return `${prefs.genderIdentity.trim()}|${prefs.sexualOrientation.trim()}`;
}

/**
 * Removes obsolete legacy versioned keys (e.g. old v1..v6 caches) and expired
 * daily cache entries from previous days so localStorage stays lean and fast.
 */
export function pruneStaleCaches(): void {
  try {
    const todayKey = getTodayKey();
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(KEY_PREFIX)) continue;
      if (!ACTIVE_STORAGE_KEYS.has(key)) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }

    for (const key of DAILY_CACHE_KEYS) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as { dateKey?: unknown };
        if (parsed.dateKey !== todayKey) {
          localStorage.removeItem(key);
        }
      } catch {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access restrictions (e.g. strict private browsing)
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Recover from quota pressure by pruning stale caches and retrying once
    pruneStaleCaches();
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore unrecoverable storage quota errors
    }
  }
}

export function loadGuestFriends(): FriendProfile[] {
  try {
    const raw = localStorage.getItem(GUEST_FRIENDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FriendProfile[]) : [];
  } catch {
    return [];
  }
}

export function saveGuestFriends(friends: FriendProfile[]): void {
  safeSetItem(GUEST_FRIENDS_KEY, JSON.stringify(friends));
}

export function loadGuestStreaks(): StreakData | null {
  try {
    const raw = localStorage.getItem(GUEST_STREAKS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StreakData>;
    if (!Array.isArray(parsed.checkInDates)) return null;
    return {
      checkInDates: parsed.checkInDates,
      restoredDates: Array.isArray(parsed.restoredDates)
        ? parsed.restoredDates
        : [],
      currentStreak:
        typeof parsed.currentStreak === "number" ? parsed.currentStreak : 0,
      longestStreak:
        typeof parsed.longestStreak === "number" ? parsed.longestStreak : 0,
      lastCheckInDate:
        typeof parsed.lastCheckInDate === "string"
          ? parsed.lastCheckInDate
          : "",
    };
  } catch {
    return null;
  }
}

export function saveGuestStreaks(streaks: StreakData): void {
  safeSetItem(GUEST_STREAKS_KEY, JSON.stringify(streaks));
}

export function loadLovePreferences(): LovePreferences {
  try {
    const raw = localStorage.getItem(LOVE_PREFS_KEY);
    if (!raw) {
      return {
        genderIdentity: "Prefer not to say",
        sexualOrientation: "Questioning / Open",
      };
    }
    const parsed = JSON.parse(raw) as Partial<LovePreferences>;
    return {
      genderIdentity:
        typeof parsed.genderIdentity === "string" && parsed.genderIdentity.trim()
          ? parsed.genderIdentity.trim()
          : "Prefer not to say",
      sexualOrientation:
        typeof parsed.sexualOrientation === "string" &&
        parsed.sexualOrientation.trim()
          ? parsed.sexualOrientation.trim()
          : "Questioning / Open",
    };
  } catch {
    return {
      genderIdentity: "Prefer not to say",
      sexualOrientation: "Questioning / Open",
    };
  }
}

export function saveLovePreferences(prefs: LovePreferences): void {
  safeSetItem(LOVE_PREFS_KEY, JSON.stringify(prefs));
}

export function getCachedRoast(
  dateKey: string,
  chartSignature: string
): CachedRoast | null {
  try {
    const raw = localStorage.getItem(ROAST_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRoast;
    if (
      parsed.dateKey === dateKey &&
      parsed.chartSignature === chartSignature &&
      parsed.roast &&
      parsed.roast.cosmic_win &&
      parsed.roast.cosmic_watchout
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedRoast(entry: CachedRoast): void {
  safeSetItem(ROAST_CACHE_KEY, JSON.stringify(entry));
}

export function getCachedDailyVibe(
  dateKey: string,
  chartSignature: string
): CachedDailyVibe | null {
  try {
    const raw = localStorage.getItem(VIBE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDailyVibe;
    if (
      parsed.dateKey === dateKey &&
      parsed.chartSignature === chartSignature &&
      parsed.vibe
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedDailyVibe(entry: CachedDailyVibe): void {
  safeSetItem(VIBE_CACHE_KEY, JSON.stringify(entry));
}

export function getCachedDailyCelebrity(
  dateKey: string,
  chartSignature: string
): CachedDailyCelebrity | null {
  try {
    const raw = localStorage.getItem(CELEBRITY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDailyCelebrity;
    if (
      parsed.dateKey === dateKey &&
      parsed.chartSignature === chartSignature &&
      parsed.celebrity
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedDailyCelebrity(entry: CachedDailyCelebrity): void {
  safeSetItem(CELEBRITY_CACHE_KEY, JSON.stringify(entry));
}

export function getCachedDailySong(
  dateKey: string,
  chartSignature: string
): CachedDailySong | null {
  try {
    const raw = localStorage.getItem(SONG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDailySong;
    if (
      parsed.dateKey === dateKey &&
      parsed.chartSignature === chartSignature &&
      parsed.song &&
      parsed.song.youtubeVideoId
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedDailySong(entry: CachedDailySong): void {
  safeSetItem(SONG_CACHE_KEY, JSON.stringify(entry));
}

export function getCachedLoveLife(
  dateKey: string,
  chartSignature: string,
  prefsSignature: string
): CachedLoveLife | null {
  try {
    const raw = localStorage.getItem(LOVE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLoveLife;
    if (
      parsed.dateKey === dateKey &&
      parsed.chartSignature === chartSignature &&
      parsed.prefsSignature === prefsSignature &&
      parsed.love?.romantic_match
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedLoveLife(entry: CachedLoveLife): void {
  safeSetItem(LOVE_CACHE_KEY, JSON.stringify(entry));
}

export function clearLoveLifeCache(): void {
  try {
    localStorage.removeItem(LOVE_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadAudioPrefs(): { volume: number; muted: boolean } {
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { volume: 0.1, muted: false };
    const parsed = JSON.parse(raw) as { volume?: number; muted?: boolean };
    const volume =
      typeof parsed.volume === "number"
        ? Math.min(1, Math.max(0, parsed.volume))
        : 0.1;
    return { volume, muted: Boolean(parsed.muted) };
  } catch {
    return { volume: 0.1, muted: false };
  }
}

export function saveAudioPrefs(prefs: { volume: number; muted: boolean }): void {
  safeSetItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
}

export function loadDismissedNotificationIds(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_NOTIFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string").slice(-100)
      : [];
  } catch {
    return [];
  }
}

export function saveDismissedNotificationIds(ids: string[]): void {
  safeSetItem(
    DISMISSED_NOTIFS_KEY,
    JSON.stringify([...new Set(ids)].slice(-100))
  );
}

export function clearAllDailyCaches(): void {
  try {
    for (const key of DAILY_CACHE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}
