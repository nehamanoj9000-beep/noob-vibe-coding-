import { useMemo, useRef, useState } from "react";
import {
  Award,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  HeartHandshake,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Wrench,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ZODIAC_SYMBOLS } from "../data/constants";
import { soundEngine } from "../lib/sound";
import { getTodayKey } from "../lib/storage";
import {
  getLostWeeklyStreakForWeek,
  getMonthCollectionProgress,
  getNextQuotaResetLabel,
  getPartForDay,
  getPrimaryLostWeeklyStreak,
  getWeekIndexForDay,
  parseLocalDateKey,
} from "../lib/streaks";
import { BLUEPRINT_LIMITS } from "../lib/userAccount";
import { UserAvatar } from "./GoofyAvatars";
import { FlamePixelIcon, SparklePixelIcon } from "./PixelArt";
import { RelicAssemblerArt } from "./RelicAssemblerArt";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface StreaksTabProps {
  onOpenFriendsTab?: (subTab?: "list" | "add" | "rescues") => void;
}

export function StreaksTab({ onOpenFriendsTab }: StreaksTabProps) {
  const {
    user,
    hasCloudProfile,
    friends,
    streakData,
    incomingRescueRequests,
    outgoingRescueRequests,
    restoreQuota,
    sendStreakRescueRequest,
    cancelMyRescueRequest,
    claimApprovedRescue,
  } = useAuth();

  const todayKey = getTodayKey();
  const todayDate = useMemo(() => parseLocalDateKey(todayKey), [todayKey]);

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDayNum, setSelectedDayNum] = useState(todayDate.getDate());
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(() =>
    getWeekIndexForDay(todayDate.getDate())
  );
  const [celebratePulse, setCelebratePulse] = useState(false);

  // Weekly Streak Rescue form state
  const rescueCardRef = useRef<HTMLDivElement | null>(null);
  const [selectedHelperId, setSelectedHelperId] = useState<string>("");
  const [rescueNote, setRescueNote] = useState("");
  const [sendingRescue, setSendingRescue] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [rescueFeedback, setRescueFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const checkInSet = useMemo(
    () => new Set(streakData.checkInDates),
    [streakData.checkInDates]
  );

  const restoredSet = useMemo(
    () => new Set(streakData.restoredDates ?? []),
    [streakData.restoredDates]
  );

  const monthProgress = useMemo(
    () =>
      getMonthCollectionProgress(streakData.checkInDates, viewYear, viewMonth),
    [streakData.checkInDates, viewYear, viewMonth]
  );

  const todayPartInfo = useMemo(
    () => getPartForDay(todayDate.getMonth(), todayDate.getDate()),
    [todayDate]
  );

  const selectedDayPart = useMemo(
    () => getPartForDay(viewMonth, selectedDayNum),
    [viewMonth, selectedDayNum]
  );

  const selectedDayKey = `${viewYear}-${String(viewMonth + 1).padStart(
    2,
    "0"
  )}-${String(selectedDayNum).padStart(2, "0")}`;
  const isSelectedDayCheckedIn = checkInSet.has(selectedDayKey);
  const isSelectedDayRestored = restoredSet.has(selectedDayKey);

  const activeWeekProgress =
    monthProgress.weeks[selectedWeekIndex] ?? monthProgress.weeks[0];

  // Detect lost weekly streak for currently viewed week (falling back to primary lost week this month)
  const viewedWeekLostInfo = useMemo(
    () =>
      getLostWeeklyStreakForWeek(
        streakData.checkInDates,
        viewYear,
        viewMonth,
        selectedWeekIndex,
        todayKey
      ),
    [streakData.checkInDates, viewYear, viewMonth, selectedWeekIndex, todayKey]
  );

  const primaryLostInfo = useMemo(
    () => getPrimaryLostWeeklyStreak(streakData.checkInDates, todayKey),
    [streakData.checkInDates, todayKey]
  );

  const targetLostWeek = viewedWeekLostInfo.isLost
    ? viewedWeekLostInfo
    : primaryLostInfo;

  // Code-synced friends who can receive live cloud streak rescue requests
  const syncedFriends = useMemo(
    () => friends.filter((f) => f.source === "code" && f.friendCode.length >= 6),
    [friends]
  );

  const activeHelperFriend = useMemo(() => {
    if (syncedFriends.length === 0) return null;
    return (
      syncedFriends.find((f) => f.id === selectedHelperId) ??
      syncedFriends[0] ??
      null
    );
  }, [syncedFriends, selectedHelperId]);

  const approvedRescues = useMemo(
    () => outgoingRescueRequests.filter((r) => r.status === "approved"),
    [outgoingRescueRequests]
  );

  const pendingOutgoingRescues = useMemo(
    () => outgoingRescueRequests.filter((r) => r.status === "pending"),
    [outgoingRescueRequests]
  );

  const pendingIncomingCount = useMemo(
    () => incomingRescueRequests.filter((r) => r.status === "pending").length,
    [incomingRescueRequests]
  );

  // Build calendar cells for viewYear / viewMonth
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{
      day: number | null;
      dateKey: string | null;
      checkedIn: boolean;
      restored: boolean;
      isToday: boolean;
      isFuture: boolean;
      weekIdx: number;
    }> = [];

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({
        day: null,
        dateKey: null,
        checkedIn: false,
        restored: false,
        isToday: false,
        isFuture: false,
        weekIdx: 0,
      });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dk = `${viewYear}-${String(viewMonth + 1).padStart(
        2,
        "0"
      )}-${String(day).padStart(2, "0")}`;
      cells.push({
        day,
        dateKey: dk,
        checkedIn: checkInSet.has(dk),
        restored: restoredSet.has(dk),
        isToday: dk === todayKey,
        isFuture: dk > todayKey,
        weekIdx: getWeekIndexForDay(day),
      });
    }

    return cells;
  }, [viewYear, viewMonth, checkInSet, restoredSet, todayKey]);

  const handlePrevMonth = () => {
    soundEngine.playMysticalClick("bubble");
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDayNum(1);
    setSelectedWeekIndex(0);
  };

  const handleNextMonth = () => {
    soundEngine.playMysticalClick("bubble");
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDayNum(1);
    setSelectedWeekIndex(0);
  };

  const handleJumpToday = () => {
    soundEngine.playMysticalClick("sparkle");
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setSelectedDayNum(todayDate.getDate());
    setSelectedWeekIndex(getWeekIndexForDay(todayDate.getDate()));
  };

  const handleInspectSparkle = () => {
    if (activeWeekProgress.isBuilt) {
      soundEngine.playObjectBuiltFanfare();
    } else {
      soundEngine.playStreakSparkle();
    }
    setCelebratePulse(true);
    window.setTimeout(() => setCelebratePulse(false), 900);
  };

  const handleSendRescue = async (event: React.FormEvent) => {
    event.preventDefault();
    setRescueFeedback(null);

    if (!user || !hasCloudProfile) {
      soundEngine.playBonk();
      setRescueFeedback({
        type: "error",
        text: "Sign in with Google on My Chart to send live streak rescue requests to friends.",
      });
      return;
    }

    if (!targetLostWeek || !targetLostWeek.isLost) {
      soundEngine.playBonk();
      setRescueFeedback({
        type: "error",
        text: "No missed days found for this week!",
      });
      return;
    }

    if (!activeHelperFriend) {
      soundEngine.playBonk();
      setRescueFeedback({
        type: "error",
        text: "Add a friend using their Cosmic Friend Code first so they can receive your rescue SOS.",
      });
      return;
    }

    const alreadyPending = pendingOutgoingRescues.some(
      (r) =>
        r.helperFriendCode === activeHelperFriend.friendCode &&
        r.buildWeekLabel === targetLostWeek.buildWeekLabel
    );
    if (alreadyPending) {
      soundEngine.playBonk();
      setRescueFeedback({
        type: "error",
        text: `You already sent a rescue request to ${activeHelperFriend.name} for ${targetLostWeek.buildWeekLabel}.`,
      });
      return;
    }

    setSendingRescue(true);
    try {
      await sendStreakRescueRequest({
        friend: activeHelperFriend,
        buildWeekLabel: targetLostWeek.buildWeekLabel,
        objectName: targetLostWeek.objectName,
        missedDates: targetLostWeek.missedDates,
        note:
          rescueNote.trim() ||
          `Please save my ${targetLostWeek.objectName} weekly streak!`,
      });
      soundEngine.playStreakSparkle();
      setRescueNote("");
      setRescueFeedback({
        type: "success",
        text: `SOS sent to ${activeHelperFriend.name}! Once they tap Restore Streak, your ${targetLostWeek.missedDates.length} missed day(s) will unlock.`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setRescueFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not send rescue request right now. Try again.",
      });
    } finally {
      setSendingRescue(false);
    }
  };

  const handleClaimRescue = async (requestId: string) => {
    const req = approvedRescues.find((r) => r.id === requestId);
    if (!req) return;
    setClaimingId(requestId);
    setRescueFeedback(null);
    try {
      await claimApprovedRescue(req);
      soundEngine.playObjectBuiltFanfare();
      setCelebratePulse(true);
      window.setTimeout(() => setCelebratePulse(false), 1100);
      setRescueFeedback({
        type: "success",
        text: `Streak restored by ${req.helperName}! ${req.missedDates.length} missed day(s) and weekly parts unlocked.`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setRescueFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not claim restored streak right now.",
      });
    } finally {
      setClaimingId(null);
    }
  };

  const handleCancelRescue = async (requestId: string) => {
    setCancellingId(requestId);
    try {
      await cancelMyRescueRequest(requestId);
      soundEngine.playMysticalClick("bubble");
    } catch {
      soundEngine.playBonk();
    } finally {
      setCancellingId(null);
    }
  };

  const isViewingCurrentMonth =
    viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth();

  return (
    <section
      aria-label="Daily Streaks Calendar and Monthly Relic Collections"
      className="space-y-6 lg:space-y-7"
    >
      {/* Header & Streak Flame KPI Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-arcade font-bold uppercase tracking-wider text-[#ff9f1c]">
            <Flame className="h-4 w-4" />
            <span>DAILY STREAKS · WEEKLY BUILDS · MONTHLY COLLECTIONS</span>
          </div>
          <h2 className="font-display text-[26px] sm:text-[36px] lg:text-[42px] font-extrabold tracking-tight text-white leading-[1.08] flex items-center gap-2.5 text-balance">
            <span>Streak Calendar &amp; Workshop</span>
            <SparklePixelIcon
              size={20}
              color="#ffe45e"
              className="shrink-0 animate-pixel-twinkle"
            />
          </h2>
          <p className="text-[14.5px] sm:text-[15.5px] text-[#d4c8fa] max-w-2xl leading-relaxed">
            Open Blame Tsuki every day to keep your flame alive, build weekly
            objects into monthly collections, or ask an added friend to rescue a
            lost weekly streak.
          </p>
        </div>

        {/* Today's Automatic Check-In Badge */}
        <button
          type="button"
          data-sfx="custom"
          onClick={handleInspectSparkle}
          className="self-start lg:self-auto rounded-2xl glass-tint-lime px-4 py-3 text-left flex items-center gap-3 cursor-pointer hover:brightness-110 transition-all"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#c8ff2e]/20 border border-[#c8ff2e]/60">
            <FlamePixelIcon size={20} className="animate-float-bouncy" />
          </div>
          <div className="min-w-0">
            <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-[#c8ff2e]">
              TODAY&apos;S PART UNLOCKED ✦
            </span>
            <span className="block text-sm font-extrabold text-white truncate">
              {todayPartInfo.partName}
            </span>
          </div>
        </button>
      </div>

      {/* Approved Rescue Ready to Claim Banner */}
      {approvedRescues.length > 0 && (
        <div className="space-y-3 animate-pop-in">
          {approvedRescues.map((req) => (
            <div
              key={req.id}
              className="rounded-3xl glass-tint-lime border-[#c8ff2e]/75 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_12px_32px_rgba(200,255,46,0.2)]"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#c8ff2e]/20 border border-[#c8ff2e]/70 text-[#c8ff2e]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-mono font-bold text-[#c8ff2e]">
                    Streak Rescue Approved · {req.buildWeekLabel}
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
                    {req.helperName} saved your {req.objectName} streak!
                  </h3>
                  <p className="text-xs sm:text-sm text-[#e4f9b0]">
                    Ready to restore {req.missedDates.length} missed{" "}
                    {req.missedDates.length === 1 ? "day" : "days"} and unlock
                    those missing parts.
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-sfx="custom"
                disabled={claimingId === req.id}
                onClick={() => void handleClaimRescue(req.id)}
                className="w-full sm:w-auto shrink-0 min-h-[46px] rounded-2xl pixel-btn-lime px-5 py-2.5 font-arcade text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {claimingId === req.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {claimingId === req.id
                    ? "Restoring..."
                    : "Claim Restored Streak"}
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Incoming Friend Rescue Requests Teaser (When Friends Need YOUR Help) */}
      {pendingIncomingCount > 0 && onOpenFriendsTab && (
        <div className="rounded-3xl glass-tint-cyan border-[#38f9ff]/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pop-in">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#38f9ff]/20 border border-[#38f9ff]/60 text-[#38f9ff]">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-mono font-bold text-[#38f9ff]">
                Friend Streak SOS · You have {restoreQuota.remaining}/2 restores
                left this week
              </div>
              <p className="font-display text-base font-extrabold text-white">
                {pendingIncomingCount}{" "}
                {pendingIncomingCount === 1 ? "friend needs" : "friends need"}{" "}
                you to restore their weekly streak
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenFriendsTab("rescues")}
            className="w-full sm:w-auto shrink-0 min-h-[44px] rounded-2xl pixel-btn-cyan px-4 py-2.5 font-arcade text-xs font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
          >
            Open Rescue Inbox
          </button>
        </div>
      )}

      {/* 4-Column Streak Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="animate-stagger-1 rounded-3xl glass-tint-yellow p-4 sm:p-5">
          <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-[#ffe45e]">
            ACTIVE STREAK
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
              {streakData.currentStreak}
            </span>
            <span className="text-xs font-bold text-[#ffe45e]">
              {streakData.currentStreak === 1 ? "day" : "days"} 🔥
            </span>
          </div>
        </div>

        <div className="animate-stagger-2 rounded-3xl glass-tint-pink p-4 sm:p-5">
          <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-[#ff79e2]">
            BEST STREAK
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
              {streakData.longestStreak}
            </span>
            <span className="text-xs font-bold text-[#ffb4ec]">
              {streakData.longestStreak === 1 ? "day" : "days"}
            </span>
          </div>
        </div>

        <div className="animate-stagger-3 rounded-3xl glass-tint-cyan p-4 sm:p-5">
          <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-[#38f9ff]">
            FRIEND RESTORES LEFT
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
              {restoreQuota.remaining}/2
            </span>
            <span className="text-xs font-bold text-[#9cfbff]">this week</span>
          </div>
        </div>

        <div className="animate-stagger-4 rounded-3xl glass-tint-lime p-4 sm:p-5">
          <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-[#c8ff2e]">
            MONTHLY SET
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
              {monthProgress.builtObjectsCount}/4
            </span>
            <span className="text-xs font-bold text-[#e2ff99]">
              objects built
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Stage: Left Calendar Tracker | Right Weekly Object Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Streak Calendar */}
        <div className="lg:col-span-7 rounded-[28px] glass-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="h-5 w-5 text-[#38f9ff]" />
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                {monthProgress.monthLabel}
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              {!isViewingCurrentMonth && (
                <button
                  type="button"
                  data-sfx="custom"
                  onClick={handleJumpToday}
                  className="min-h-[38px] rounded-xl glass-sub px-3 py-1.5 text-xs font-bold text-[#c8ff2e] hover:bg-white/[0.1] cursor-pointer"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                aria-label="Previous month"
                data-sfx="custom"
                onClick={handlePrevMonth}
                className="flex h-10 w-10 items-center justify-center rounded-xl glass-sub text-[#e6defc] hover:text-white hover:border-white/35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                data-sfx="custom"
                onClick={handleNextMonth}
                className="flex h-10 w-10 items-center justify-center rounded-xl glass-sub text-[#e6defc] hover:text-white hover:border-white/35 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday labels */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <span
                key={wd}
                className="font-arcade text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#a798d6] py-1"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.dateKey) {
                return <div key={`empty-${idx}`} className="aspect-square" />;
              }
              const isSelected = cell.day === selectedDayNum;
              const isBonusDay = cell.day > 28;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  data-sfx="custom"
                  onClick={() => {
                    soundEngine.playMysticalClick("bubble");
                    setSelectedDayNum(cell.day!);
                    setSelectedWeekIndex(cell.weekIdx);
                  }}
                  aria-label={`${monthProgress.monthLabel} ${cell.day}${
                    cell.restored
                      ? ", restored by friend"
                      : cell.checkedIn
                      ? ", streak checked in"
                      : ""
                  }`}
                  className={`relative aspect-square min-h-[42px] rounded-xl sm:rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                    cell.restored
                      ? "bg-gradient-to-br from-[#38f9ff]/32 via-[#c8ff2e]/26 to-[#ff4fd8]/20 border-[#38f9ff]/80 text-white shadow-[0_4px_14px_rgba(56,249,255,0.22)]"
                      : cell.checkedIn
                      ? "bg-gradient-to-br from-[#ff9f1c]/35 via-[#ff4fd8]/25 to-[#c8ff2e]/20 border-[#ffe45e]/75 text-white shadow-[0_4px_14px_rgba(255,159,28,0.22)]"
                      : cell.isToday
                      ? "bg-[#38f9ff]/15 border-[#38f9ff]/75 text-white"
                      : cell.isFuture
                      ? "bg-white/[0.02] border-white/[0.07] text-[#7c6ea8]"
                      : "bg-white/[0.04] border-white/[0.1] text-[#b9abe8] hover:border-white/30"
                  } ${
                    isSelected
                      ? "ring-2 ring-[#c8ff2e] ring-offset-1 ring-offset-[#0b071c] scale-[1.04] z-10"
                      : ""
                  }`}
                >
                  <span className="font-mono text-xs sm:text-[13px] font-extrabold tabular-nums leading-none">
                    {cell.day}
                  </span>
                  {cell.restored ? (
                    <span
                      aria-hidden="true"
                      className="text-[11px] sm:text-xs leading-none"
                    >
                      ✨
                    </span>
                  ) : cell.checkedIn ? (
                    <span
                      aria-hidden="true"
                      className="text-[11px] sm:text-xs leading-none"
                    >
                      🔥
                    </span>
                  ) : isBonusDay ? (
                    <span
                      aria-hidden="true"
                      className="text-[9px] font-arcade text-[#c084fc] leading-none"
                    >
                      ★
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="text-[8.5px] font-mono opacity-60 leading-none"
                    >
                      W{cell.weekIdx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Day Part Detail Strip */}
          <div className="rounded-2xl glass-sub p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono text-[#c5b6f2]">
                <span>{selectedDayKey}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {selectedDayPart.isBonus
                    ? "Bonus Catch-Up Day"
                    : `Week ${selectedDayPart.weekSpec.weekIndex + 1} · Part ${
                        selectedDayPart.partNumber
                      }/7`}
                </span>
              </div>
              <p className="font-display text-base font-extrabold text-white truncate">
                {selectedDayPart.partName}
              </p>
              <p className="text-xs text-[#c7b9f5]">
                Builds toward{" "}
                <span className="font-bold text-[#ffe45e]">
                  {selectedDayPart.weekSpec.name}
                </span>
              </p>
            </div>

            <div className="shrink-0">
              {isSelectedDayRestored ? (
                <span className="inline-flex items-center gap-1.5 font-arcade text-xs font-bold uppercase text-[#38f9ff]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Restored by Friend</span>
                </span>
              ) : isSelectedDayCheckedIn ? (
                <span className="inline-flex items-center gap-1.5 font-arcade text-xs font-bold uppercase text-[#c8ff2e]">
                  <Check className="h-4 w-4 stroke-[3]" />
                  <span>Collected</span>
                </span>
              ) : selectedDayKey > todayKey ? (
                <span className="inline-flex items-center gap-1.5 font-arcade text-xs font-bold uppercase text-[#38f9ff]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Open App That Day</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    rescueCardRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "center",
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#ff4fd8]/20 border border-[#ff4fd8]/60 px-3 py-1.5 font-arcade text-[11px] font-bold uppercase text-[#ffb8ef] hover:bg-[#ff4fd8]/30 transition-colors cursor-pointer"
                >
                  <HeartHandshake className="h-3.5 w-3.5" />
                  <span>Ask Friend to Restore</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Weekly Build-an-Object Workbench */}
        <div className="lg:col-span-5 rounded-[28px] glass-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#c8ff2e]" />
              <span className="font-arcade text-xs font-bold uppercase tracking-wider text-[#c8ff2e]">
                WEEKLY BUILD WORKBENCH
              </span>
            </div>
            <span className="font-mono text-xs font-bold text-[#d5c8fa] tabular-nums">
              {activeWeekProgress.partsCollected}/7 parts
            </span>
          </div>

          {/* 4-Week Switcher */}
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl glass-sub p-1.5">
            {monthProgress.weeks.map((wk) => {
              const active = wk.weekIndex === selectedWeekIndex;
              return (
                <button
                  key={wk.spec.id}
                  type="button"
                  data-sfx="custom"
                  onClick={() => {
                    soundEngine.playMysticalClick("tab", wk.weekIndex);
                    setSelectedWeekIndex(wk.weekIndex);
                  }}
                  className={`min-h-[42px] rounded-xl py-1.5 px-1 text-center transition-all cursor-pointer ${
                    active
                      ? "bg-white/[0.16] text-white border border-white/30"
                      : "text-[#bfb0eb] hover:text-white"
                  }`}
                >
                  <span className="block font-arcade text-[10.5px] font-bold uppercase">
                    W{wk.weekIndex + 1}
                  </span>
                  <span className="block font-mono text-[10px] font-bold text-[#c8ff2e] tabular-nums">
                    {wk.isBuilt ? "BUILT ✦" : `${wk.partsCollected}/7`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Piece-by-Piece Live Pixel Assembly Stage */}
          <div
            className={`relative rounded-3xl glass-sub border-white/20 p-5 text-center space-y-3 overflow-hidden ${
              celebratePulse ? "scale-[1.02] transition-transform" : ""
            }`}
          >
            <div className="flex justify-center">
              <button
                type="button"
                data-sfx="custom"
                onClick={handleInspectSparkle}
                aria-label={`Inspect ${activeWeekProgress.spec.name}`}
                className="cursor-pointer transition-transform hover:scale-105 active:scale-95"
              >
                <RelicAssemblerArt
                  shape={activeWeekProgress.spec.artShape}
                  partsCollected={activeWeekProgress.partsCollected}
                  accent={activeWeekProgress.spec.accent}
                  size={136}
                  className={
                    activeWeekProgress.isBuilt ? "animate-float-bouncy" : ""
                  }
                />
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-mono text-[#b9abe8]">
                Week {activeWeekProgress.weekIndex + 1} · Days{" "}
                {activeWeekProgress.dayStart}–{activeWeekProgress.dayEnd}
              </div>
              <h3 className="font-display text-xl font-extrabold text-white">
                {activeWeekProgress.spec.name}
              </h3>
              <p className="text-xs text-[#d0c3f7]">
                {activeWeekProgress.spec.tagline}
              </p>
            </div>

            {/* Assembly Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="h-2.5 w-full rounded-full bg-black/40 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300 meter-shimmer"
                  style={{
                    width: `${Math.round(
                      (activeWeekProgress.partsCollected / 7) * 100
                    )}%`,
                    backgroundColor: activeWeekProgress.spec.accent,
                  }}
                />
              </div>
              <p className="text-[11.5px] font-semibold text-[#d6cbfa]">
                {activeWeekProgress.isBuilt
                  ? "Object fully assembled! Added to your monthly collection."
                  : `${
                      7 - activeWeekProgress.partsCollected
                    } more daily check-in${
                      7 - activeWeekProgress.partsCollected === 1 ? "" : "s"
                    } to finish building this object.`}
              </p>
            </div>
          </div>

          {/* 7 Daily Parts Checklist */}
          <div className="space-y-1.5">
            <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-[#b9abe8]">
              PARTS NEEDED (7 DAYS = 1 BUILT OBJECT)
            </span>
            <ul className="space-y-1.5">
              {activeWeekProgress.spec.parts.map((partName, pIdx) => {
                const unlocked = pIdx < activeWeekProgress.partsCollected;
                return (
                  <li
                    key={`${activeWeekProgress.spec.id}-part-${pIdx}`}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold border ${
                      unlocked
                        ? "bg-[#c8ff2e]/12 border-[#c8ff2e]/40 text-white"
                        : "bg-white/[0.03] border-white/[0.08] text-[#9b8dc8]"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                          unlocked
                            ? "bg-[#c8ff2e] text-[#0b071c]"
                            : "bg-white/10 text-[#b7a8df]"
                        }`}
                      >
                        {unlocked ? (
                          <Check className="h-3 w-3 stroke-[3]" />
                        ) : (
                          pIdx + 1
                        )}
                      </span>
                      <span className="truncate">{partName}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] opacity-80">
                      {unlocked
                        ? "Fitted"
                        : `Day ${activeWeekProgress.dayStart + pIdx}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* WEEKLY STREAK RESCUE BY ADDED FRIEND                               */}
      {/* ================================================================== */}
      <div
        ref={rescueCardRef}
        className={`rounded-[28px] p-5 sm:p-7 space-y-5 border ${
          targetLostWeek?.isLost
            ? "glass-tint-pink border-[#ff4fd8]/55"
            : "glass-card border-white/15"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-arcade font-bold uppercase tracking-wider text-[#ff79e2]">
              <HeartHandshake className="h-4 w-4" />
              <span>FRIEND STREAK RESCUE</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#ffe45e]">MAX 2 FRIEND RESTORES / WEEK</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {targetLostWeek?.isLost
                ? `Lost your ${targetLostWeek.buildWeekLabel} streak? Ask a friend to restore it`
                : "Your weekly streak is intact!"}
            </h3>
            <p className="text-sm text-[#e0d4fc] max-w-2xl leading-relaxed">
              {targetLostWeek?.isLost
                ? `You missed ${targetLostWeek.missedDates.length} ${
                    targetLostWeek.missedDates.length === 1 ? "day" : "days"
                  } on ${
                    targetLostWeek.objectName
                  }. Send a rescue request to an added friend — each friend gets 2 streak restores per week (${getNextQuotaResetLabel()}).`
                : `No missed days in this week. If you ever break a weekly streak, you can ask any friend added by Cosmic Code to restore it. You currently have ${restoreQuota.remaining} of 2 restores left to help friends this week.`}
            </p>
          </div>

          {onOpenFriendsTab && (
            <button
              type="button"
              onClick={() => onOpenFriendsTab("rescues")}
              className="self-start lg:self-auto shrink-0 min-h-[42px] rounded-2xl glass-sub border-white/25 px-4 py-2 font-arcade text-xs font-bold uppercase tracking-wide text-[#38f9ff] hover:bg-white/[0.1] cursor-pointer whitespace-nowrap"
            >
              Rescue Inbox ({pendingIncomingCount})
            </button>
          )}
        </div>

        {targetLostWeek?.isLost && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Ask an Added Friend Composer */}
            <div className="lg:col-span-7 space-y-4">
              {/* Missed Dates Summary */}
              <div className="rounded-2xl glass-sub p-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#e2d6ff]">
                  <span>
                    {targetLostWeek.buildWeekLabel} · {targetLostWeek.objectName}
                  </span>
                  <span className="text-[#ff8fe9] font-bold">
                    {targetLostWeek.missedDates.length} missed{" "}
                    {targetLostWeek.missedDates.length === 1 ? "day" : "days"}
                  </span>
                </div>
                <p className="font-mono text-xs text-[#c7b9f5] break-words">
                  Dates to restore: {targetLostWeek.missedDates.join(" · ")}
                </p>
              </div>

              {!user || !hasCloudProfile ? (
                <div className="rounded-2xl glass-sub p-4 space-y-2">
                  <p className="text-sm font-semibold text-white">
                    Sign in with Google to ask friends for a live streak rescue.
                  </p>
                  <p className="text-xs text-[#cfc3f7]">
                    Live streak rescues sync between Google accounts via Cosmic
                    Friend Codes so your friend can approve your restore from
                    their inbox.
                  </p>
                </div>
              ) : syncedFriends.length === 0 ? (
                <div className="rounded-2xl glass-sub p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">
                      No code-synced friends yet
                    </p>
                    <p className="text-xs text-[#cfc3f7]">
                      Add a friend using their Cosmic Friend Code so they can
                      restore your missed streak days directly from their app.
                    </p>
                  </div>
                  {onOpenFriendsTab && (
                    <button
                      type="button"
                      onClick={() => onOpenFriendsTab("add")}
                      className="shrink-0 min-h-[44px] rounded-xl pixel-btn-lime px-4 py-2 font-arcade text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Add Friend by Code</span>
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSendRescue} className="space-y-3.5">
                  <div className="space-y-2">
                    <span className="block font-arcade text-[11px] font-bold uppercase tracking-wider text-[#ffe45e]">
                      PICK AN ADDED FRIEND TO ASK
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {syncedFriends.map((friend) => {
                        const selected = activeHelperFriend?.id === friend.id;
                        return (
                          <button
                            key={friend.id}
                            type="button"
                            data-sfx="custom"
                            onClick={() => {
                              soundEngine.playMysticalClick("bubble");
                              setSelectedHelperId(friend.id);
                              setRescueFeedback(null);
                            }}
                            className={`min-h-[56px] flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                              selected
                                ? "bg-[#c8ff2e]/18 border-[#c8ff2e] text-white"
                                : "glass-sub border-white/15 text-[#dfd6fc] hover:border-white/35"
                            }`}
                          >
                            <UserAvatar
                              avatarType={friend.avatarType}
                              avatarIconId={friend.avatarIconId}
                              avatarDataUrl={friend.avatarDataUrl}
                              alt={friend.name}
                              size={38}
                            />
                            <div className="min-w-0 flex-1">
                              <span className="block font-display text-sm font-extrabold text-white truncate">
                                {friend.name}
                              </span>
                              <span className="block font-mono text-[11px] text-[#cbbef5] truncate">
                                {friend.relationshipTag} · ☉
                                {ZODIAC_SYMBOLS[friend.sunSign]} {friend.sunSign}
                              </span>
                            </div>
                            {selected && (
                              <Check className="h-4 w-4 text-[#c8ff2e] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="streak-rescue-note"
                      className="block mb-1.5 font-arcade text-[11px] font-bold uppercase tracking-wider text-[#38f9ff]"
                    >
                      OPTIONAL SOS MESSAGE
                    </label>
                    <input
                      id="streak-rescue-note"
                      type="text"
                      value={rescueNote}
                      onChange={(e) => setRescueNote(e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.RESCUE_NOTE_MAX}
                      placeholder={`Pls save my ${targetLostWeek.objectName} streak!!`}
                      className="pixel-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-[#9082be]"
                    />
                  </div>

                  {rescueFeedback && (
                    <p
                      role="status"
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                        rescueFeedback.type === "success"
                          ? "bg-[#c8ff2e]/15 border-[#c8ff2e]/70 text-[#e9ffad]"
                          : "bg-[#ff2a55]/15 border-[#ff2a55] text-[#ffb4c4]"
                      }`}
                    >
                      {rescueFeedback.text}
                    </p>
                  )}

                  <button
                    id="send-streak-rescue-btn"
                    type="submit"
                    disabled={sendingRescue || !activeHelperFriend}
                    className="pixel-btn-lime w-full sm:w-auto min-h-[48px] rounded-2xl px-6 py-3 font-arcade text-xs sm:text-sm font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {sendingRescue ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>
                      {sendingRescue
                        ? "Sending SOS..."
                        : `Ask ${activeHelperFriend?.name ?? "Friend"} to Restore Streak`}
                    </span>
                  </button>
                </form>
              )}
            </div>

            {/* Right: Your Outgoing Rescue Status Tracker */}
            <div className="lg:col-span-5 rounded-2xl glass-sub p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-arcade text-[11px] font-bold uppercase tracking-wider text-[#d5c8fa]">
                  YOUR RESCUE REQUESTS
                </span>
                <span className="font-mono text-xs text-[#b8a9e6] tabular-nums">
                  {outgoingRescueRequests.length} total
                </span>
              </div>

              {outgoingRescueRequests.length === 0 ? (
                <p className="text-xs text-[#bfb0eb] leading-relaxed">
                  No rescue requests sent yet. Pick a friend on the left to ask
                  them to restore your missed days for this week.
                </p>
              ) : (
                <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                  {outgoingRescueRequests.slice(0, 6).map((req) => (
                    <li
                      key={req.id}
                      className="rounded-xl bg-white/[0.04] border border-white/12 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-extrabold text-white truncate">
                          To {req.helperName}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-bold uppercase shrink-0 ${
                            req.status === "approved"
                              ? "text-[#c8ff2e]"
                              : req.status === "claimed"
                              ? "text-[#38f9ff]"
                              : req.status === "pending"
                              ? "text-[#ffe45e]"
                              : "text-[#a99ad6]"
                          }`}
                        >
                          {req.status === "approved"
                            ? "Ready to Claim"
                            : req.status === "claimed"
                            ? "Restored"
                            : req.status === "pending"
                            ? "Waiting"
                            : req.status === "declined"
                            ? "Declined"
                            : "Cancelled"}
                        </span>
                      </div>

                      <p className="text-[11.5px] font-mono text-[#c5b6f2] truncate">
                        {req.buildWeekLabel} · {req.missedDates.length} missed{" "}
                        {req.missedDates.length === 1 ? "day" : "days"}
                      </p>

                      {req.status === "pending" && (
                        <button
                          type="button"
                          disabled={cancellingId === req.id}
                          onClick={() => void handleCancelRescue(req.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ffb4c4] hover:underline cursor-pointer disabled:opacity-50"
                        >
                          <X className="h-3 w-3" />
                          <span>
                            {cancellingId === req.id
                              ? "Cancelling..."
                              : "Cancel request"}
                          </span>
                        </button>
                      )}

                      {req.status === "approved" && (
                        <button
                          type="button"
                          disabled={claimingId === req.id}
                          onClick={() => void handleClaimRescue(req.id)}
                          className="mt-1 w-full min-h-[36px] rounded-lg bg-[#c8ff2e] text-[#0b071c] font-arcade text-[11px] font-bold uppercase cursor-pointer"
                        >
                          {claimingId === req.id
                            ? "Restoring..."
                            : "Claim Restored Streak"}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Full-Width Shelf: Monthly Collection Vault (4 Weekly Objects -> 1 Complete Collection) */}
      <div className="rounded-[28px] glass-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-arcade font-bold uppercase tracking-wider text-[#ffe45e]">
              <Award className="h-4 w-4" />
              <span>MONTHLY COLLECTION VAULT</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {monthProgress.collection.collectionName}
            </h3>
            <p className="text-sm text-[#d0c3f7]">
              {monthProgress.collection.subtitle}
            </p>
          </div>

          <div
            className={`shrink-0 rounded-2xl px-4 py-3 border text-left sm:text-right ${
              monthProgress.isCollectionComplete
                ? "glass-tint-lime border-[#c8ff2e]/70"
                : "glass-sub border-white/15"
            }`}
          >
            <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-[#ffe45e]">
              {monthProgress.isCollectionComplete
                ? "COLLECTION COMPLETE ✦"
                : "COLLECTION TROPHY"}
            </span>
            <span className="block font-display text-base font-extrabold text-white">
              {monthProgress.collection.collectionBadge}
            </span>
            <span className="block font-mono text-xs text-[#cfc3f7] tabular-nums">
              {monthProgress.builtObjectsCount} of 4 weekly objects built
              {monthProgress.bonusCheckIns > 0
                ? ` · +${monthProgress.bonusCheckIns} bonus part`
                : ""}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {monthProgress.weeks.map((wk) => {
            const isSelected = wk.weekIndex === selectedWeekIndex;
            return (
              <button
                key={wk.spec.id}
                type="button"
                data-sfx="custom"
                onClick={() => {
                  soundEngine.playMysticalClick("tab", wk.weekIndex);
                  setSelectedWeekIndex(wk.weekIndex);
                }}
                className={`rounded-3xl p-4 text-center flex flex-col items-center gap-2 border transition-all cursor-pointer pixel-card-hover ${
                  wk.isBuilt
                    ? "glass-tint-lime border-[#c8ff2e]/60"
                    : isSelected
                    ? "glass-tint-violet border-[#c084fc]/60"
                    : "glass-sub border-white/15 hover:border-white/35"
                }`}
              >
                <span className="font-arcade text-[10px] font-bold uppercase tracking-wider text-[#c7b9f5]">
                  Week {wk.weekIndex + 1}
                </span>
                <RelicAssemblerArt
                  shape={wk.spec.artShape}
                  partsCollected={wk.partsCollected}
                  accent={wk.spec.accent}
                  size={84}
                />
                <span className="font-display text-sm font-extrabold text-white leading-tight">
                  {wk.spec.name}
                </span>
                <span className="font-mono text-xs font-bold text-[#c8ff2e] tabular-nums">
                  {wk.isBuilt ? "Built ✦" : `${wk.partsCollected}/7 parts`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
