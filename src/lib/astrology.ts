import { CURATED_CITIES, ZODIAC_ORDER } from "../data/constants";
import type { BigThreeResult, CitySuggestion, ZodiacSign } from "../types";

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function longitudeToSign(lon: number): { sign: ZodiacSign; degree: number } {
  const normalized = normalizeDegrees(lon);
  const index = Math.floor(normalized / 30) % 12;
  const degree = Math.round((normalized % 30) * 10) / 10;
  return { sign: ZODIAC_ORDER[index], degree };
}

function localBirthToUtcDate(
  birthDate: string,
  birthTime: string,
  timezone: string
): Date {
  const [yearStr, monthStr, dayStr] = birthDate.split("-");
  const [hourStr = "12", minuteStr = "0"] = (birthTime || "12:00").split(":");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const hour = Number(hourStr);
  const minute = Number(minuteStr);

  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);

  const getOffsetMs = (timestamp: number): number => {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date(timestamp));

      const map: Record<string, number> = {};
      for (const part of parts) {
        if (part.type !== "literal") {
          map[part.type] = Number(part.value);
        }
      }
      const zonedUtc = Date.UTC(
        map.year,
        map.month - 1,
        map.day,
        map.hour === 24 ? 0 : map.hour,
        map.minute,
        map.second
      );
      return zonedUtc - timestamp;
    } catch {
      return 0;
    }
  };

  const refinedOffset = getOffsetMs(utcGuess - getOffsetMs(utcGuess));
  return new Date(utcGuess - refinedOffset);
}

function calculateSunLongitude(jd: number): number {
  const t = (jd - 2451545) / 36525;
  const meanLon = normalizeDegrees(
    280.46646 + 36000.76983 * t + 0.0003032 * t * t
  );
  const meanAnomaly =
    normalizeDegrees(357.52911 + 35999.05029 * t - 0.0001537 * t * t) *
    DEG_TO_RAD;

  const eqCenter =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(meanAnomaly) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * meanAnomaly) +
    0.000289 * Math.sin(3 * meanAnomaly);

  const trueLon = meanLon + eqCenter;
  const omega = (125.04 - 1934.136 * t) * DEG_TO_RAD;
  return normalizeDegrees(trueLon - 0.00569 - 0.00478 * Math.sin(omega));
}

function calculateMoonLongitude(jd: number): number {
  const t = (jd - 2451545) / 36525;
  const t2 = t * t;
  const t3 = t2 * t;
  const t4 = t3 * t;

  const lp = normalizeDegrees(
    218.3164477 +
      481267.88123421 * t -
      0.0015786 * t2 +
      t3 / 538841 -
      t4 / 65194000
  );
  const d =
    normalizeDegrees(
      297.8501921 +
        445267.1114034 * t -
        0.0018819 * t2 +
        t3 / 545868 -
        t4 / 113065000
    ) * DEG_TO_RAD;
  const m =
    normalizeDegrees(
      357.5291092 + 35999.0502909 * t - 0.0001536 * t2 + t3 / 24490000
    ) * DEG_TO_RAD;
  const mp =
    normalizeDegrees(
      134.9633964 +
        477198.8675055 * t +
        0.0087414 * t2 +
        t3 / 69699 -
        t4 / 14712000
    ) * DEG_TO_RAD;
  const f =
    normalizeDegrees(
      93.272095 +
        483202.0175233 * t -
        0.0036539 * t2 -
        t3 / 3526000 +
        t4 / 863310000
    ) * DEG_TO_RAD;

  const e = 1 - 0.002516 * t - 0.0000074 * t2;

  const sumLon =
    6.288774 * Math.sin(mp) +
    1.274027 * Math.sin(2 * d - mp) +
    0.658314 * Math.sin(2 * d) +
    0.213618 * Math.sin(2 * mp) -
    0.185116 * e * Math.sin(m) -
    0.114332 * Math.sin(2 * f) +
    0.058793 * Math.sin(2 * d - 2 * mp) +
    0.057066 * e * Math.sin(2 * d - m - mp) +
    0.053322 * Math.sin(2 * d + mp) +
    0.045758 * e * Math.sin(2 * d - m) -
    0.040923 * e * Math.sin(m - mp) -
    0.03472 * Math.sin(d) -
    0.030383 * e * Math.sin(m + mp) +
    0.015327 * Math.sin(2 * d - 2 * f) -
    0.012528 * Math.sin(mp + 2 * f) +
    0.01098 * Math.sin(mp - 2 * f) +
    0.010675 * Math.sin(4 * d - mp) +
    0.010034 * Math.sin(3 * mp) +
    0.008548 * Math.sin(4 * d - 2 * mp) -
    0.007888 * e * Math.sin(2 * d + m - mp);

  return normalizeDegrees(lp + sumLon);
}

