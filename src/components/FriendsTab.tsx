import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Check,
  ChevronRight,
  Copy,
  HeartHandshake,
  Loader2,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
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
  type PublicFriendLookupResult,
} from "../lib/userAccount";
import type {
  AvatarType,
  FriendProfile,
  FriendRequest,
  GoofyAvatarId,
  RelationshipTag,
  StreakRescueRequest,
  UserProfile,
  ZodiacSign,
} from "../types";
import { AvatarPicker } from "./AvatarPicker";
import { DEFAULT_GOOFY_AVATAR_ID, UserAvatar } from "./GoofyAvatars";

interface FriendsTabProps {
  profile: UserProfile;
  initialSubTab?: "list" | "add" | "requests" | "rescues";
  initialFriendId?: string | null;
  onConsumeInitialTarget?: () => void;
  onOpenStreaksTab?: () => void;
}

type CodeFeedback =
  | { kind: "info"; text: string; friendToOpen?: FriendProfile }
  | { kind: "success"; text: string }
  | { kind: "error"; text: string };

export function FriendsTab({
  profile,
  initialSubTab,
  initialFriendId,
  onConsumeInitialTarget,
  onOpenStreaksTab,
}: FriendsTabProps) {
  const {
    user,
    hasCloudProfile,
    friends,
    friendsLoading,
    streakData,
    incomingFriendRequests,
    outgoingFriendRequests,
    incomingRescueRequests,
    outgoingRescueRequests,
    restoreQuota,
    addFriend,
    updateFriendTag,
    removeFriend,
    lookupFriendByCode,
    sendFriendCodeRequest,
    acceptFriendCodeRequest,
    declineFriendCodeRequest,
    cancelFriendCodeRequest,
    sendStreakRescueRequest,
    approveFriendRescue,
    declineFriendRescue,
    cancelMyRescueRequest,
    claimApprovedRescue,
  } = useAuth();

  // Vibe Check ONLY opens when user clicks a friend's name (null by default)
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(
    initialFriendId ?? null
  );
  const [rerollNonce, setRerollNonce] = useState(0);
  const [copiedMyCode, setCopiedMyCode] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);

  // Unified subtle feedback
  const [notice, setNotice] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Simple Friend Code Add state
  const [codeInput, setCodeInput] = useState("");
  const [codeSearching, setCodeSearching] = useState(false);
  const [codeSending, setCodeSending] = useState(false);
  const [codeFeedback, setCodeFeedback] = useState<CodeFeedback | null>(null);
  const [codeFound, setCodeFound] = useState<PublicFriendLookupResult | null>(
    null
  );

  // Optional Manual Chart state (hidden behind a subtle button)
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
  const [savingManual, setSavingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const todayKey = getTodayKey();

  // Sync deep-link from notifications (e.g., open a specific friend's vibe check or requests list)
  useEffect(() => {
    if (initialFriendId) {
      setSelectedFriendId(initialFriendId);
      setShowManualForm(false);
      onConsumeInitialTarget?.();
    } else if (initialSubTab === "requests" || initialSubTab === "rescues") {
      setSelectedFriendId(null);
      setShowManualForm(false);
      onConsumeInitialTarget?.();
    } else if (initialSubTab === "add") {
      setSelectedFriendId(null);
      onConsumeInitialTarget?.();
    }
  }, [initialFriendId, initialSubTab, onConsumeInitialTarget]);

  const primaryLostStreak = useMemo(
    () => getPrimaryLostWeeklyStreak(streakData.checkInDates, todayKey),
    [streakData.checkInDates, todayKey]
  );

  const friendCodesSet = useMemo(() => {
    const set = new Set<string>();
    for (const f of friends) {
      if (f.friendCode) set.add(f.friendCode.toUpperCase());
    }
    return set;
  }, [friends]);

  const friendUidsSet = useMemo(() => {
    const set = new Set<string>();
    for (const f of friends) {
      if (f.friendUid) set.add(f.friendUid);
    }
    return set;
  }, [friends]);

  const isAlreadyFriend = (code?: string, uid?: string) => {
    const normCode = code ? normalizeFriendCodeInput(code) : "";
    if (normCode && friendCodesSet.has(normCode)) return true;
    if (uid && friendUidsSet.has(uid)) return true;
    return false;
  };

  // Filter out stale pending requests for people already in your Friends list
  const pendingIncomingFriends = useMemo(
    () =>
      incomingFriendRequests.filter(
        (r) =>
          r.status === "pending" &&
          !isAlreadyFriend(r.senderFriendCode, r.senderUid)
      ),
    [incomingFriendRequests, friendCodesSet, friendUidsSet]
  );

  const pendingOutgoingFriends = useMemo(
    () =>
      outgoingFriendRequests.filter(
        (r) =>
          r.status === "pending" &&
          !isAlreadyFriend(r.recipientFriendCode, r.recipientUid)
      ),
    [outgoingFriendRequests, friendCodesSet, friendUidsSet]
  );

  const pendingIncomingRescues = useMemo(
    () => incomingRescueRequests.filter((r) => r.status === "pending"),
    [incomingRescueRequests]
  );

  const activeOutgoingRescues = useMemo(
    () =>
      outgoingRescueRequests.filter(
        (r) => r.status === "pending" || r.status === "approved"
      ),
    [outgoingRescueRequests]
  );

  const hasAnyPendingActivity =
    pendingIncomingFriends.length > 0 ||
    pendingOutgoingFriends.length > 0 ||
    pendingIncomingRescues.length > 0 ||
    activeOutgoingRescues.length > 0;

  const selectedFriend = useMemo(() => {
    if (!selectedFriendId) return null;
    return friends.find((f) => f.id === selectedFriendId) ?? null;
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

  const handleCopyMyCode = async () => {
    if (!profile.friendCode) return;
    try {
      await navigator.clipboard.writeText(profile.friendCode);
      soundEngine.playMysticalClick("sparkle");
      setCopiedMyCode(true);
      window.setTimeout(() => setCopiedMyCode(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  // --- Simple Add Friend by Code Flow ---

  const handleFindByCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setCodeFeedback(null);
    setCodeFound(null);

    const normalized = normalizeFriendCodeInput(codeInput);
    if (!normalized) return;

    if (!user || !hasCloudProfile) {
      setCodeFeedback({
        kind: "info",
        text: "Sign in with Google on My Chart to send Friend Code requests.",
      });
      return;
    }

    if (!BLUEPRINT_LIMITS.FRIEND_CODE_PATTERN.test(normalized)) {
      setCodeFeedback({
        kind: "info",
        text: "Enter a full Cosmic Friend Code (e.g. TSK7X4M9P2).",
      });
      return;
    }

    if (profile.friendCode && normalized === profile.friendCode) {
      setCodeFeedback({
        kind: "info",
        text: "That's your own Friend Code — share it so a friend can add you.",
      });
      return;
    }

    // Check existing Friends list FIRST — NEVER show an error if already friends!
    const existingLocalFriend = friends.find(
      (f) => f.friendCode.toUpperCase() === normalized
    );
    if (existingLocalFriend) {
      soundEngine.playMysticalClick("sparkle");
      setCodeInput("");
      setCodeFeedback({
        kind: "info",
        text: `You're already friends with ${existingLocalFriend.name}.`,
        friendToOpen: existingLocalFriend,
      });
      return;
    }

    // Check if they already sent you a pending request
    const incomingFromThem = pendingIncomingFriends.find(
      (r) => r.senderFriendCode.toUpperCase() === normalized
    );
    if (incomingFromThem) {
      soundEngine.playMysticalClick("sparkle");
      setCodeFeedback({
        kind: "info",
        text: `${incomingFromThem.senderName} already sent you a request — accept it below!`,
      });
      return;
    }

    // Check if you already sent them a pending request
    const outgoingToThem = pendingOutgoingFriends.find(
      (r) => r.recipientFriendCode.toUpperCase() === normalized
    );
    if (outgoingToThem) {
      soundEngine.playMysticalClick("sparkle");
      setCodeFeedback({
        kind: "info",
        text: `Friend request already sent to ${outgoingToThem.recipientName}. Waiting for them to accept.`,
      });
      return;
    }

    setCodeSearching(true);
    try {
      const result = await lookupFriendByCode(normalized);
      if (!result) {
        setCodeFeedback({
          kind: "info",
          text: `No account found for "${normalized}". Double-check the code.`,
        });
        return;
      }

      // Double-check by UID after lookup — STILL never show an error if already friends!
      const matchedByUid = friends.find(
        (f) =>
          (f.friendUid && f.friendUid === result.ownerUid) ||
          f.friendCode.toUpperCase() === result.friendCode.toUpperCase()
      );
      if (matchedByUid) {
        soundEngine.playMysticalClick("sparkle");
        setCodeInput("");
        setCodeFeedback({
          kind: "info",
          text: `You're already friends with ${matchedByUid.name}.`,
          friendToOpen: matchedByUid,
        });
        return;
      }

      if (result.ownerUid === user.uid) {
        setCodeFeedback({
          kind: "info",
          text: "That's your own Cosmic Friend Code.",
        });
        return;
      }

      soundEngine.playStreakSparkle();
      setCodeFound(result);
    } catch {
      soundEngine.playBonk();
      setCodeFeedback({
        kind: "error",
        text: "Could not check that code right now. Please try again.",
      });
    } finally {
      setCodeSearching(false);
    }
  };

  const handleConfirmSendRequest = async () => {
    if (!codeFound) return;

    // Guard again cleanly with zero error if already added in the meantime
    const existingFriend = friends.find(
      (f) =>
        f.friendCode.toUpperCase() === codeFound.friendCode.toUpperCase() ||
        (f.friendUid && f.friendUid === codeFound.ownerUid)
    );
    if (existingFriend) {
      setCodeFound(null);
      setCodeInput("");
      setCodeFeedback({
        kind: "info",
        text: `You're already friends with ${existingFriend.name}.`,
        friendToOpen: existingFriend,
      });
      return;
    }

    setCodeSending(true);
    setCodeFeedback(null);
    try {
      await sendFriendCodeRequest({
        recipient: codeFound,
        relationshipTag: "Bestie",
      });
      soundEngine.playStreakSparkle();
      const targetName = codeFound.name;
      setCodeFound(null);
      setCodeInput("");
      setCodeFeedback({
        kind: "success",
        text: `Friend request sent to ${targetName}. Once they accept, you'll both see each other here.`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setCodeFeedback({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not send friend request right now.",
      });
    } finally {
      setCodeSending(false);
    }
  };

  // --- Friend Request Actions ---

  const handleApproveFriendRequest = async (req: FriendRequest) => {
    setNotice(null);
    setBusyId(req.id);
    try {
      await acceptFriendCodeRequest(req, "Bestie");
      soundEngine.playCupidReveal();
      setCodeFound(null);
      setCodeFeedback(null);
      setNotice({
        type: "success",
        text: `You and ${req.senderName} are now friends!`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not accept that friend request right now.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineFriendRequest = async (req: FriendRequest) => {
    setNotice(null);
    setBusyId(req.id);
    try {
      await declineFriendCodeRequest(req.id);
      soundEngine.playMysticalClick("bubble");
    } catch {
      soundEngine.playBonk();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelFriendRequest = async (reqId: string) => {
    setBusyId(reqId);
    try {
      await cancelFriendCodeRequest(reqId);
      soundEngine.playMysticalClick("bubble");
    } catch {
      soundEngine.playBonk();
    } finally {
      setBusyId(null);
    }
  };

  // --- Streak Rescue Actions ---

  const handleApproveRescue = async (req: StreakRescueRequest) => {
    setNotice(null);
    if (restoreQuota.remaining <= 0) {
      soundEngine.playBonk();
      setNotice({
        type: "info",
        text: `Weekly restore limit reached (2/2 used). ${getNextQuotaResetLabel()}.`,
      });
      return;
    }

    setBusyId(req.id);
    try {
      await approveFriendRescue(req);
      soundEngine.playObjectBuiltFanfare();
      setNotice({
        type: "success",
        text: `Restored ${req.requesterName}'s streak! (${Math.max(
          0,
          restoreQuota.remaining - 1
        )} of 2 weekly restores left.)`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not restore this streak right now.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineRescue = async (req: StreakRescueRequest) => {
    setBusyId(req.id);
    try {
      await declineFriendRescue(req.id);
      soundEngine.playMysticalClick("bubble");
    } catch {
      soundEngine.playBonk();
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimRescue = async (req: StreakRescueRequest) => {
    setBusyId(req.id);
    try {
      await claimApprovedRescue(req);
      soundEngine.playObjectBuiltFanfare();
      setNotice({
        type: "success",
        text: `${req.helperName} restored ${req.missedDates.length} missed day(s) for ${req.objectName}.`,
      });
    } catch {
      soundEngine.playBonk();
      setNotice({
        type: "error",
        text: "Could not claim that restored streak right now.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelRescue = async (reqId: string) => {
    setBusyId(reqId);
    try {
      await cancelMyRescueRequest(reqId);
      soundEngine.playMysticalClick("bubble");
    } catch {
      soundEngine.playBonk();
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickAskFriendRescue = async () => {
    if (!selectedFriend || !primaryLostStreak?.isLost) return;
    setNotice(null);
    setBusyId(`ask_${selectedFriend.id}`);
    try {
      await sendStreakRescueRequest({
        friend: selectedFriend,
        buildWeekLabel: primaryLostStreak.buildWeekLabel,
        objectName: primaryLostStreak.objectName,
        missedDates: primaryLostStreak.missedDates,
        note: `Please help save my ${primaryLostStreak.objectName} streak!`,
      });
      soundEngine.playStreakSparkle();
      setNotice({
        type: "success",
        text: `Streak rescue request sent to ${selectedFriend.name}.`,
      });
    } catch (err) {
      soundEngine.playBonk();
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not send streak rescue right now.",
      });
    } finally {
      setBusyId(null);
    }
  };

  // --- Optional Manual Chart Handler ---

  const handleManualAddSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setManualError(null);

    const trimmedName = manualName.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX);
    if (!trimmedName) {
      soundEngine.playBonk();
      setManualError("Enter your friend's name first.");
      return;
    }

    setSavingManual(true);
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
          setSavingManual(false);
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

      await addFriend({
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
      setManualName("");
      setManualBirthDate("");
      setManualBirthPlace("");
      setManualAvatarType("icon");
      setManualAvatarIconId(DEFAULT_GOOFY_AVATAR_ID);
      setManualAvatarDataUrl("");
      setShowManualForm(false);
      setNotice({
        type: "success",
        text: `Added ${trimmedName} to your Friends list.`,
      });
    } catch {
      soundEngine.playBonk();
      setManualError("Could not save this friend right now. Try again.");
    } finally {
      setSavingManual(false);
    }
  };

  // =========================================================================
  // VIEW B: CLICKED-ON FRIEND'S CRISP VIBE CHECK
  // =========================================================================
  if (selectedFriend && activeReading) {
    const alreadyAskedRescue =
      primaryLostStreak?.isLost &&
      outgoingRescueRequests.some(
        (r) =>
          r.status === "pending" &&
          r.helperFriendCode === selectedFriend.friendCode &&
          r.buildWeekLabel === primaryLostStreak.buildWeekLabel
      );

    return (
      <section aria-label="Friend Vibe Check" className="max-w-3xl mx-auto space-y-5 animate-pop-in">
        {/* Clean Back Bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedFriendId(null);
              setNotice(null);
            }}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-2xl glass-sub px-4 py-2 text-sm font-semibold text-ink-2 hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All Friends</span>
          </button>

          <div className="flex items-center gap-2">
            <select
              aria-label="Friend label"
              value={selectedFriend.relationshipTag}
              onChange={(e) => {
                soundEngine.playMysticalClick("bubble");
                void updateFriendTag(
                  selectedFriend.id,
                  e.target.value as RelationshipTag
                );
              }}
              className="pixel-input glass-select rounded-xl px-3 py-2 text-xs font-semibold text-ink min-h-[40px]"
            >
              {RELATIONSHIP_TAGS.map((tag) => (
                <option
                  key={tag}
                  value={tag}
                  className="bg-white text-[#171030] dark:bg-[#140c2e] dark:text-white"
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
              title="Refresh vibe"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl glass-sub px-3 py-2 text-xs font-semibold text-ink-2 hover:text-ink cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              aria-label={`Remove ${selectedFriend.name}`}
              title={`Remove ${selectedFriend.name}`}
              onClick={() => {
                void removeFriend(selectedFriend.id);
                setSelectedFriendId(null);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:text-accent-rose hover:bg-[#ff2a55]/15 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-medium ${
              notice.type === "success"
                ? "glass-tint-lime text-ink"
                : notice.type === "info"
                ? "glass-tint-cyan text-ink"
                : "glass-tint-red text-accent-rose"
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setNotice(null)}
              className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Crisp Vibe Check Card */}
        <article
          key={`${selectedFriend.id}-${rerollNonce}`}
          className="rounded-[28px] glass-card p-5 sm:p-7 space-y-6 animate-pop-in"
        >
          {/* Duo Identity */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center -space-x-2.5 shrink-0">
              <UserAvatar
                avatarType={profile.avatarType}
                avatarIconId={profile.avatarIconId}
                avatarDataUrl={profile.avatarDataUrl}
                alt={profile.name || "You"}
                size={52}
                className="ring-2 ring-[#a16207]/45 dark:ring-[#ffe45e]/60 z-10"
              />
              <UserAvatar
                avatarType={selectedFriend.avatarType}
                avatarIconId={selectedFriend.avatarIconId}
                avatarDataUrl={selectedFriend.avatarDataUrl}
                alt={selectedFriend.name}
                size={52}
                className="ring-2 ring-[#0369a1]/45 dark:ring-[#38f9ff]/60"
              />
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-ink truncate">
                {profile.name.trim() || profile.sunSign} × {selectedFriend.name}
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted truncate">
                {activeReading.duoArchetype} · {activeReading.elementCombo} ·{" "}
                {activeReading.aspectSummary}
              </p>
            </div>
          </div>

          {/* 3 Compact Meters */}
          <div className="grid grid-cols-3 gap-4 sm:gap-6">
            {[
              {
                label: "Vibe",
                value: activeReading.vibeScore,
                barClass: "bg-[#65a30d] dark:bg-[#c8ff2e]",
              },
              {
                label: "Chaos",
                value: activeReading.chaosScore,
                barClass: "bg-[#db2777] dark:bg-[#ff4fd8]",
              },
              {
                label: "Telepathy",
                value: activeReading.telepathyScore,
                barClass: "bg-[#0284c7] dark:bg-[#38f9ff]",
              },
            ].map((meter) => (
              <div key={meter.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-xs font-medium text-ink-muted">
                    {meter.label}
                  </span>
                  <span className="font-mono text-sm sm:text-base font-extrabold text-ink tabular-nums">
                    {meter.value}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-chip-hover overflow-hidden">
                  <div
                    className={`h-full rounded-full ${meter.barClass}`}
                    style={{ width: `${meter.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Crisp Headline + 2-Sentence Read */}
          <div className="pt-5 border-t border-edge space-y-2">
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-accent-yellow leading-snug">
              {activeReading.headline}
            </h3>
            <p className="text-[15px] sm:text-base text-ink-2 leading-relaxed">
              {activeReading.personalizedReading}
            </p>
          </div>

          {/* 4 Crisp One-Liners */}
          <div className="pt-5 border-t border-edge grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div className="space-y-0.5">
              <span className="block text-xs font-semibold text-accent-violet">
                Shared Delusion
              </span>
              <p className="text-sm text-ink">
                {activeReading.sharedDelusion}
              </p>
            </div>

            <div className="space-y-0.5">
              <span className="block text-xs font-semibold text-accent-cyan">
                Texts First
              </span>
              <p className="text-sm text-ink">
                {activeReading.whoTextsFirst}
              </p>
            </div>

            <div className="space-y-0.5">
              <span className="block text-xs font-semibold text-accent-lime">
                Hangout
              </span>
              <p className="text-sm text-ink">
                {activeReading.hangoutVerdict}
              </p>
            </div>

            <div className="space-y-0.5">
              <span className="block text-xs font-semibold text-accent-rose">
                Watchout
              </span>
              <p className="text-sm text-ink">{activeReading.watchout}</p>
            </div>
          </div>

          {/* Quiet Footer */}
          <div className="pt-4 border-t border-edge flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-ink-muted italic">
              Excuse: {activeReading.cosmicExcuse}
            </p>

            {user &&
              hasCloudProfile &&
              selectedFriend.source === "code" &&
              primaryLostStreak?.isLost && (
                <button
                  type="button"
                  data-sfx="custom"
                  disabled={
                    busyId === `ask_${selectedFriend.id}` || alreadyAskedRescue
                  }
                  onClick={() => void handleQuickAskFriendRescue()}
                  className="shrink-0 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#a16207]/12 dark:bg-[#ffe45e]/15 border border-[#a16207]/35 dark:border-[#ffe45e]/45 px-3.5 py-1.5 text-xs font-bold text-accent-yellow hover:bg-[#a16207]/20 dark:hover:bg-[#ffe45e]/25 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {busyId === `ask_${selectedFriend.id}` ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <HeartHandshake className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {alreadyAskedRescue
                      ? "Rescue Requested"
                      : "Ask to Restore Streak"}
                  </span>
                </button>
              )}
          </div>
        </article>
      </section>
    );
  }

  // =========================================================================
  // VIEW A: CLEAN DEFAULT FRIENDS SCREEN
  // 1. Your Friend Code + Simple Send Request Bar
  // 2. Pending Requests (only shown when present)
  // 3. Clean List of Added Friends (click a name to open Vibe Check)
  // =========================================================================
  return (
    <section aria-label="Friends" className="max-w-4xl mx-auto space-y-6">
      {/* Clean Page Title */}
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink leading-tight">
            Friends
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            Click any friend&apos;s name to open your daily vibe check.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowManualForm((v) => !v);
            setManualError(null);
          }}
          className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-xl glass-sub px-3.5 py-1.5 text-xs font-semibold text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap"
        >
          {showManualForm ? (
            <>
              <X className="h-3.5 w-3.5" />
              <span>Close Manual</span>
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5" />
              <span>Manual Chart</span>
            </>
          )}
        </button>
      </div>

      {/* Unified Top Card: Your Friend Code + Send Friend Request */}
      <div className="rounded-[28px] glass-card p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start">
          {/* Left: Your Friend Code */}
          <div className="md:col-span-5 space-y-1.5 md:pr-5 md:border-r md:border-edge">
            <span className="block text-xs font-semibold uppercase tracking-wider text-accent-cyan">
              Your Friend Code
            </span>
            {profile.friendCode ? (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="font-mono text-xl sm:text-2xl font-extrabold tracking-[0.14em] text-ink select-all">
                  {profile.friendCode}
                </span>
                <button
                  type="button"
                  data-sfx="custom"
                  onClick={() => void handleCopyMyCode()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl glass-sub px-3 py-1.5 text-xs font-bold text-accent-lime hover:bg-surface-chip-hover cursor-pointer shrink-0"
                >
                  {copiedMyCode ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-ink-muted pt-1">
                Sign in with Google on your Synced Chart to generate your code.
              </p>
            )}
          </div>

          {/* Right: Simple Add Friend Input */}
          <form
            onSubmit={handleFindByCode}
            className="md:col-span-7 space-y-1.5"
          >
            <label
              htmlFor="friend-code-quick-input"
              className="block text-xs font-semibold uppercase tracking-wider text-accent-lime"
            >
              Add a Friend
            </label>
            <div className="flex gap-2">
              <input
                id="friend-code-quick-input"
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(normalizeFriendCodeInput(e.target.value));
                  setCodeFeedback(null);
                  setCodeFound(null);
                }}
                placeholder="Enter friend code..."
                maxLength={16}
                className="pixel-input flex-1 min-w-0 min-h-[44px] rounded-xl px-3.5 py-2 font-mono text-sm font-bold uppercase tracking-widest text-ink placeholder:font-sans placeholder:tracking-normal placeholder:font-normal placeholder:text-ink-faint"
              />
              <button
                type="submit"
                disabled={codeSearching || !codeInput.trim()}
                className="pixel-btn-lime shrink-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {codeSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{codeSearching ? "Finding..." : "Find"}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Inline Found Friend Confirm Bar */}
        {codeFound && (
          <div className="pt-4 border-t border-edge flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pop-in">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar
                avatarType={codeFound.avatarType}
                avatarIconId={codeFound.avatarIconId}
                avatarDataUrl={codeFound.avatarDataUrl}
                alt={codeFound.name}
                size={44}
              />
              <div className="min-w-0">
                <div className="font-display text-base font-extrabold text-ink truncate">
                  {codeFound.name}
                </div>
                <div className="text-xs text-ink-muted truncate">
                  ☉{ZODIAC_SYMBOLS[codeFound.sunSign]} {codeFound.sunSign} · ☽
                  {ZODIAC_SYMBOLS[codeFound.moonSign]} {codeFound.moonSign} · ↑
                  {ZODIAC_SYMBOLS[codeFound.risingSign]} {codeFound.risingSign}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-sfx="custom"
                disabled={codeSending}
                onClick={() => void handleConfirmSendRequest()}
                className="min-h-[40px] flex-1 sm:flex-none rounded-xl pixel-btn-lime px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {codeSending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{codeSending ? "Sending..." : "Send Request"}</span>
              </button>
              <button
                type="button"
                aria-label="Cancel"
                onClick={() => setCodeFound(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl glass-sub text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Calm Feedback Row (Info / Success / Error) */}
        {codeFeedback && (
          <div
            role="status"
            className={`pt-3.5 border-t border-edge flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-medium animate-pop-in ${
              codeFeedback.kind === "success"
                ? "text-accent-lime"
                : codeFeedback.kind === "info"
                ? "text-accent-cyan"
                : "text-accent-rose"
            }`}
          >
            <span>{codeFeedback.text}</span>
            {codeFeedback.kind === "info" && codeFeedback.friendToOpen && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFriendId(codeFeedback.friendToOpen!.id);
                  setCodeFeedback(null);
                }}
                className="text-xs font-bold text-accent-lime hover:underline cursor-pointer whitespace-nowrap"
              >
                Open Vibe Check →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Optional Manual Friend Form (Only when toggled) */}
      {showManualForm && (
        <form
          onSubmit={handleManualAddSubmit}
          className="rounded-[28px] glass-card p-5 sm:p-6 space-y-4 animate-pop-in"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-extrabold text-ink">
              Add Friend Manually
            </h3>
            <div className="inline-flex items-center gap-1 rounded-xl glass-sub p-1">
              <button
                type="button"
                onClick={() => setManualChartMode("signs")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  manualChartMode === "signs"
                    ? "bg-surface-chip-hover text-ink"
                    : "text-ink-muted"
                }`}
              >
                Big Three
              </button>
              <button
                type="button"
                onClick={() => setManualChartMode("birth")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  manualChartMode === "birth"
                    ? "bg-surface-chip-hover text-ink"
                    : "text-ink-muted"
                }`}
              >
                Birth Details
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-ink-muted">Name</span>
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="e.g. Maya"
                maxLength={40}
                className="pixel-input w-full min-h-[44px] rounded-xl px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-ink-muted">
                Label
              </span>
              <select
                value={manualTag}
                onChange={(e) =>
                  setManualTag(e.target.value as RelationshipTag)
                }
                className="pixel-input glass-select w-full min-h-[44px] rounded-xl px-3.5 py-2 text-sm text-ink"
              >
                {RELATIONSHIP_TAGS.map((tag) => (
                  <option
                    key={tag}
                    value={tag}
                    className="bg-white text-[#171030] dark:bg-[#140c2e] dark:text-white"
                  >
                    {tag}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {manualChartMode === "signs" ? (
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: "Sun", value: manualSun, set: setManualSun },
                { label: "Moon", value: manualMoon, set: setManualMoon },
                { label: "Rising", value: manualRising, set: setManualRising },
              ].map((item) => (
                <label key={item.label} className="block space-y-1">
                  <span className="text-xs font-semibold text-ink-muted">
                    {item.label}
                  </span>
                  <select
                    value={item.value}
                    onChange={(e) => item.set(e.target.value as ZodiacSign)}
                    className="pixel-input glass-select w-full min-h-[42px] rounded-xl px-3 py-2 text-xs sm:text-sm text-ink"
                  >
                    {ZODIAC_ORDER.map((sign) => (
                      <option
                        key={sign}
                        value={sign}
                        className="bg-white text-[#171030] dark:bg-[#140c2e] dark:text-white"
                      >
                        {ZODIAC_SYMBOLS[sign]} {sign}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="flex items-center gap-1 text-xs font-semibold text-ink-muted">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  <span>Birth Date</span>
                </span>
                <input
                  type="date"
                  value={manualBirthDate}
                  onChange={(e) => setManualBirthDate(e.target.value)}
                  className="pixel-input w-full min-h-[44px] rounded-xl px-3 py-2 text-sm text-ink"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-ink-muted">
                  Birth Time
                </span>
                <input
                  type="time"
                  value={manualBirthTime}
                  onChange={(e) => setManualBirthTime(e.target.value)}
                  className="pixel-input w-full min-h-[44px] rounded-xl px-3 py-2 text-sm text-ink"
                />
              </label>
              <label className="block space-y-1">
                <span className="flex items-center gap-1 text-xs font-semibold text-ink-muted">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Birth City</span>
                </span>
                <input
                  type="text"
                  value={manualBirthPlace}
                  onChange={(e) => setManualBirthPlace(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="pixel-input w-full min-h-[44px] rounded-xl px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
                />
              </label>
            </div>
          )}

          <AvatarPicker
            compact
            avatarType={manualAvatarType}
            avatarIconId={manualAvatarIconId}
            avatarDataUrl={manualAvatarDataUrl}
            onChange={(next) => {
              setManualAvatarType(next.avatarType);
              setManualAvatarIconId(next.avatarIconId);
              setManualAvatarDataUrl(next.avatarDataUrl);
            }}
          />

          {manualError && (
            <p className="text-xs font-semibold text-accent-rose">{manualError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="min-h-[42px] rounded-xl glass-sub px-4 py-2 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingManual}
              className="pixel-btn-lime min-h-[42px] rounded-xl px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {savingManual ? "Saving..." : "Save Friend"}
            </button>
          </div>
        </form>
      )}

      {/* Action Status Notice */}
      {notice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            notice.type === "success"
              ? "glass-tint-lime text-ink"
              : notice.type === "info"
              ? "glass-tint-cyan text-ink"
              : "glass-tint-red text-accent-rose"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setNotice(null)}
            className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pending Requests & Rescues (ONLY visible when there is actual activity) */}
      {user && hasCloudProfile && hasAnyPendingActivity && (
        <div className="rounded-[28px] glass-card border-[#be185d]/25 dark:border-[#ff4fd8]/30 p-5 sm:p-6 space-y-5">
          {/* Incoming Friend Requests */}
          {pendingIncomingFriends.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-accent-pink">
                Friend Requests ({pendingIncomingFriends.length})
              </span>
              <div className="divide-y divide-[var(--tsuki-border)]">
                {pendingIncomingFriends.map((req) => {
                  const isBusy = busyId === req.id;
                  return (
                    <div
                      key={req.id}
                      className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar
                          avatarType={req.senderAvatarType}
                          avatarIconId={req.senderAvatarIconId}
                          avatarDataUrl={req.senderAvatarDataUrl}
                          alt={req.senderName}
                          size={42}
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm sm:text-base font-bold text-ink truncate">
                            {req.senderName}
                          </div>
                          <div className="text-xs text-ink-muted truncate">
                            ☉{ZODIAC_SYMBOLS[req.senderSunSign]}{" "}
                            {req.senderSunSign} · ☽
                            {ZODIAC_SYMBOLS[req.senderMoonSign]}{" "}
                            {req.senderMoonSign}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          data-sfx="custom"
                          disabled={isBusy}
                          onClick={() => void handleApproveFriendRequest(req)}
                          className="min-h-[38px] flex-1 sm:flex-none rounded-xl pixel-btn-lime px-4 py-1.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeclineFriendRequest(req)}
                          className="min-h-[38px] rounded-xl glass-sub px-3.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer disabled:opacity-50"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Incoming Streak Rescues */}
          {pendingIncomingRescues.length > 0 && (
            <div
              className={`space-y-2 ${
                pendingIncomingFriends.length > 0
                  ? "pt-4 border-t border-edge"
                  : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-accent-yellow">
                  Streak Rescue Requests ({pendingIncomingRescues.length})
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-ink-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-accent-lime" />
                  <span>{restoreQuota.remaining}/2 weekly restores left</span>
                </span>
              </div>
              <div className="divide-y divide-[var(--tsuki-border)]">
                {pendingIncomingRescues.map((req) => {
                  const isBusy = busyId === req.id;
                  return (
                    <div
                      key={req.id}
                      className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar
                          avatarType={req.requesterAvatarType}
                          avatarIconId={req.requesterAvatarIconId}
                          avatarDataUrl={req.requesterAvatarDataUrl}
                          alt={req.requesterName}
                          size={42}
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm sm:text-base font-bold text-ink truncate">
                            {req.requesterName}
                          </div>
                          <div className="text-xs text-ink-muted truncate">
                            Needs {req.missedDates.length} missed day(s) for{" "}
                            {req.objectName}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          data-sfx="custom"
                          disabled={isBusy || restoreQuota.remaining <= 0}
                          onClick={() => void handleApproveRescue(req)}
                          className="min-h-[38px] flex-1 sm:flex-none rounded-xl pixel-btn-lime px-4 py-1.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <HeartHandshake className="h-3.5 w-3.5" />
                          )}
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeclineRescue(req)}
                          className="min-h-[38px] rounded-xl glass-sub px-3.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Outgoing Approved Streak Rescues ready to claim */}
          {activeOutgoingRescues.length > 0 && (
            <div
              className={`space-y-2 ${
                pendingIncomingFriends.length > 0 ||
                pendingIncomingRescues.length > 0
                  ? "pt-4 border-t border-edge"
                  : ""
              }`}
            >
              <span className="block text-xs font-semibold uppercase tracking-wider text-accent-lime">
                Your Streak Rescues
              </span>
              <div className="space-y-2">
                {activeOutgoingRescues.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <span className="text-ink-2">
                      {req.status === "approved"
                        ? `${req.helperName} restored your ${req.objectName} streak!`
                        : `Waiting on ${req.helperName} to restore ${req.objectName}`}
                    </span>
                    {req.status === "approved" ? (
                      <button
                        type="button"
                        data-sfx="custom"
                        disabled={busyId === req.id}
                        onClick={() => {
                          void handleClaimRescue(req);
                          onOpenStreaksTab?.();
                        }}
                        className="rounded-xl pixel-btn-lime px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        Claim
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleCancelRescue(req.id)}
                        className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Outgoing Pending Friend Requests */}
          {pendingOutgoingFriends.length > 0 && (
            <div
              className={`space-y-2 ${
                pendingIncomingFriends.length > 0 ||
                pendingIncomingRescues.length > 0 ||
                activeOutgoingRescues.length > 0
                  ? "pt-4 border-t border-edge"
                  : ""
              }`}
            >
              <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Sent Requests ({pendingOutgoingFriends.length})
              </span>
              <div className="space-y-2">
                {pendingOutgoingFriends.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        avatarType={req.recipientAvatarType}
                        avatarIconId={req.recipientAvatarIconId}
                        avatarDataUrl={req.recipientAvatarDataUrl}
                        alt={req.recipientName}
                        size={30}
                      />
                      <span className="font-semibold text-ink truncate">
                        {req.recipientName}
                      </span>
                      <span className="text-ink-faint text-xs shrink-0">
                        Pending
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleCancelFriendRequest(req.id)}
                      className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clean Added Friends List (Click any name to open Vibe Check) */}
      <div className="rounded-[28px] glass-card overflow-hidden">
        <div className="px-5 py-4 border-b border-edge flex items-center justify-between">
          <span className="font-display text-base font-bold text-ink">
            Added Friends ({friends.length})
          </span>
          {friends.length > 0 && (
            <span className="text-xs text-ink-muted">
              Tap a name for vibe check
            </span>
          )}
        </div>

        {friendsLoading ? (
          <div className="p-10 text-center space-y-2.5">
            <Loader2 className="h-5 w-5 animate-spin text-accent-cyan mx-auto" />
            <p className="text-xs sm:text-sm text-ink-muted">
              Loading friends...
            </p>
          </div>
        ) : friends.length === 0 ? (
          <div className="p-10 text-center space-y-2.5">
            <Users className="h-8 w-8 text-accent-cyan opacity-80 mx-auto" />
            <p className="font-display text-lg font-bold text-ink">
              No friends added yet
            </p>
            <p className="text-xs sm:text-sm text-ink-muted max-w-sm mx-auto">
              Enter a friend&apos;s code above to send a request. Once accepted,
              you&apos;ll both appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--tsuki-border)]">
            {friends.map((friend) => (
              <button
                key={friend.id}
                type="button"
                data-sfx="custom"
                onClick={() => {
                  soundEngine.playMysticalClick("sparkle");
                  setSelectedFriendId(friend.id);
                  setRerollNonce(0);
                  setNotice(null);
                }}
                className="group w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-surface-chip-hover transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <UserAvatar
                    avatarType={friend.avatarType}
                    avatarIconId={friend.avatarIconId}
                    avatarDataUrl={friend.avatarDataUrl}
                    alt={friend.name}
                    size={46}
                    className="transition-transform duration-150 group-hover:scale-105"
                  />
                  <div className="min-w-0">
                    <div className="font-display text-base sm:text-[17px] font-bold text-ink group-hover:text-accent-cyan transition-colors truncate">
                      {friend.name}
                    </div>
                    <div className="text-xs text-ink-muted truncate">
                      {friend.relationshipTag} · ☉{ZODIAC_SYMBOLS[friend.sunSign]}{" "}
                      {friend.sunSign} · ☽{ZODIAC_SYMBOLS[friend.moonSign]}{" "}
                      {friend.moonSign} · ↑{ZODIAC_SYMBOLS[friend.risingSign]}{" "}
                      {friend.risingSign}
                    </div>
                  </div>
                </div>

                <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-ink-muted group-hover:text-accent-lime transition-colors">
                  <span className="hidden sm:inline">Vibe Check</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
