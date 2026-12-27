import {
  getMonthlyCollection,
  type MonthlyCollectionSpec,
  type WeeklyObjectSpec,
} from "../data/streakCollections";
import type { StreakData } from "../types";

const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const MAX_STORED_DATES = 400;

export function formatLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(dateKey: string, delta: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return formatLocalDateKey(d);
}

export function sanitizeCheckInDates(dates: unknown): string[] {
  if (!Array.isArray(dates)) return [];
  const unique = new Set<string>();
  for (const item of dates) {
    if (typeof item === "string" && DATE_PATTERN.test(item)) {
      unique.add(item);
    }
  }
  const sorted = Array.from(unique).sort();
  return sorted.slice(-MAX_STORED_DATES);
}

export function computeStreakStats(
  datesInput: string[],
  todayKey: string
): { currentStreak: number; longestStreak: number; lastCheckInDate: string } {
  const sorted = sanitizeCheckInDates(datesInput);
  if (sorted.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastCheckInDate: "" };
  }

  const dateSet = new Set(sorted);

  // Longest streak across all recorded dates
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (addDays(sorted[i - 1], 1) === sorted[i]) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  // Active Snapchat-style streak: consecutive days ending today OR yesterday
  const yesterdayKey = addDays(todayKey, -1);
  let anchor = "";
  if (dateSet.has(todayKey)) {
    anchor = todayKey;
  } else if (dateSet.has(yesterdayKey)) {
    anchor = yesterdayKey;
  }

  let current = 0;
  if (anchor) {
    let cursor = anchor;
    while (dateSet.has(cursor)) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return {
    currentStreak: current,
    longestStreak: Math.max(longest, current),
    lastCheckInDate: sorted[sorted.length - 1],
  };
}

export const MAX_WEEKLY_FRIEND_RESTORES = 2;

/**
 * Computes the exact Monday-aligned UTC week key matching `currentServerWeekKey()`
 * in `firestore.rules` (rolls over cleanly every Monday 00:00:00 UTC).
 */
export function getCurrentUtcWeekKey(nowMs: number = Date.now()): string {
  const weekNum = Math.floor((nowMs + 259200000) / 604800000);
  return `W${weekNum}`;
}

export function getNextQuotaResetLabel(nowMs: number = Date.now()): string {
  const weekMs = 604800000;
  const currentWeekNum = Math.floor((nowMs + 259200000) / weekMs);
  const nextWeekStartMs = (currentWeekNum + 1) * weekMs - 259200000;
  const hoursLeft = Math.max(1, Math.ceil((nextWeekStartMs - nowMs) / 3600000));
  if (hoursLeft < 24) {
    return `Resets in ${hoursLeft}h (Mon UTC)`;
  }
  const daysLeft = Math.ceil(hoursLeft / 24);
  return `Resets in ${daysLeft}d (Mon UTC)`;
}

export function recordTodayCheckIn(
  existing: StreakData | null,
  todayKey: string
): { next: StreakData; isNewCheckIn: boolean } {
  const prevDates = existing ? sanitizeCheckInDates(existing.checkInDates) : [];
  const prevRestored = existing
    ? sanitizeCheckInDates(existing.restoredDates ?? [])
    : [];
  const alreadyCheckedIn = prevDates.includes(todayKey);

  const mergedDates = alreadyCheckedIn
    ? prevDates
    : sanitizeCheckInDates([...prevDates, todayKey]);

  const stats = computeStreakStats(mergedDates, todayKey);
  const next: StreakData = {
    checkInDates: mergedDates,
    restoredDates: prevRestored,
    currentStreak: Math.max(1, stats.currentStreak),
    longestStreak: Math.max(
      existing?.longestStreak ?? 1,
      stats.longestStreak,
      stats.currentStreak,
      1
    ),
    lastCheckInDate: stats.lastCheckInDate || todayKey,
  };

  return { next, isNewCheckIn: !alreadyCheckedIn };
}

