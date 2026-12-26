import type {
  DailyCelebrityData,
  DailyRoastData,
  DailySongData,
  DailyVibeData,
  EightBallResult,
  LoveLifeData,
  LovePreferences,
  UserProfile,
} from "../types";

function buildChartPayload(profile: UserProfile) {
  return {
    name: profile.name,
    birthDate: profile.birthDate,
    birthTime: profile.birthTime,
    birthPlace: profile.birthPlace,
    sunSign: profile.sunSign,
    moonSign: profile.moonSign,
    risingSign: profile.risingSign,
    sunDegree: profile.sunDegree,
    moonDegree: profile.moonDegree,
    risingDegree: profile.risingDegree,
  };
}

export async function fetchDailyRoast(params: {
  profile: UserProfile;
  todayFormatted: string;
  todayKey: string;
  isReroll?: boolean;
  signal?: AbortSignal;
}): Promise<{
  roast: DailyRoastData;
  gifUrl: string | null;
  gifTitle: string | null;
}> {
  const response = await fetch("/api/roast", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...buildChartPayload(params.profile),
      todayFormatted: params.todayFormatted,
      todayKey: params.todayKey,
      isReroll: Boolean(params.isReroll),
    }),
    signal: params.signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `Something cosmic went sideways (HTTP ${response.status}). Try again.`
    );
  }

  return {
    roast: data.roast as DailyRoastData,
    gifUrl: typeof data.gifUrl === "string" ? data.gifUrl : null,
    gifTitle: typeof data.gifTitle === "string" ? data.gifTitle : null,
  };
}

export async function fetchGifFallback(params: {
  query: string;
  signal?: AbortSignal;
}): Promise<{ gifUrl: string | null; gifTitle: string | null }> {
  const url = new URL("/api/gif", window.location.origin);
  url.searchParams.set("q", params.query);

  const response = await fetch(url.toString(), { signal: params.signal });
  if (!response.ok) return { gifUrl: null, gifTitle: null };
  const data = await response.json().catch(() => ({}));
  return {
    gifUrl: typeof data.gifUrl === "string" ? data.gifUrl : null,
    gifTitle: typeof data.gifTitle === "string" ? data.gifTitle : null,
  };
}

export async function fetchDailyVibe(params: {
  profile: UserProfile;
  todayFormatted: string;
  todayKey: string;
  isReroll?: boolean;
  signal?: AbortSignal;
}): Promise<DailyVibeData> {
  const response = await fetch("/api/daily-vibe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...buildChartPayload(params.profile),
      todayFormatted: params.todayFormatted,
      todayKey: params.todayKey,
      isReroll: Boolean(params.isReroll),
    }),
    signal: params.signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `Could not pull today's vibe card (HTTP ${response.status}).`
    );
  }

  return data.vibe as DailyVibeData;
}

export async function fetchDailyCelebrity(params: {
  profile: UserProfile;
  todayFormatted: string;
  todayKey: string;
  isReroll?: boolean;
  excludeName?: string;
  signal?: AbortSignal;
}): Promise<DailyCelebrityData> {
  const response = await fetch("/api/daily-celebrity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...buildChartPayload(params.profile),
      todayFormatted: params.todayFormatted,
      todayKey: params.todayKey,
      isReroll: Boolean(params.isReroll),
      excludeName: params.excludeName ?? "",
    }),
    signal: params.signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `Could not fetch Celebrity of the Day (HTTP ${response.status}).`
    );
  }

  return data.celebrity as DailyCelebrityData;
}

export async function fetchDailySong(params: {
  profile: UserProfile;
  todayFormatted: string;
  todayKey: string;
  isReroll?: boolean;
  excludeTrack?: string;
  signal?: AbortSignal;
}): Promise<DailySongData> {
  const response = await fetch("/api/daily-song", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...buildChartPayload(params.profile),
      todayFormatted: params.todayFormatted,
      todayKey: params.todayKey,
      isReroll: Boolean(params.isReroll),
      excludeTrack: params.excludeTrack ?? "",
    }),
    signal: params.signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `Could not curate today's song (HTTP ${response.status}).`
    );
  }

  return data.song as DailySongData;
}

export async function fetchLoveLife(params: {
  profile: UserProfile;
  lovePrefs: LovePreferences;
  todayFormatted: string;
  todayKey: string;
  isReroll?: boolean;
  signal?: AbortSignal;
}): Promise<LoveLifeData> {
  const response = await fetch("/api/love-life", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...buildChartPayload(params.profile),
      genderIdentity: params.lovePrefs.genderIdentity,
      sexualOrientation: params.lovePrefs.sexualOrientation,
      todayFormatted: params.todayFormatted,
      todayKey: params.todayKey,
      isReroll: Boolean(params.isReroll),
    }),
    signal: params.signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `Cupid dropped the signal (HTTP ${response.status}).`
    );
  }

  return data.love as LoveLifeData;
}

export async function fetchEightBallAnswer(params: {
  question: string;
  profile: UserProfile;
  signal?: AbortSignal;
}): Promise<EightBallResult> {
  const response = await fetch("/api/eightball", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: params.question,
      ...buildChartPayload(params.profile),
    }),
    signal: params.signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `The void dropped your call (HTTP ${response.status}). Try shaking again.`
    );
  }

  return data as EightBallResult;
}