function calculateAscendantLongitude(
  jd: number,
  latitude: number,
  longitude: number
): number {
  const t = (jd - 2451545) / 36525;
  const gmst = normalizeDegrees(
    280.46061837 +
      360.98564736629 * (jd - 2451545) +
      0.000387933 * t * t -
      (t * t * t) / 38710000
  );
  const lst = normalizeDegrees(gmst + longitude) * DEG_TO_RAD;
  const obliquity = (23.439291 - 0.0130042 * t) * DEG_TO_RAD;
  const clampedLat = Math.max(-66, Math.min(66, latitude)) * DEG_TO_RAD;

  const y = Math.cos(lst);
  const x = -(
    Math.sin(lst) * Math.cos(obliquity) +
    Math.tan(clampedLat) * Math.sin(obliquity)
  );

  return normalizeDegrees(Math.atan2(y, x) * RAD_TO_DEG);
}

export function calculateBigThree(input: {
  birthDate: string;
  birthTime: string;
  latitude: number;
  longitude: number;
  timezone: string;
}): BigThreeResult {
  const utcDate = localBirthToUtcDate(
    input.birthDate,
    input.birthTime,
    input.timezone
  );
  const jd = utcDate.getTime() / 86400000 + 2440587.5;

  const sun = longitudeToSign(calculateSunLongitude(jd));
  const moon = longitudeToSign(calculateMoonLongitude(jd));
  const rising = longitudeToSign(
    calculateAscendantLongitude(jd, input.latitude, input.longitude)
  );

  return {
    sunSign: sun.sign,
    moonSign: moon.sign,
    risingSign: rising.sign,
    sunDegree: sun.degree,
    moonDegree: moon.degree,
    risingDegree: rising.degree,
  };
}

function filterCuratedCities(query: string): CitySuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return CURATED_CITIES.slice(0, 6);
  return CURATED_CITIES.filter(
    (c) =>
      c.city.toLowerCase().includes(q) ||
      c.label.toLowerCase().includes(q) ||
      c.country.toLowerCase().includes(q)
  ).slice(0, 6);
}

export async function searchBirthCities(
  query: string,
  signal?: AbortSignal
): Promise<CitySuggestion[]> {
  const trimmed = query.trim();
  const localMatches = filterCuratedCities(trimmed);
  if (trimmed.length < 2) return localMatches;

  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", trimmed);
    url.searchParams.set("count", "5");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const response = await fetch(url.toString(), { signal });
    if (!response.ok) return localMatches;

    const data = (await response.json()) as {
      results?: Array<{
        name?: string;
        admin1?: string;
        country?: string;
        latitude?: number;
        longitude?: number;
        timezone?: string;
      }>;
    };

    const remote = (data.results ?? [])
      .filter(
        (r): r is Required<Pick<typeof r, "name" | "latitude" | "longitude">> &
          typeof r =>
          typeof r.name === "string" &&
          typeof r.latitude === "number" &&
          typeof r.longitude === "number"
      )
      .map((r) => ({
        label: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
        city: r.name,
        region: r.admin1,
        country: r.country || "",
        latitude: r.latitude,
        longitude: r.longitude,
        timezone: r.timezone || "UTC",
      }));

    return remote.length > 0 ? remote : localMatches;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return localMatches;
  }
}

export async function resolveBirthCity(
  inputText: string,
  selectedCity: CitySuggestion | null
): Promise<CitySuggestion> {
  if (
    selectedCity &&
    selectedCity.label.toLowerCase() === inputText.trim().toLowerCase()
  ) {
    return selectedCity;
  }
  const matches = await searchBirthCities(inputText);
  if (matches.length > 0) return matches[0];

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const tzOffsetHours = -new Date().getTimezoneOffset() / 60;
  return {
    label: inputText.trim() || "Earth, Milky Way",
    city: inputText.trim() || "Earth",
    country: "",
    latitude: 20,
    longitude: Math.max(-180, Math.min(180, tzOffsetHours * 15)),
    timezone,
  };
}