export function applyRestoredDatesToStreak(
  existing: StreakData,
  datesToRestore: string[],
  todayKey: string
): StreakData {
  const validToRestore = sanitizeCheckInDates(datesToRestore);
  const mergedCheckIns = sanitizeCheckInDates([
    ...existing.checkInDates,
    ...validToRestore,
  ]);
  const mergedRestored = sanitizeCheckInDates([
    ...(existing.restoredDates ?? []),
    ...validToRestore,
  ]);
  const stats = computeStreakStats(mergedCheckIns, todayKey);

  return {
    checkInDates: mergedCheckIns,
    restoredDates: mergedRestored,
    currentStreak: Math.max(1, stats.currentStreak),
    longestStreak: Math.max(
      existing.longestStreak,
      stats.longestStreak,
      stats.currentStreak,
      1
    ),
    lastCheckInDate: stats.lastCheckInDate || todayKey,
  };
}

export interface WeekBuildProgress {
  weekIndex: number; // 0..3
  spec: WeeklyObjectSpec;
  dayStart: number;
  dayEnd: number;
  partsCollected: number; // 0..7
  isBuilt: boolean;
  checkedDayNumbers: number[];
  unlockedPartIndices: number[]; // 0..6
}

export interface MonthCollectionProgress {
  year: number;
  monthIndex: number; // 0..11
  monthLabel: string;
  collection: MonthlyCollectionSpec;
  weeks: WeekBuildProgress[];
  bonusCheckIns: number; // days 29..31 act as bonus stardust parts filling missing slots!
  builtObjectsCount: number; // 0..4
  isCollectionComplete: boolean;
  totalMonthCheckIns: number;
}

