import { useEffect, useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  Check,
  Copy,
  Flame,
  HeartHandshake,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ZODIAC_ORDER, ZODIAC_SYMBOLS } from "../data/constants";
import { calculateBigThree, resolveBirthCity } from "../lib/astrology";
import { generateFriendVibeReading } from "../lib/friendVibe";
import { soundEngine } from "../lib/sound";
import { getTodayKey } from "../lib/storage";
import {
  getNextQuotaResetLabel,
  getPrimaryLostWeeklyStreak,
} from "../lib/streaks";
import {
  BLUEPRINT_LIMITS,
  normalizeFriendCodeInput,
  RELATIONSHIP_TAGS,
} from "../lib/userAccount";
import type {
  AvatarType,
  GoofyAvatarId,
  RelationshipTag,
  StreakRescueRequest,
  UserProfile,
  ZodiacSign,
} from "../types";
import { AvatarPicker } from "./AvatarPicker";
import { DEFAULT_GOOFY_AVATAR_ID, UserAvatar } from "./GoofyAvatars";
import { SparklePixelIcon } from "./PixelArt";

interface FriendsTabProps {
  profile: UserProfile;
  initialSubTab?: "list" | "add" | "rescues";
  onOpenStreaksTab?: () => void;
}

export function FriendsTab({
  profile,
  initialSubTab,
  onOpenStreaksTab,
}: FriendsTabProps) {
  const {
    user,
    hasCloudProfile,
    friends,
    friendsLoading,
    streakData,
    incomingRescueRequests,
    outgoingRescueRequests,
    restoreQuota,
    addFriend,
    updateFriendTag,
    removeFriend,
    lookupFriendByCode,
    sendStreakRescueRequest,
    approveFriendRescue,
    declineFriendRescue,
    cancelMyRescueRequest,
    claimApprovedRescue,
  } = useAuth();

  const [subTab, setSubTab] = useState<"list" | "add" | "rescues">(
    initialSubTab ?? (friends.length > 0 ? "list" : "add")
  );

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(
    friends[0]?.id ?? null
  );
  const [rerollNonce, setRerollNonce] = useState(0);
  const [copiedMyCode, setCopiedMyCode] = useState(false);

  // Rescue inbox action states
  const [busyRescueId, setBusyRescueId] = useState<string | null>(null);
  const [rescueNotice, setRescueNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [quickSendingFriendId, setQuickSendingFriendId] = useState<
    string | null
  >(null);

  // Add Friend by Code state
  const [addMode, setAddMode] = useState<"code" | "manual">("code");
  const [codeInput, setCodeInput] = useState("");
  const [codeTag, setCodeTag] = useState<RelationshipTag>("Bestie");
  const [codeSearching, setCodeSearching] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeFound, setCodeFound] = useState<{
    ownerUid: string;
    friendCode: string;
    name: string;
    avatarType: AvatarType;
    avatarIconId: GoofyAvatarId;
    avatarDataUrl: string;
    sunSign: ZodiacSign;
    moonSign: ZodiacSign;
    risingSign: ZodiacSign;
    sunDegree: number;
    moonDegree: number;
    risingDegree: number;
  } | null>(null);

  // Add Friend Manually state
  const [manualName, setManualName] = useState("");
  const [manualTag, setManualTag] = useState<RelationshipTag>("Bestie");
  const [manualAvatarType, setManualAvatarType] = useState<AvatarType>("icon");
  const [manualAvatarIconId, setManualAvatarIconId] = useState<GoofyAvatarId>(
    "tinfoil_cat"
  );
  const [manualAvatarDataUrl, setManualAvatarDataUrl] = useState("");
  const [manualChartMode, setManualChartMode] = useState<"signs" | "birth">(
    "signs"
  );
  const [manualSun, setManualSun] = useState<ZodiacSign>("Leo");
  const [manualMoon, setManualMoon] = useState<ZodiacSign>("Scorpio");
  const [manualRising, setManualRising] = useState<ZodiacSign>("Gemini");
  const [manualBirthDate, setManualBirthDate] = useState("");
  const [manualBirthTime, setManualBirthTime] = useState("12:00");
  const [manualBirthPlace, setManualBirthPlace] = useState("");
  const [savingFriend, setSavingFriend] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const todayKey = getTodayKey();

  const primaryLostStreak = useMemo(
    () => getPrimaryLostWeeklyStreak(streakData.checkInDates, todayKey),
    [streakData.checkInDates, todayKey]
  );

  const pendingIncomingRescues = useMemo(
    () => incomingRescueRequests.filter((r) => r.status === "pending"),
    [incomingRescueRequests]
  );

  const resolvedIncomingRescues = useMemo(
    () => incomingRescueRequests.filter((r) => r.status !== "pending"),
    [incomingRescueRequests]
  );

  const selectedFriend = useMemo(() => {
    if (friends.length === 0) return null;
    return (
      friends.find((f) => f.id === selectedFriendId) ?? friends[0] ?? null
    );
  }, [friends, selectedFriendId]);

  const activeReading = useMemo(() => {
    if (!selectedFriend) return null;
    return generateFriendVibeReading(
      profile,
      selectedFriend,
      todayKey,
      rerollNonce
    );
  }, [profile, selectedFriend, todayKey, rerollNonce]);

  const handleApproveIncoming = async (req: StreakRescueRequest) => {
    setRescueNotice(null);
    if (restoreQuota.remaining <= 0) {
      soundEngine.playBonk();
      setRescueNotice({
        type: "error",
        text: `You've used both of your friend streak restores (2/2) this week. ${getNextQuotaResetLabel()}.`,
      });
      return;
    }

    setBusyRescueId(req.id);
    try {
      await approveFriendRescue(req);
      soundEngine.playObjectBuiltFanfare();
      setRescueNotice({
        type: "success",
        text: `Restored ${req.requesterName}'s ${req.buildWeekLabel} streak! (${Math.max(
          0,
          restoreQuota.remaining - 1
        )} of 2 friend restores left this week.)`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setRescueNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not restore this streak right now.",
      });
    } finally {
      setBusyRescueId(null);
    }
  };

  const handleDeclineIncoming = async (req: StreakRescueRequest) => {
    setRescueNotice(null);
    setBusyRescueId(req.id);
    try {
      await declineFriendRescue(req.id);
      soundEngine.playMysticalClick("bubble");
      setRescueNotice({
        type: "success",
        text: `Declined ${req.requesterName}'s rescue request. Your weekly restores were not used.`,
      });
    } catch {
      soundEngine.playBonk();
      setRescueNotice({
        type: "error",
        text: "Could not update that request right now.",
      });
    } finally {
      setBusyRescueId(null);
    }
  };

  const handleClaimOutgoing = async (req: StreakRescueRequest) => {
    setRescueNotice(null);
    setBusyRescueId(req.id);
    try {
      await claimApprovedRescue(req);
      soundEngine.playObjectBuiltFanfare();
      setRescueNotice({
        type: "success",
        text: `Claimed! ${req.helperName} restored ${req.missedDates.length} missed day(s) for ${req.objectName}.`,
      });
    } catch {
      soundEngine.playBonk();
      setRescueNotice({
        type: "error",
        text: "Could not claim that restored streak right now.",
      });
    } finally {
      setBusyRescueId(null);
    }
  };

  const handleCancelOutgoing = async (reqId: string) => {
    setBusyRescueId(reqId);
    try {
      await cancelMyRescueRequest(reqId);
      soundEngine.playMysticalClick("bubble");
    } catch {
      soundEngine.playBonk();
    } finally {
      setBusyRescueId(null);
    }
  };

  const handleQuickAskFriendRescue = async () => {
    if (!selectedFriend || !primaryLostStreak?.isLost) return;
    setRescueNotice(null);
    setQuickSendingFriendId(selectedFriend.id);
    try {
      await sendStreakRescueRequest({
        friend: selectedFriend,
        buildWeekLabel: primaryLostStreak.buildWeekLabel,
        objectName: primaryLostStreak.objectName,
        missedDates: primaryLostStreak.missedDates,
        note: `Pls save my ${primaryLostStreak.objectName} streak (${primaryLostStreak.missedDates.length} missed days)!`,
      });
      soundEngine.playStreakSparkle();
      setRescueNotice({
        type: "success",
        text: `Streak rescue SOS sent to ${selectedFriend.name}!`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setRescueNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not send streak rescue right now.",
      });
    } finally {
      setQuickSendingFriendId(null);
    }
  };

  const handleCopyMyCode = async () => {
    if (!profile.friendCode) return;
    try {
      await navigator.clipboard.writeText(profile.friendCode);
      soundEngine.playMysticalClick("sparkle");
      setCopiedMyCode(true);
      window.setTimeout(() => setCopiedMyCode(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleLookupCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setCodeError(null);
    setCodeFound(null);

    if (!user) {
      soundEngine.playBonk();
      setCodeError(
        "Sign in with Google on My Chart to look up live friend codes—or add a friend manually below!"
      );
      return;
    }

    const normalized = normalizeFriendCodeInput(codeInput);
    if (!BLUEPRINT_LIMITS.FRIEND_CODE_PATTERN.test(normalized)) {
      soundEngine.playBonk();
      setCodeError("Enter a valid Cosmic Friend Code (e.g. TSK7X4M9P2).");
      return;
    }
    if (profile.friendCode && normalized === profile.friendCode) {
      soundEngine.playBonk();
      setCodeError("That's your own code! Tsuki already knows your vibe.");
      return;
    }

    setCodeSearching(true);
    try {
      const result = await lookupFriendByCode(normalized);
      if (!result) {
        soundEngine.playBonk();
        setCodeError(
          `No cosmic profile found for "${normalized}". Double-check the code with your friend.`
        );
        return;
      }
      soundEngine.playStreakSparkle();
      setCodeFound(result);
    } catch {
      soundEngine.playBonk();
      setCodeError("Could not look up that code right now. Please try again.");
    } finally {
      setCodeSearching(false);
    }
  };

  const handleConfirmAddCodeFriend = async () => {
    if (!codeFound) return;
    setSavingFriend(true);
    setCodeError(null);
    try {
      const id = `code_${codeFound.friendCode}`;
      const saved = await addFriend({
        id,
        source: "code",
        friendCode: codeFound.friendCode,
        friendUid: codeFound.ownerUid,
        name: codeFound.name,
        relationshipTag: codeTag,
        avatarType: codeFound.avatarType,
        avatarIconId: codeFound.avatarIconId,
        avatarDataUrl: codeFound.avatarDataUrl,
        sunSign: codeFound.sunSign,
        moonSign: codeFound.moonSign,
        risingSign: codeFound.risingSign,
        sunDegree: codeFound.sunDegree,
        moonDegree: codeFound.moonDegree,
        risingDegree: codeFound.risingDegree,
      });
      soundEngine.playCupidReveal();
      setSelectedFriendId(saved.id);
      setCodeFound(null);
      setCodeInput("");
      setSubTab("list");
    } catch {
      soundEngine.playBonk();
      setCodeError("Could not save this friend right now. Try again.");
    } finally {
      setSavingFriend(false);
    }
  };

  const handleManualAddSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setManualError(null);

    const trimmedName = manualName.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX);
    if (!trimmedName) {
      soundEngine.playBonk();
      setManualError("Give your friend a name or nickname first.");
      return;
    }

    setSavingFriend(true);
    try {
      let sunSign = manualSun;
      let moonSign = manualMoon;
      let risingSign = manualRising;
      let sunDegree = 0;
      let moonDegree = 0;
      let risingDegree = 0;

      if (manualChartMode === "birth") {
        if (
          !manualBirthDate ||
          !BLUEPRINT_LIMITS.BIRTH_DATE_PATTERN.test(manualBirthDate)
        ) {
          soundEngine.playBonk();
          setManualError("Enter your friend's birth date.");
          setSavingFriend(false);
          return;
        }
        const city = await resolveBirthCity(
          manualBirthPlace.trim() || "New York",
          null
        );
        const calc = calculateBigThree({
          birthDate: manualBirthDate,
          birthTime: (manualBirthTime || "12:00").slice(0, 5),
          latitude: city.latitude,
          longitude: city.longitude,
          timezone: city.timezone,
        });
        sunSign = calc.sunSign;
        moonSign = calc.moonSign;
        risingSign = calc.risingSign;
        sunDegree = calc.sunDegree;
        moonDegree = calc.moonDegree;
        risingDegree = calc.risingDegree;
      }

      const id = `fr_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 6)}`;

      const saved = await addFriend({
        id,
        source: "manual",
        friendCode: "",
        name: trimmedName,
        relationshipTag: manualTag,
        avatarType: manualAvatarType,
        avatarIconId: manualAvatarIconId,
        avatarDataUrl:
          manualAvatarType === "upload" ? manualAvatarDataUrl : "",
        sunSign,
        moonSign,
        risingSign,
        sunDegree,
        moonDegree,
        risingDegree,
      });

      soundEngine.playCupidReveal();
      setSelectedFriendId(saved.id);
      setManualName("");
      setManualBirthDate("");
      setManualBirthPlace("");
      setManualAvatarType("icon");
      setManualAvatarIconId(DEFAULT_GOOFY_AVATAR_ID);
      setManualAvatarDataUrl("");
      setSubTab("list");
    } catch {
      soundEngine.playBonk();
      setManualError("Could not add this friend right now. Please try again.");
    } finally {
      setSavingFriend(false);
    }
  };

  return (
    <section aria-label="Friends and Duo Vibe Check" className="space-y-6 lg:space-y-7">
      {/* Top Hero Header + Segmented Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-arcade font-bold uppercase tracking-wider text-[#38f9ff]">
            <Users className="h-4 w-4" />
            <span>COSMIC SQUAD · DUO SYNASTRY &amp; VIBE CHECK</span>
          </div>
          <h2 className="font-display text-[26px] sm:text-[36px] lg:text-[42px] font-extrabold tracking-tight text-white leading-[1.08] flex items-center gap-2.5 text-balance">
            <span>Friends &amp; Vibe Check</span>
            <SparklePixelIcon
              size={20}
              color="#c8ff2e"
              className="shrink-0 animate-pixel-twinkle"
            />
          </h2>
          <p className="text-[14.5px] sm:text-[15.5px] text-[#d4c8fa] max-w-2xl leading-relaxed">
            Add your friends by Cosmic Code or birth chart for a personalized
            daily duo reading, telepathy score, and who&apos;s texting first.
          </p>
        </div>

        {/* Segmented Control: Friends List | Streak Rescues | Add Friend */}
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl glass-sub p-1.5 self-start lg:self-auto shrink-0">
          <button
            id="friends-subtab-list"
            type="button"
            onClick={() => setSubTab("list")}
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-arcade text-xs font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap ${
              subTab === "list"
                ? "bg-[#38f9ff] text-[#0b071c] shadow-[0_6px_18px_rgba(56,249,255,0.32)]"
                : "text-[#d5c8fa] hover:text-white hover:bg-white/[0.08]"
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>Friends ({friends.length})</span>
          </button>

          <button
            id="friends-subtab-rescues"
            type="button"
            onClick={() => setSubTab("rescues")}
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-arcade text-xs font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap ${
              subTab === "rescues"
                ? "bg-[#ff4fd8] text-[#0b071c] shadow-[0_6px_18px_rgba(255,79,216,0.32)]"
                : pendingIncomingRescues.length > 0
                ? "text-[#ff8fe9] hover:text-white hover:bg-white/[0.08]"
                : "text-[#d5c8fa] hover:text-white hover:bg-white/[0.08]"
            }`}
          >
            <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
            <span>
              Rescues
              {pendingIncomingRescues.length > 0
                ? ` (${pendingIncomingRescues.length})`
                : ""}
            </span>
          </button>

          <button
            id="friends-subtab-add"
            type="button"
            onClick={() => setSubTab("add")}
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-arcade text-xs font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap ${
              subTab === "add"
                ? "bg-[#c8ff2e] text-[#0b071c] shadow-[0_6px_18px_rgba(200,255,46,0.32)]"
                : "text-[#d5c8fa] hover:text-white hover:bg-white/[0.08]"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5 shrink-0" />
            <span>Add Friend</span>
          </button>
        </div>
      </div>

      {/* Shareable Cosmic Friend Code Strip */}
      <div className="animate-stagger-1 rounded-[24px] glass-card border-[#38f9ff]/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <UserAvatar
            avatarType={profile.avatarType}
            avatarIconId={profile.avatarIconId}
            avatarDataUrl={profile.avatarDataUrl}
            alt={profile.name || "Your avatar"}
            size={48}
            className="border-[#38f9ff]/50"
          />
          <div className="min-w-0">
            <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-[#38f9ff]">
              YOUR SHAREABLE COSMIC FRIEND CODE
            </span>
            {profile.friendCode ? (
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <span className="font-mono text-lg sm:text-xl font-extrabold tracking-widest text-white">
                  {profile.friendCode}
                </span>
                <span className="text-xs text-[#c2b3ef]">
                  · Share this so friends can pull your Big Three &amp; avatar
                  instantly
                </span>
              </div>
            ) : (
              <p className="text-xs sm:text-[13px] text-[#d0c3f7] mt-0.5">
                Sign in with Google on My Chart to get your own live shareable
                Friend Code (you can still add friends manually right now!).
              </p>
            )}
          </div>
        </div>

        {profile.friendCode && (
          <button
            type="button"
            data-sfx="custom"
            onClick={() => void handleCopyMyCode()}
            className="w-full sm:w-auto shrink-0 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl pixel-btn-cyan px-4 py-2.5 font-arcade text-xs font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
          >
            {copiedMyCode ? (
              <>
                <Check className="h-4 w-4 stroke-[2.5]" />
                <span>Code Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy My Code</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* ================================================================ */}
      {/* STREAK RESCUES INBOX + 2-PER-WEEK HELPER QUOTA                   */}
      {/* ================================================================ */}
      {subTab === "rescues" && (
        <div className="space-y-6 animate-pop-in">
          {/* Weekly Friend Restore Allowance Card (Max 2 Per Week) */}
          <div className="rounded-[28px] glass-tint-pink border-[#ff4fd8]/50 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-arcade font-bold uppercase tracking-wider text-[#ff8fe9]">
                <Flame className="h-4 w-4" />
                <span>WEEKLY FRIEND RESTORE ALLOWANCE</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#ffe45e]">{getNextQuotaResetLabel()}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                {restoreQuota.remaining} of {restoreQuota.maxPerWeek} friend
                streak restores left this week
              </h3>
              <p className="text-sm text-[#e5d9ff] max-w-2xl leading-relaxed">
                Each user can restore up to 2 lost weekly streaks for added
                friends per week. Once used, your 2 rescue charges refill every
                Monday at 00:00 UTC.
              </p>
            </div>

            {/* 2 Visual Restore Charge Slots */}
            <div className="flex items-center gap-3 shrink-0">
              {[0, 1].map((slotIdx) => {
                const isUsed = slotIdx < restoreQuota.usedCount;
                return (
                  <div
                    key={`quota-slot-${slotIdx}`}
                    className={`rounded-2xl border px-4 py-3 text-center min-w-[110px] ${
                      isUsed
                        ? "bg-white/[0.04] border-white/15 text-[#9e8fcb]"
                        : "bg-[#c8ff2e]/18 border-[#c8ff2e]/75 text-white shadow-[0_6px_20px_rgba(200,255,46,0.2)]"
                    }`}
                  >
                    <span className="block font-mono text-lg font-extrabold tabular-nums">
                      {isUsed ? "USED" : "READY ✦"}
                    </span>
                    <span className="block text-[11px] font-bold opacity-85">
                      Restore #{slotIdx + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {rescueNotice && (
            <p
              role="status"
              className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-bold ${
                rescueNotice.type === "success"
                  ? "bg-[#c8ff2e]/15 border-[#c8ff2e]/70 text-[#eaffb3]"
                  : "bg-[#ff2a55]/15 border-[#ff2a55] text-[#ffb4c4]"
              }`}
            >
              {rescueNotice.text}
            </p>
          )}

          {!user || !hasCloudProfile ? (
            <div className="rounded-[28px] glass-card p-8 text-center space-y-3">
              <HeartHandshake className="h-9 w-9 text-[#ff79e2] mx-auto" />
              <h3 className="font-display text-xl font-extrabold text-white">
                Sign in with Google to use Streak Rescues
              </h3>
              <p className="text-sm text-[#cfc3f7] max-w-md mx-auto">
                Live streak rescues sync between Google accounts via Cosmic
                Friend Codes so friends can restore each other&apos;s missed
                days (max 2 restores/week).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT: Incoming Requests from Friends Asking YOU for Help */}
              <div className="lg:col-span-7 rounded-[28px] glass-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-xl font-extrabold text-white">
                      Friends Asking You to Restore ({pendingIncomingRescues.length})
                    </h3>
                    <p className="text-xs text-[#c5b6f2]">
                      Tap Restore Streak to save a friend&apos;s broken weekly
                      build object.
                    </p>
                  </div>
                </div>

                {pendingIncomingRescues.length === 0 ? (
                  <div className="rounded-2xl glass-sub p-6 text-center space-y-1.5">
                    <p className="font-display text-base font-extrabold text-white">
                      No pending SOS requests
                    </p>
                    <p className="text-xs text-[#c2b3ef]">
                      When a friend who added your Cosmic Code ({profile.friendCode})
                      loses their weekly streak and asks you for a save, it will
                      pop up here live!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingIncomingRescues.map((req) => {
                      const outOfQuota = restoreQuota.remaining <= 0;
                      const isBusy = busyRescueId === req.id;
                      return (
                        <div
                          key={req.id}
                          className="rounded-2xl glass-tint-cyan border-[#38f9ff]/45 p-4 space-y-3.5"
                        >
                          <div className="flex items-start gap-3">
                            <UserAvatar
                              avatarType={req.requesterAvatarType}
                              avatarIconId={req.requesterAvatarIconId}
                              avatarDataUrl={req.requesterAvatarDataUrl}
                              alt={req.requesterName}
                              size={46}
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-[#38f9ff]">
                                <span>{req.buildWeekLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span>{req.objectName}</span>
                              </div>
                              <h4 className="font-display text-base font-extrabold text-white">
                                {req.requesterName} lost their weekly streak
                              </h4>
                              <p className="text-xs font-mono text-[#d8ccf8]">
                                {req.missedDates.length} missed{" "}
                                {req.missedDates.length === 1 ? "day" : "days"}:{" "}
                                {req.missedDates.join(", ")}
                              </p>
                              {req.note && (
                                <p className="pt-1 text-sm text-[#fff1a8] italic">
                                  &ldquo;{req.note}&rdquo;
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                            <button
                              type="button"
                              data-sfx="custom"
                              disabled={isBusy || outOfQuota}
                              onClick={() => void handleApproveIncoming(req)}
                              className={`flex-1 min-h-[44px] rounded-xl px-4 py-2 font-arcade text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-all ${
                                outOfQuota
                                  ? "bg-white/10 text-[#a99ad6] border border-white/15 cursor-not-allowed"
                                  : "pixel-btn-lime cursor-pointer disabled:opacity-60"
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <ShieldCheck className="h-4 w-4" />
                              )}
                              <span>
                                {outOfQuota
                                  ? "Weekly Limit Reached (2/2 Used)"
                                  : isBusy
                                  ? "Restoring..."
                                  : `Restore Streak (Uses 1/${restoreQuota.maxPerWeek})`}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeclineIncoming(req)}
                              className="min-h-[44px] rounded-xl glass-sub border-white/20 px-4 py-2 font-arcade text-xs font-bold uppercase text-[#d8ccf8] hover:text-[#ffb4c4] hover:border-[#ff2a55]/50 cursor-pointer disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {resolvedIncomingRescues.length > 0 && (
                  <div className="pt-3 border-t border-white/10 space-y-2">
                    <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-[#b7a8df]">
                      RECENT RESCUE HISTORY
                    </span>
                    <ul className="space-y-1.5">
                      {resolvedIncomingRescues.slice(0, 6).map((req) => (
                        <li
                          key={req.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2 text-xs"
                        >
                          <span className="text-[#e6defc] truncate">
                            <strong className="text-white">
                              {req.requesterName}
                            </strong>{" "}
                            · {req.buildWeekLabel}
                          </span>
                          <span
                            className={`font-mono text-[11px] font-bold uppercase shrink-0 ${
                              req.status === "approved" ||
                              req.status === "claimed"
                                ? "text-[#c8ff2e]"
                                : "text-[#a99ad6]"
                            }`}
                          >
                            {req.status === "approved" ||
                            req.status === "claimed"
                              ? "Restored"
                              : req.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* RIGHT: Your Outgoing Rescue Requests */}
              <div className="lg:col-span-5 rounded-[28px] glass-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-extrabold text-white">
                    Requests You Sent ({outgoingRescueRequests.length})
                  </h3>
                  {onOpenStreaksTab && (
                    <button
                      type="button"
                      onClick={onOpenStreaksTab}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#ffe45e] hover:underline cursor-pointer"
                    >
                      <CalendarIcon className="h-3.5 w-3.5" />
                      <span>Streak Calendar</span>
                    </button>
                  )}
                </div>

                {outgoingRescueRequests.length === 0 ? (
                  <div className="rounded-2xl glass-sub p-5 space-y-2">
                    <p className="text-sm font-semibold text-white">
                      No sent requests yet
                    </p>
                    <p className="text-xs text-[#c5b6f2] leading-relaxed">
                      If you miss a day in your weekly build streak, open the
                      Streak Calendar (or any synced friend&apos;s card) to ask
                      a friend to restore it for you.
                    </p>
                    {onOpenStreaksTab && (
                      <button
                        type="button"
                        onClick={onOpenStreaksTab}
                        className="mt-1 min-h-[40px] rounded-xl pixel-btn-cyan px-4 py-2 font-arcade text-[11px] font-bold uppercase cursor-pointer"
                      >
                        Go to Streak Calendar
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {outgoingRescueRequests.slice(0, 8).map((req) => (
                      <div
                        key={req.id}
                        className="rounded-2xl glass-sub p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-extrabold text-white truncate">
                            Asked {req.helperName}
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
                              ? "Approved ✦"
                              : req.status === "claimed"
                              ? "Restored"
                              : req.status}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-[#c5b6f2]">
                          {req.buildWeekLabel} · {req.objectName} ·{" "}
                          {req.missedDates.length} missed{" "}
                          {req.missedDates.length === 1 ? "day" : "days"}
                        </p>

                        {req.status === "approved" && (
                          <button
                            type="button"
                            data-sfx="custom"
                            disabled={busyRescueId === req.id}
                            onClick={() => void handleClaimOutgoing(req)}
                            className="w-full min-h-[40px] rounded-xl pixel-btn-lime px-3 py-2 font-arcade text-xs font-bold uppercase cursor-pointer"
                          >
                            {busyRescueId === req.id
                              ? "Restoring..."
                              : "Claim Restored Streak"}
                          </button>
                        )}

                        {req.status === "pending" && (
                          <button
                            type="button"
                            disabled={busyRescueId === req.id}
                            onClick={() => void handleCancelOutgoing(req.id)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#ffb4c4] hover:underline cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Cancel request</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* ADD FRIEND TAB                                                   */}
      {/* ================================================================ */}
      {subTab === "add" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pop-in">
          {/* Mode Selector + Form */}
          <div className="lg:col-span-7 rounded-[28px] glass-card p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                Add a Friend to Your Orbit
              </h3>
              <div className="inline-flex items-center gap-1 rounded-xl glass-sub p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAddMode("code");
                    setManualError(null);
                  }}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    addMode === "code"
                      ? "bg-[#ff4fd8] text-[#0b071c]"
                      : "text-[#cfc3f7] hover:text-white"
                  }`}
                >
                  By Friend Code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddMode("manual");
                    setCodeError(null);
                  }}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    addMode === "manual"
                      ? "bg-[#c8ff2e] text-[#0b071c]"
                      : "text-[#cfc3f7] hover:text-white"
                  }`}
                >
                  Manual Chart
                </button>
              </div>
            </div>

            {addMode === "code" ? (
              <div className="space-y-4">
                <p className="text-[13.5px] text-[#d2c5fa] leading-relaxed">
                  Paste another Blame Tsuki user&apos;s Cosmic Friend Code to
                  sync their avatar and Big Three directly into your squad.
                </p>

                <form onSubmit={handleLookupCode} className="space-y-3.5">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#38f9ff]" />
                      <input
                        id="friend-code-search-input"
                        type="text"
                        value={codeInput}
                        onChange={(e) =>
                          setCodeInput(normalizeFriendCodeInput(e.target.value))
                        }
                        placeholder="Enter code (e.g. TSK7X4M9P2)"
                        maxLength={16}
                        className="pixel-input w-full rounded-xl pl-10 pr-3.5 py-3 font-mono text-sm font-bold uppercase tracking-widest text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-[#8678b5]"
                      />
                    </div>
                    <button
                      id="lookup-friend-code-btn"
                      type="submit"
                      disabled={codeSearching}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl pixel-btn-cyan font-arcade text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {codeSearching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      <span>{codeSearching ? "Searching..." : "Find Friend"}</span>
                    </button>
                  </div>

                  {codeError && (
                    <p
                      role="alert"
                      className="rounded-xl bg-[#ff2a55]/15 border border-[#ff2a55] px-3.5 py-2.5 text-xs font-bold text-[#ffb4c4]"
                    >
                      {codeError}
                    </p>
                  )}
                </form>

                {codeFound && (
                  <div className="rounded-2xl glass-tint-lime p-4 sm:p-5 space-y-4 animate-pop-in">
                    <div className="flex items-center gap-3.5">
                      <UserAvatar
                        avatarType={codeFound.avatarType}
                        avatarIconId={codeFound.avatarIconId}
                        avatarDataUrl={codeFound.avatarDataUrl}
                        alt={codeFound.name}
                        size={56}
                      />
                      <div className="min-w-0">
                        <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-[#c8ff2e]">
                          COSMIC PROFILE FOUND ✦ {codeFound.friendCode}
                        </span>
                        <h4 className="font-display text-lg font-extrabold text-white truncate">
                          {codeFound.name}
                        </h4>
                        <p className="text-xs font-mono font-bold text-[#e6defc]">
                          ☉{ZODIAC_SYMBOLS[codeFound.sunSign]}{" "}
                          {codeFound.sunSign} · ☽
                          {ZODIAC_SYMBOLS[codeFound.moonSign]}{" "}
                          {codeFound.moonSign} · ↑
                          {ZODIAC_SYMBOLS[codeFound.risingSign]}{" "}
                          {codeFound.risingSign}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <select
                        aria-label="Relationship label"
                        value={codeTag}
                        onChange={(e) =>
                          setCodeTag(e.target.value as RelationshipTag)
                        }
                        className="pixel-input glass-select rounded-xl px-3.5 py-2.5 text-sm font-bold text-white"
                      >
                        {RELATIONSHIP_TAGS.map((tag) => (
                          <option
                            key={tag}
                            value={tag}
                            className="bg-[#140c2e] text-white"
                          >
                            Vibe: {tag}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={savingFriend}
                        onClick={() => void handleConfirmAddCodeFriend()}
                        className="flex-1 min-h-[46px] rounded-xl pixel-btn-lime px-4 py-2.5 font-arcade text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {savingFriend ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <UserPlus className="h-4 w-4" />
                        )}
                        <span>Add &amp; Run Vibe Check</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#bfb0eb]">
                  <span>Friend doesn&apos;t have an account yet?</span>
                  <button
                    type="button"
                    onClick={() => setAddMode("manual")}
                    className="font-bold text-[#c8ff2e] hover:underline cursor-pointer"
                  >
                    Add them manually with their signs or birthday →
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleManualAddSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="manual-friend-name"
                      className="block mb-1.5 font-arcade text-xs font-bold uppercase tracking-wider text-[#ff7be2]"
                    >
                      Friend&apos;s Name
                    </label>
                    <input
                      id="manual-friend-name"
                      type="text"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="e.g. Maya, Arjun, Sam"
                      maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                      required
                      className="pixel-input w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-[#8678b5]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="manual-friend-tag"
                      className="block mb-1.5 font-arcade text-xs font-bold uppercase tracking-wider text-[#ffe45e]"
                    >
                      Relationship Vibe
                    </label>
                    <select
                      id="manual-friend-tag"
                      value={manualTag}
                      onChange={(e) =>
                        setManualTag(e.target.value as RelationshipTag)
                      }
                      className="pixel-input glass-select w-full rounded-xl px-3.5 py-2.5 text-sm font-bold text-white"
                    >
                      {RELATIONSHIP_TAGS.map((tag) => (
                        <option
                          key={tag}
                          value={tag}
                          className="bg-[#140c2e] text-white"
                        >
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <AvatarPicker
                  avatarType={manualAvatarType}
                  avatarIconId={manualAvatarIconId}
                  avatarDataUrl={manualAvatarDataUrl}
                  onChange={({
                    avatarType: t,
                    avatarIconId: id,
                    avatarDataUrl: url,
                  }) => {
                    setManualAvatarType(t);
                    setManualAvatarIconId(id);
                    setManualAvatarDataUrl(url);
                  }}
                  label="Friend's Goofy Icon or Photo"
                  compact={true}
                />

                {/* Choose Sign Pickers OR Birth Details Auto-Calc */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-arcade text-xs font-bold uppercase tracking-wider text-[#38f9ff]">
                      Friend&apos;s Big Three
                    </span>
                    <div className="inline-flex rounded-lg glass-sub p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setManualChartMode("signs")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          manualChartMode === "signs"
                            ? "bg-white/15 text-white"
                            : "text-[#b8a9e6]"
                        }`}
                      >
                        Pick Signs
                      </button>
                      <button
                        type="button"
                        onClick={() => setManualChartMode("birth")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          manualChartMode === "birth"
                            ? "bg-white/15 text-white"
                            : "text-[#b8a9e6]"
                        }`}
                      >
                        Birth Info
                      </button>
                    </div>
                  </div>

                  {manualChartMode === "signs" ? (
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label
                          htmlFor="friend-sun-select"
                          className="block mb-1 text-[11px] font-arcade font-bold text-[#ffe45e]"
                        >
                          ☉ SUN
                        </label>
                        <select
                          id="friend-sun-select"
                          value={manualSun}
                          onChange={(e) =>
                            setManualSun(e.target.value as ZodiacSign)
                          }
                          className="pixel-input glass-select w-full rounded-xl px-2.5 py-2.5 text-xs sm:text-sm font-bold text-white"
                        >
                          {ZODIAC_ORDER.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="bg-[#140c2e] text-white"
                            >
                              {ZODIAC_SYMBOLS[s]} {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="friend-moon-select"
                          className="block mb-1 text-[11px] font-arcade font-bold text-[#38f9ff]"
                        >
                          ☽ MOON
                        </label>
                        <select
                          id="friend-moon-select"
                          value={manualMoon}
                          onChange={(e) =>
                            setManualMoon(e.target.value as ZodiacSign)
                          }
                          className="pixel-input glass-select w-full rounded-xl px-2.5 py-2.5 text-xs sm:text-sm font-bold text-white"
                        >
                          {ZODIAC_ORDER.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="bg-[#140c2e] text-white"
                            >
                              {ZODIAC_SYMBOLS[s]} {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="friend-rising-select"
                          className="block mb-1 text-[11px] font-arcade font-bold text-[#c8ff2e]"
                        >
                          ↑ RISING
                        </label>
                        <select
                          id="friend-rising-select"
                          value={manualRising}
                          onChange={(e) =>
                            setManualRising(e.target.value as ZodiacSign)
                          }
                          className="pixel-input glass-select w-full rounded-xl px-2.5 py-2.5 text-xs sm:text-sm font-bold text-white"
                        >
                          {ZODIAC_ORDER.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="bg-[#140c2e] text-white"
                            >
                              {ZODIAC_SYMBOLS[s]} {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label
                          htmlFor="friend-birth-date"
                          className="block mb-1 text-[11px] font-arcade font-bold text-[#ffe45e]"
                        >
                          BIRTH DATE
                        </label>
                        <input
                          id="friend-birth-date"
                          type="date"
                          value={manualBirthDate}
                          onChange={(e) => setManualBirthDate(e.target.value)}
                          required={manualChartMode === "birth"}
                          className="pixel-input w-full rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="friend-birth-time"
                          className="block mb-1 text-[11px] font-arcade font-bold text-[#38f9ff]"
                        >
                          BIRTH TIME
                        </label>
                        <input
                          id="friend-birth-time"
                          type="time"
                          value={manualBirthTime}
                          onChange={(e) => setManualBirthTime(e.target.value)}
                          className="pixel-input w-full rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="friend-birth-city"
                          className="block mb-1 text-[11px] font-arcade font-bold text-[#c8ff2e]"
                        >
                          CITY
                        </label>
                        <div className="relative">
                          <MapPin className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#ff4fd8]" />
                          <input
                            id="friend-birth-city"
                            type="text"
                            value={manualBirthPlace}
                            onChange={(e) =>
                              setManualBirthPlace(e.target.value)
                            }
                            placeholder="Mumbai, London..."
                            className="pixel-input w-full rounded-xl pl-8 pr-2.5 py-2 text-xs font-semibold text-white placeholder:text-[#8678b5]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {manualError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#ff2a55]/15 border border-[#ff2a55] px-3.5 py-2.5 text-xs font-bold text-[#ffb4c4]"
                  >
                    {manualError}
                  </p>
                )}

                <button
                  id="save-manual-friend-btn"
                  type="submit"
                  disabled={savingFriend}
                  className="pixel-btn-lime w-full min-h-[48px] rounded-2xl py-3 px-5 font-arcade text-xs sm:text-sm font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingFriend ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  <span>
                    {savingFriend
                      ? "Adding Friend..."
                      : "Add Friend & Check Vibe ✦"}
                  </span>
                </button>
              </form>
            )}
          </div>

          {/* Right Explainer / Quick Squad Preview */}
          <div className="lg:col-span-5 rounded-[28px] glass-card p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-extrabold text-white">
              Your Current Squad ({friends.length})
            </h3>
            {friends.length === 0 ? (
              <p className="text-sm text-[#c7b9f5] leading-relaxed">
                No friends added yet! Paste a friend&apos;s Cosmic Code or add
                your bestie manually to unlock personalized daily duo readings,
                telepathy scores, and shared delusion checks.
              </p>
            ) : (
              <div className="space-y-2.5">
                {friends.slice(0, 6).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setSelectedFriendId(f.id);
                      setSubTab("list");
                    }}
                    className="w-full flex items-center gap-3 rounded-2xl glass-sub hover:border-[#38f9ff]/60 p-3 text-left transition-all cursor-pointer"
                  >
                    <UserAvatar
                      avatarType={f.avatarType}
                      avatarIconId={f.avatarIconId}
                      avatarDataUrl={f.avatarDataUrl}
                      alt={f.name}
                      size={42}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block font-display text-sm font-extrabold text-white truncate">
                        {f.name}
                      </span>
                      <span className="block text-[11.5px] font-mono text-[#c9bcf5] truncate">
                        {f.relationshipTag} · ☉{ZODIAC_SYMBOLS[f.sunSign]}{" "}
                        {f.sunSign} · ☽{ZODIAC_SYMBOLS[f.moonSign]} {f.moonSign}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#38f9ff] shrink-0">
                      Vibe →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* FRIENDS LIST + PERSONALIZED DUO READING & VIBE CHECK             */}
      {/* ================================================================ */}
      {subTab === "list" && (
        <div className="animate-pop-in">
          {friendsLoading ? (
            <div className="rounded-[28px] glass-card p-10 text-center space-y-3">
              <Loader2 className="h-7 w-7 animate-spin text-[#38f9ff] mx-auto" />
              <p className="font-arcade text-xs uppercase tracking-wider text-[#d4c8fa]">
                Loading your cosmic squad...
              </p>
            </div>
          ) : friends.length === 0 ? (
            <div className="rounded-[28px] glass-card p-8 sm:p-12 text-center space-y-4">
              <Users className="h-10 w-10 text-[#38f9ff] mx-auto" />
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-2xl font-extrabold text-white">
                  Your Cosmic Squad is Empty
                </h3>
                <p className="text-sm text-[#cfc3f7]">
                  Add your bestie, crush, or chaos twin to unlock daily duo
                  readings and synastry vibe checks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab("add")}
                className="pixel-btn-lime min-h-[46px] inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-arcade text-xs font-bold uppercase tracking-wide cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                <span>Add Your First Friend</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Rail: Added Friends List */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="font-arcade text-xs font-bold uppercase tracking-wider text-[#c7b9f5]">
                    ADDED FRIENDS ({friends.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubTab("add")}
                    className="text-xs font-bold text-[#c8ff2e] hover:underline cursor-pointer"
                  >
                    + Add New
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-0.5">
                  {friends.map((friend) => {
                    const isSelected = selectedFriend?.id === friend.id;
                    return (
                      <div
                        key={friend.id}
                        className={`group rounded-2xl border transition-all ${
                          isSelected
                            ? "glass-tint-cyan border-[#38f9ff]/75 shadow-[0_10px_28px_rgba(56,249,255,0.18)]"
                            : "glass-sub border-white/15 hover:border-white/35"
                        }`}
                      >
                        <div className="flex items-center gap-2 p-2.5 sm:p-3">
                          <button
                            type="button"
                            data-sfx="custom"
                            onClick={() => {
                              soundEngine.playMysticalClick("sparkle");
                              setSelectedFriendId(friend.id);
                              setRerollNonce(0);
                            }}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <UserAvatar
                              avatarType={friend.avatarType}
                              avatarIconId={friend.avatarIconId}
                              avatarDataUrl={friend.avatarDataUrl}
                              alt={friend.name}
                              size={46}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-display text-[15px] font-extrabold text-white truncate">
                                  {friend.name}
                                </span>
                              </div>
                              <div className="text-[11.5px] font-medium text-[#d4c8fa] truncate">
                                {friend.relationshipTag} ·{" "}
                                {friend.source === "code" ? "Synced" : "Manual"}
                              </div>
                              <div className="mt-0.5 text-[11px] font-mono font-bold text-[#ffe45e] truncate">
                                ☉{ZODIAC_SYMBOLS[friend.sunSign]}{" "}
                                {friend.sunSign} · ☽
                                {ZODIAC_SYMBOLS[friend.moonSign]}{" "}
                                {friend.moonSign} · ↑
                                {ZODIAC_SYMBOLS[friend.risingSign]}{" "}
                                {friend.risingSign}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            aria-label={`Remove ${friend.name}`}
                            title={`Remove ${friend.name}`}
                            onClick={() => {
                              void removeFriend(friend.id);
                            }}
                            className="shrink-0 flex h-9 w-9 items-center justify-center rounded-xl text-[#a99ad6] hover:text-[#ff6b8b] hover:bg-[#ff2a55]/15 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Main Stage: Personalized Duo Reading & Vibe Check */}
              {selectedFriend && activeReading && (
                <div
                  key={`${selectedFriend.id}-${rerollNonce}`}
                  className="lg:col-span-8 space-y-5 animate-pop-in"
                >
                  {/* Duo Matchup Hero Card */}
                  <div className="rounded-[28px] glass-card p-5 sm:p-7 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="flex items-center -space-x-2.5 shrink-0">
                          <UserAvatar
                            avatarType={profile.avatarType}
                            avatarIconId={profile.avatarIconId}
                            avatarDataUrl={profile.avatarDataUrl}
                            alt={profile.name || "You"}
                            size={56}
                            className="ring-2 ring-[#ffe45e]/70 z-10"
                          />
                          <UserAvatar
                            avatarType={selectedFriend.avatarType}
                            avatarIconId={selectedFriend.avatarIconId}
                            avatarDataUrl={selectedFriend.avatarDataUrl}
                            alt={selectedFriend.name}
                            size={56}
                            className="ring-2 ring-[#ff4fd8]/70"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-[#38f9ff]">
                            <span>{activeReading.elementCombo}</span>
                            <span aria-hidden="true">·</span>
                            <span>{selectedFriend.relationshipTag}</span>
                          </div>
                          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
                            {profile.name.trim() || profile.sunSign} ×{" "}
                            {selectedFriend.name}
                          </h3>
                          <p className="text-xs font-arcade font-bold uppercase tracking-wider text-[#c8ff2e]">
                            ✦ {activeReading.duoArchetype}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label="Change friend relationship label"
                          value={selectedFriend.relationshipTag}
                          onChange={(e) => {
                            const nextTag = e.target.value as RelationshipTag;
                            soundEngine.playMysticalClick("bubble");
                            void updateFriendTag(selectedFriend.id, nextTag);
                          }}
                          className="pixel-input glass-select rounded-xl px-3 py-2 text-xs font-bold text-white min-h-[40px]"
                        >
                          {RELATIONSHIP_TAGS.map((tag) => (
                            <option
                              key={tag}
                              value={tag}
                              className="bg-[#140c2e] text-white"
                            >
                              {tag}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          data-sfx="custom"
                          onClick={() => {
                            soundEngine.playSlotReroll();
                            setRerollNonce((n) => n + 1);
                          }}
                          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl glass-sub border-[#ff4fd8]/45 px-3.5 py-2 text-xs font-bold text-[#ffb4ec] hover:bg-[#ff4fd8]/15 hover:text-white transition-colors cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Re-check</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Ask Friend to Restore Lost Weekly Streak Strip */}
                    {user &&
                      hasCloudProfile &&
                      selectedFriend.source === "code" &&
                      primaryLostStreak?.isLost && (
                        <div className="rounded-2xl glass-tint-yellow border-[#ffe45e]/45 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-[#ffe45e]">
                              LOST WEEKLY STREAK · {primaryLostStreak.buildWeekLabel}
                            </span>
                            <p className="text-xs sm:text-sm font-semibold text-white truncate">
                              Missed {primaryLostStreak.missedDates.length}{" "}
                              {primaryLostStreak.missedDates.length === 1
                                ? "day"
                                : "days"}{" "}
                              on {primaryLostStreak.objectName}
                            </p>
                          </div>
                          <button
                            type="button"
                            data-sfx="custom"
                            disabled={
                              quickSendingFriendId === selectedFriend.id ||
                              outgoingRescueRequests.some(
                                (r) =>
                                  r.status === "pending" &&
                                  r.helperFriendCode ===
                                    selectedFriend.friendCode &&
                                  r.buildWeekLabel ===
                                    primaryLostStreak.buildWeekLabel
                              )
                            }
                            onClick={() => void handleQuickAskFriendRescue()}
                            className="shrink-0 min-h-[40px] rounded-xl pixel-btn-lime px-3.5 py-2 font-arcade text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            {quickSendingFriendId === selectedFriend.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {outgoingRescueRequests.some(
                                (r) =>
                                  r.status === "pending" &&
                                  r.helperFriendCode ===
                                    selectedFriend.friendCode &&
                                  r.buildWeekLabel ===
                                    primaryLostStreak.buildWeekLabel
                              )
                                ? "Rescue Requested"
                                : "Ask to Restore Streak"}
                            </span>
                          </button>
                        </div>
                      )}

                    {rescueNotice && subTab === "list" && (
                      <p
                        role="status"
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                          rescueNotice.type === "success"
                            ? "bg-[#c8ff2e]/15 border-[#c8ff2e]/70 text-[#eaffb3]"
                            : "bg-[#ff2a55]/15 border-[#ff2a55] text-[#ffb4c4]"
                        }`}
                      >
                        {rescueNotice.text}
                      </p>
                    )}

                    {/* 3 Live Meters: Overall Vibe / Chaos / Telepathy */}
                    <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                      <div className="rounded-2xl glass-tint-lime p-3 sm:p-4 space-y-2">
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="font-arcade text-[10px] sm:text-[11px] font-bold uppercase text-[#c8ff2e]">
                            VIBE MATCH
                          </span>
                          <span className="font-mono text-base sm:text-xl font-extrabold text-white tabular-nums">
                            {activeReading.vibeScore}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-black/35 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#c8ff2e] meter-shimmer"
                            style={{ width: `${activeReading.vibeScore}%` }}
                          />
                        </div>
                      </div>

                      <div className="rounded-2xl glass-tint-pink p-3 sm:p-4 space-y-2">
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="font-arcade text-[10px] sm:text-[11px] font-bold uppercase text-[#ff79e2]">
                            CHAOS LVL
                          </span>
                          <span className="font-mono text-base sm:text-xl font-extrabold text-white tabular-nums">
                            {activeReading.chaosScore}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-black/35 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#ff4fd8] meter-shimmer"
                            style={{ width: `${activeReading.chaosScore}%` }}
                          />
                        </div>
                      </div>

                      <div className="rounded-2xl glass-tint-cyan p-3 sm:p-4 space-y-2">
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="font-arcade text-[10px] sm:text-[11px] font-bold uppercase text-[#38f9ff]">
                            TELEPATHY
                          </span>
                          <span className="font-mono text-base sm:text-xl font-extrabold text-white tabular-nums">
                            {activeReading.telepathyScore}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-black/35 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#38f9ff] meter-shimmer"
                            style={{
                              width: `${activeReading.telepathyScore}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Headline & Full Personalized Reading */}
                    <div className="space-y-2.5">
                      <h4 className="font-display text-lg sm:text-[22px] font-extrabold text-[#ffe45e] leading-snug text-balance">
                        {activeReading.headline}
                      </h4>
                      <p className="text-[15px] sm:text-[16px] text-[#f2ecff] leading-relaxed">
                        {activeReading.personalizedReading}
                      </p>
                      <p className="text-xs font-mono text-[#b7a8df]">
                        {activeReading.aspectSummary}
                      </p>
                    </div>
                  </div>

                  {/* 4-Card Duo Vibe Breakdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-3xl glass-tint-violet p-5 space-y-1.5">
                      <span className="block font-arcade text-[11px] font-bold uppercase tracking-wider text-[#d4a5ff]">
                        SHARED DELUSION OF THE DAY
                      </span>
                      <p className="text-[14.5px] font-medium text-white leading-relaxed">
                        {activeReading.sharedDelusion}
                      </p>
                    </div>

                    <div className="rounded-3xl glass-tint-cyan p-5 space-y-1.5">
                      <span className="block font-arcade text-[11px] font-bold uppercase tracking-wider text-[#38f9ff]">
                        WHO&apos;S TEXTING FIRST
                      </span>
                      <p className="text-[14.5px] font-medium text-white leading-relaxed">
                        {activeReading.whoTextsFirst}
                      </p>
                    </div>

                    <div className="rounded-3xl glass-tint-lime p-5 space-y-1.5">
                      <span className="block font-arcade text-[11px] font-bold uppercase tracking-wider text-[#c8ff2e]">
                        HANGOUT VERDICT
                      </span>
                      <p className="text-[14.5px] font-medium text-white leading-relaxed">
                        {activeReading.hangoutVerdict}
                      </p>
                    </div>

                    <div className="rounded-3xl glass-tint-red p-5 space-y-1.5">
                      <span className="block font-arcade text-[11px] font-bold uppercase tracking-wider text-[#ff8aa1]">
                        DUO WATCHOUT
                      </span>
                      <p className="text-[14.5px] font-medium text-white leading-relaxed">
                        {activeReading.watchout}
                      </p>
                    </div>
                  </div>

                  {/* Cosmic Excuse Footer */}
                  <div className="rounded-2xl glass-sub border-[#ffe45e]/35 px-5 py-4 flex items-center gap-3">
                    <Sparkles className="h-5 w-5 shrink-0 text-[#ffe45e]" />
                    <div className="min-w-0">
                      <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-[#ffe45e]">
                        OFFICIAL DUO EXCUSE FOR TODAY
                      </span>
                      <p className="text-sm font-semibold text-white italic">
                        {activeReading.cosmicExcuse}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
