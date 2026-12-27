import {
  DEFAULT_GOOFY_AVATAR_ID,
  isValidGoofyAvatarId,
} from "../components/GoofyAvatars";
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

const PROFILE_KEY = "blame_tsuki_profile_v4";
const ROAST_CACHE_KEY = "blame_tsuki_roast_cache_v7";
const VIBE_CACHE_KEY = "blame_tsuki_vibe_cache_v5";
const LOVE_CACHE_KEY = "blame_tsuki_love_cache_v4";
const LOVE_PREFS_KEY = "blame_tsuki_love_prefs_v1";
const CELEBRITY_CACHE_KEY = "blame_tsuki_celeb_cache_v5";
const SONG_CACHE_KEY = "blame_tsuki_song_cache_v3";
const AUDIO_PREFS_KEY = "blame_tsuki_audio_prefs_v2";
const GUEST_FRIENDS_KEY = "blame_tsuki_guest_friends_v1";
const GUEST_STREAKS_KEY = "blame_tsuki_guest_streaks_v1";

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

export function loadProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (!parsed.sunSign || !parsed.moonSign || !parsed.risingSign) return null;
    const avatarType =
      parsed.avatarType === "upload" &&
      typeof parsed.avatarDataUrl === "string" &&
      parsed.avatarDataUrl.startsWith("data:image/")
        ? "upload"
        : "icon";
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      avatarType,
      avatarIconId: isValidGoofyAvatarId(parsed.avatarIconId)
        ? parsed.avatarIconId
        : DEFAULT_GOOFY_AVATAR_ID,
      avatarDataUrl: avatarType === "upload" ? parsed.avatarDataUrl ?? "" : "",
      friendCode:
        typeof parsed.friendCode === "string" ? parsed.friendCode : "",
      birthDate:
        typeof parsed.birthDate === "string" ? parsed.birthDate : "2002-08-14",
      birthTime:
        typeof parsed.birthTime === "string" ? parsed.birthTime : "14:30",
      birthPlace:
        typeof parsed.birthPlace === "string" ? parsed.birthPlace : "",
      latitude: typeof parsed.latitude === "number" ? parsed.latitude : 19.076,
      longitude:
        typeof parsed.longitude === "number" ? parsed.longitude : 72.8777,
      timezone: typeof parsed.timezone === "string" ? parsed.timezone : "UTC",
      sunSign: parsed.sunSign,
      moonSign: parsed.moonSign,
      risingSign: parsed.risingSign,
      sunDegree:
        typeof parsed.sunDegree === "number" ? parsed.sunDegree : undefined,
      moonDegree:
        typeof parsed.moonDegree === "number" ? parsed.moonDegree : undefined,
      risingDegree:
        typeof parsed.risingDegree === "number"
          ? parsed.risingDegree
          : undefined,
    };
  } catch {
    return null;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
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
  try {
    localStorage.setItem(GUEST_FRIENDS_KEY, JSON.stringify(friends));
  } catch {
    // Ignore storage quota errors
  }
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
  try {
    localStorage.setItem(GUEST_STREAKS_KEY, JSON.stringify(streaks));
  } catch {
    // Ignore storage quota errors
  }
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
  try {
    localStorage.setItem(LOVE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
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
      parsed.roast
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedRoast(entry: CachedRoast): void {
  try {
    localStorage.setItem(ROAST_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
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
  try {
    localStorage.setItem(VIBE_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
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
  try {
    localStorage.setItem(CELEBRITY_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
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
  try {
    localStorage.setItem(SONG_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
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
  try {
    localStorage.setItem(LOVE_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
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
  try {
    localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function clearAllDailyCaches(): void {
  try {
    localStorage.removeItem(ROAST_CACHE_KEY);
    localStorage.removeItem(VIBE_CACHE_KEY);
    localStorage.removeItem(LOVE_CACHE_KEY);
    localStorage.removeItem(CELEBRITY_CACHE_KEY);
    localStorage.removeItem(SONG_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}