export function getMonthCollectionProgress(
  checkInDates: string[],
  year: number,
  monthIndex: number
): MonthCollectionProgress {
  const collection = getMonthlyCollection(monthIndex);
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}-`;
  const monthDays = new Set<number>();

  for (const dk of checkInDates) {
    if (dk.startsWith(prefix)) {
      const dayNum = Number(dk.slice(8, 10));
      if (dayNum >= 1 && dayNum <= 31) {
        monthDays.add(dayNum);
      }
    }
  }

  // Days 29, 30, 31 grant bonus wildcard parts that help fill any incomplete weekly object!
  let wildcardPool = 0;
  for (const d of [29, 30, 31]) {
    if (monthDays.has(d)) wildcardPool += 1;
  }

  const rawWeeks = collection.weeks.map((spec, wIdx) => {
    const dayStart = wIdx * 7 + 1;
    const dayEnd = wIdx * 7 + 7;
    const checkedDayNumbers: number[] = [];
    for (let d = dayStart; d <= dayEnd; d += 1) {
      if (monthDays.has(d)) checkedDayNumbers.push(d);
    }
    return {
      weekIndex: wIdx,
      spec,
      dayStart,
      dayEnd,
      checkedDayNumbers,
    };
  });

  // Allocate any bonus wildcard days (days 29-31) to incomplete weeks
  let remainingWildcards = wildcardPool;
  const weeks: WeekBuildProgress[] = rawWeeks.map((w) => {
    const baseCount = w.checkedDayNumbers.length;
    const missing = Math.max(0, 7 - baseCount);
    const appliedWildcard = Math.min(missing, remainingWildcards);
    remainingWildcards -= appliedWildcard;
    const partsCollected = Math.min(7, baseCount + appliedWildcard);
    const unlockedPartIndices = Array.from(
      { length: partsCollected },
      (_, idx) => idx
    );
    return {
      weekIndex: w.weekIndex,
      spec: w.spec,
      dayStart: w.dayStart,
      dayEnd: w.dayEnd,
      partsCollected,
      isBuilt: partsCollected >= 7,
      checkedDayNumbers: w.checkedDayNumbers,
      unlockedPartIndices,
    };
  });

  const builtObjectsCount = weeks.filter((w) => w.isBuilt).length;
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, monthIndex, 1));

  return {
    year,
    monthIndex,
    monthLabel,
    collection,
    weeks,
    bonusCheckIns: wildcardPool,
    builtObjectsCount,
    isCollectionComplete: builtObjectsCount === 4,
    totalMonthCheckIns: monthDays.size,
  };
}

export function getWeekIndexForDay(dayOfMonth: number): number {
  if (dayOfMonth <= 7) return 0;
  if (dayOfMonth <= 14) return 1;
  if (dayOfMonth <= 21) return 2;
  return 3;
}

export function getPartForDay(
  monthIndex: number,
  dayOfMonth: number
): { weekSpec: WeeklyObjectSpec; partName: string; partNumber: number; isBonus: boolean } {
  const collection = getMonthlyCollection(monthIndex);
  if (dayOfMonth > 28) {
    return {
      weekSpec: collection.weeks[3],
      partName: "Wildcard Stardust Gear",
      partNumber: 7,
      isBonus: true,
    };
  }
  const weekIdx = Math.floor((dayOfMonth - 1) / 7);
  const partIdx = (dayOfMonth - 1) % 7;
  const weekSpec = collection.weeks[weekIdx];
  return {
    weekSpec,
    partName: weekSpec.parts[partIdx],
    partNumber: partIdx + 1,
    isBonus: false,
  };
}

export interface LostWeeklyStreakInfo {
  isLost: boolean;
  year: number;
  monthIndex: number;
  weekIndex: number;
  buildWeekLabel: string;
  objectName: string;
  missedDates: string[];
  checkedCount: number;
}

/**
 * Inspects a specific monthly build week (Week 1..4) for any past days (< todayKey)
 * that were missed, meaning the user lost their unbroken weekly streak for that build object.
 */
export function getLostWeeklyStreakForWeek(
  checkInDates: string[],
  year: number,
  monthIndex: number,
  weekIndex: number,
  todayKey: string
): LostWeeklyStreakInfo {
  const safeWeekIdx = Math.min(3, Math.max(0, weekIndex));
  const collection = getMonthlyCollection(monthIndex);
  const weekSpec = collection.weeks[safeWeekIdx];
  const monthName = new Intl.DateTimeFormat("en-US", { month: "long" }).format(
    new Date(year, monthIndex, 1)
  );
  const checkInSet = new Set(sanitizeCheckInDates(checkInDates));
  const dayStart = safeWeekIdx * 7 + 1;
  const dayEnd = safeWeekIdx * 7 + 7;

  const missedDates: string[] = [];
  let checkedCount = 0;

  for (let d = dayStart; d <= dayEnd; d += 1) {
    const dk = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(
      d
    ).padStart(2, "0")}`;
    if (checkInSet.has(dk)) {
      checkedCount += 1;
    } else if (dk < todayKey) {
      missedDates.push(dk);
    }
  }

  return {
    isLost: missedDates.length > 0,
    year,
    monthIndex,
    weekIndex: safeWeekIdx,
    buildWeekLabel: `${monthName} · Week ${safeWeekIdx + 1}`,
    objectName: weekSpec.name,
    missedDates: missedDates.slice(0, 7),
    checkedCount,
  };
}

/**
 * Finds the most urgent lost weekly streak for the user's current month
 * (checks the current build week first, falling back to earlier incomplete weeks this month).
 */
export function getPrimaryLostWeeklyStreak(
  checkInDates: string[],
  todayKey: string
): LostWeeklyStreakInfo | null {
  const today = parseLocalDateKey(todayKey);
  const year = today.getFullYear();
  const monthIndex = today.getMonth();
  const currentWeekIdx = getWeekIndexForDay(today.getDate());

  for (let w = currentWeekIdx; w >= 0; w -= 1) {
    const info = getLostWeeklyStreakForWeek(
      checkInDates,
      year,
      monthIndex,
      w,
      todayKey
    );
    if (info.isLost) {
      return info;
    }
  }
  return null;
}

