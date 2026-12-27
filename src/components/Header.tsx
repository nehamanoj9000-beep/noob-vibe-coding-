import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Check,
  ChevronRight,
  Flame,
  LayoutGrid,
  Loader2,
  Moon,
  Sun,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { TAGLINES, ZODIAC_SYMBOLS } from "../data/constants";
import { soundEngine } from "../lib/sound";
import {
  loadDismissedNotificationIds,
  saveDismissedNotificationIds,
} from "../lib/storage";
import type { ThemeMode } from "../lib/theme";
import type { ActiveTab, FriendRequest, UserProfile } from "../types";
import { UserAvatar } from "./GoofyAvatars";
import {
  CrownPixelIcon,
  EightBallMiniIcon,
  FlamePixelIcon,
  FriendsPixelIcon,
  HeartPixelIcon,
  SparklePixelIcon,
  StreakCalPixelIcon,
  TarotCardPixelIcon,
  TsukiMoonIcon,
} from "./PixelArt";

export type PrimaryNavTab = Exclude<ActiveTab, "chart">;

export function ThemeToggleSwitch({
  theme,
  onToggle,
  compact = false,
}: {
  theme: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
}) {
  const isDark = theme === "dark";
  return (
    <button
      id={compact ? "intro-theme-toggle-btn" : "header-theme-toggle-btn"}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Dark mode on — switch to light mode" : "Light mode on — switch to dark mode"}
      data-sfx="custom"
      onClick={() => {
        soundEngine.playMysticalClick("bubble");
        onToggle();
      }}
      className={`group relative inline-flex shrink-0 items-center rounded-full glass-sub p-1 transition-all duration-200 cursor-pointer ${
        compact
          ? "h-[40px] w-[66px]"
          : "h-[36px] w-[56px] sm:h-[40px] sm:w-[66px]"
      } ${
        isDark
          ? "border-[#c084fc]/55 bg-[#1b1240]/75 hover:border-[#ffe45e]/60"
          : "border-[#f59e0b]/55 bg-white/85 hover:border-[#6d28d9]/50"
      }`}
    >
      <span className="pointer-events-none flex w-full items-center justify-between px-1.5">
        <Sun
          className={`h-3.5 w-3.5 transition-colors duration-200 ${
            isDark ? "text-[#9c8ec8]/70" : "text-[#d97706]"
          }`}
        />
        <Moon
          className={`h-3.5 w-3.5 transition-colors duration-200 ${
            isDark ? "text-[#ffe45e]" : "text-[#8477ab]/75"
          }`}
        />
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 left-1 flex items-center justify-center rounded-full shadow-sm transition-transform duration-200 ease-out ${
          compact
            ? "h-[30px] w-[30px]"
            : "h-[26px] w-[26px] sm:h-[30px] sm:w-[30px]"
        } ${
          isDark
            ? compact
              ? "translate-x-[26px] bg-gradient-to-br from-[#c084fc] to-[#6d28d9] text-white shadow-[0_0_12px_rgba(192,132,252,0.55)]"
              : "translate-x-[20px] sm:translate-x-[26px] bg-gradient-to-br from-[#c084fc] to-[#6d28d9] text-white shadow-[0_0_12px_rgba(192,132,252,0.55)]"
            : "translate-x-0 bg-gradient-to-br from-[#fde047] to-[#f59e0b] text-[#171030] shadow-[0_2px_8px_rgba(217,119,6,0.38)]"
        }`}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5" />
        ) : (
          <Sun className="h-3.5 w-3.5" />
        )}
      </span>
    </button>
  );
}

export const DESKTOP_NAV_ITEMS: Array<{
  id: PrimaryNavTab;
  label: string;
  mobileLabel: string;
  subtitle: string;
  activeClass: string;
  hoverClass: string;
}> = [
  {
    id: "daily-roast",
    label: "Daily Roast",
    mobileLabel: "Roast",
    subtitle: "Full roast + GIF",
    activeClass:
      "bg-gradient-to-r from-[#84cc16]/22 to-[#c8ff2e]/14 dark:from-[#c8ff2e]/26 dark:to-[#c8ff2e]/12 text-ink border-[#4d7c0f]/55 dark:border-[#c8ff2e]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_rgba(77,124,15,0.14)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(200,255,46,0.18)]",
    hoverClass:
      "hover:border-[#4d7c0f]/45 dark:hover:border-[#c8ff2e]/45 hover:bg-surface-chip-hover hover:text-ink",
  },
  {
    id: "daily-vibe",
    label: "Day Card",
    mobileLabel: "Vibe",
    subtitle: "Quote + daily art",
    activeClass:
      "bg-gradient-to-r from-[#eab308]/24 to-[#fde047]/14 dark:from-[#ffe45e]/26 dark:to-[#ffe45e]/12 text-ink border-[#ca8a04]/55 dark:border-[#ffe45e]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_rgba(202,138,4,0.14)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(255,228,94,0.18)]",
    hoverClass:
      "hover:border-[#ca8a04]/45 dark:hover:border-[#ffe45e]/45 hover:bg-surface-chip-hover hover:text-ink",
  },
  {
    id: "celebrity",
    label: "Celeb Twin",
    mobileLabel: "Celeb",
    subtitle: "Unhinged daily icon",
    activeClass:
      "bg-gradient-to-r from-[#f97316]/22 to-[#fb923c]/12 dark:from-[#ff9f1c]/28 dark:to-[#ff9f1c]/12 text-ink border-[#c2410c]/50 dark:border-[#ff9f1c]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_rgba(194,65,12,0.14)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(255,159,28,0.18)]",
    hoverClass:
      "hover:border-[#c2410c]/45 dark:hover:border-[#ff9f1c]/45 hover:bg-surface-chip-hover hover:text-ink",
  },
  {
    id: "love-life",
    label: "Love Life",
    mobileLabel: "Love",
    subtitle: "Daily romance read",
    activeClass:
      "bg-gradient-to-r from-[#ec4899]/22 to-[#f472b6]/12 dark:from-[#ff4fd8]/28 dark:to-[#ff4fd8]/12 text-ink border-[#be185d]/50 dark:border-[#ff4fd8]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_rgba(190,24,93,0.14)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(255,79,216,0.2)]",
    hoverClass:
      "hover:border-[#be185d]/45 dark:hover:border-[#ff4fd8]/45 hover:bg-surface-chip-hover hover:text-ink",
  },
  {
    id: "cosmic-8ball",
    label: "Cosmic 8-Ball",
    mobileLabel: "8-Ball",
    subtitle: "Instant void verdict",
    activeClass:
      "bg-gradient-to-r from-[#0ea5e9]/22 to-[#38bdf8]/12 dark:from-[#38f9ff]/26 dark:to-[#38f9ff]/12 text-ink border-[#0284c7]/55 dark:border-[#38f9ff]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_rgba(2,132,199,0.14)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(56,249,255,0.2)]",
    hoverClass:
      "hover:border-[#0284c7]/45 dark:hover:border-[#38f9ff]/45 hover:bg-surface-chip-hover hover:text-ink",
  },
  {
    id: "friends",
    label: "Friends",
    mobileLabel: "Friends",
    subtitle: "Add & duo vibe check",
    activeClass:
      "bg-gradient-to-r from-[#0ea5e9]/20 to-[#ec4899]/16 dark:from-[#38f9ff]/26 dark:to-[#ff4fd8]/16 text-ink border-[#0284c7]/55 dark:border-[#38f9ff]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_rgba(2,132,199,0.14)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(56,249,255,0.2)]",
    hoverClass:
      "hover:border-[#0284c7]/45 dark:hover:border-[#38f9ff]/45 hover:bg-surface-chip-hover hover:text-ink",
  },
  {
    id: "streaks",
    label: "Streaks",
    mobileLabel: "Streaks",
    subtitle: "Calendar & build sets",
    activeClass:
      "bg-gradient-to-r from-[#f97316]/22 to-[#eab308]/14 dark:from-[#ff9f1c]/28 dark:to-[#ffe45e]/14 text-ink border-[#c2410c]/55 dark:border-[#ff9f1c]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_rgba(194,65,12,0.14)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(255,159,28,0.2)]",
    hoverClass:
      "hover:border-[#c2410c]/45 dark:hover:border-[#ff9f1c]/45 hover:bg-surface-chip-hover hover:text-ink",
  },
];

const MOBILE_PRIMARY_IDS: PrimaryNavTab[] = [
  "daily-roast",
  "daily-vibe",
  "celebrity",
  "love-life",
];

const MOBILE_MORE_IDS: PrimaryNavTab[] = [
  "cosmic-8ball",
  "friends",
  "streaks",
];

export function NavIcon({
  tab,
  size = 18,
}: {
  tab: PrimaryNavTab;
  size?: number;
}) {
  switch (tab) {
    case "daily-roast":
      return <FlamePixelIcon size={size} />;
    case "daily-vibe":
      return <TarotCardPixelIcon size={size} />;
    case "friends":
      return <FriendsPixelIcon size={size} />;
    case "streaks":
      return <StreakCalPixelIcon size={size} />;
    case "celebrity":
      return <CrownPixelIcon size={size} />;
    case "love-life":
      return <HeartPixelIcon size={size} />;
    case "cosmic-8ball":
      return <EightBallMiniIcon size={size} />;
  }
}

interface NotificationBellProps {
  onOpenFriendVibe?: (friendId: string) => void;
  onOpenFriendsRequests?: () => void;
  onOpenStreaks?: () => void;
}

function NotificationBell({
  onOpenFriendVibe,
  onOpenFriendsRequests,
  onOpenStreaks,
}: NotificationBellProps) {
  const {
    friends,
    incomingFriendRequests,
    outgoingFriendRequests,
    incomingRescueRequests,
    outgoingRescueRequests,
    acceptFriendCodeRequest,
    declineFriendCodeRequest,
  } = useAuth();

  const [open, setOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() =>
    loadDismissedNotificationIds()
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const dismissNotification = (id: string) => {
    setDismissedIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveDismissedNotificationIds(next);
      return next;
    });
  };

  // Only show actionable / meaningful notifications — zero filler
  const pendingIncomingFriends = useMemo(() => {
    return incomingFriendRequests.filter((req) => {
      if (req.status !== "pending") return false;
      const alreadyAdded = friends.some(
        (f) =>
          (req.senderUid && f.friendUid === req.senderUid) ||
          (req.senderFriendCode && f.friendCode === req.senderFriendCode)
      );
      return !alreadyAdded;
    });
  }, [incomingFriendRequests, friends]);

  const acceptedOutgoingFriends = useMemo(() => {
    return outgoingFriendRequests.filter(
      (req) =>
        req.status === "accepted" &&
        !dismissedIds.includes(`accepted_${req.id}`)
    );
  }, [outgoingFriendRequests, dismissedIds]);

  const pendingIncomingRescues = useMemo(
    () => incomingRescueRequests.filter((req) => req.status === "pending"),
    [incomingRescueRequests]
  );

  const approvedOutgoingRescues = useMemo(
    () => outgoingRescueRequests.filter((req) => req.status === "approved"),
    [outgoingRescueRequests]
  );

  const totalCount =
    pendingIncomingFriends.length +
    acceptedOutgoingFriends.length +
    pendingIncomingRescues.length +
    approvedOutgoingRescues.length;

  const handleAcceptRequest = async (req: FriendRequest) => {
    setBusyId(req.id);
    setActionError(null);
    try {
      await acceptFriendCodeRequest(req);
      soundEngine.playMysticalClick("sparkle");
    } catch (err) {
      soundEngine.playBonk();
      setActionError(
        err instanceof Error ? err.message : "Could not accept right now."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineRequest = async (reqId: string) => {
    setBusyId(reqId);
    setActionError(null);
    try {
      await declineFriendCodeRequest(reqId);
      soundEngine.playMysticalClick("default");
    } catch (err) {
      soundEngine.playBonk();
      setActionError(
        err instanceof Error ? err.message : "Could not decline right now."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenAcceptedFriend = (req: FriendRequest) => {
    dismissNotification(`accepted_${req.id}`);
    setOpen(false);
    const matched = friends.find(
      (f) =>
        (req.recipientUid && f.friendUid === req.recipientUid) ||
        (req.recipientFriendCode && f.friendCode === req.recipientFriendCode)
    );
    const targetId = matched?.id ?? `code_${req.recipientFriendCode}`;
    onOpenFriendVibe?.(targetId);
  };

  const handleClearAccepted = () => {
    const idsToDismiss = acceptedOutgoingFriends.map((r) => `accepted_${r.id}`);
    setDismissedIds((prev) => {
      const next = [...new Set([...prev, ...idsToDismiss])];
      saveDismissedNotificationIds(next);
      return next;
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id="header-notifications-btn"
        type="button"
        data-sfx="custom"
        aria-label={
          totalCount > 0
            ? `Notifications (${totalCount} new)`
            : "Notifications"
        }
        aria-expanded={open}
        onClick={() => {
          soundEngine.playMysticalClick("bubble");
          setActionError(null);
          setOpen((prev) => !prev);
        }}
        className={`relative flex h-[36px] w-[36px] sm:h-[40px] sm:w-[40px] shrink-0 items-center justify-center rounded-xl sm:rounded-2xl glass-sub transition-all cursor-pointer ${
          open || totalCount > 0
            ? "border-[#be185d]/50 dark:border-[#ff4fd8]/60 text-ink bg-[#ec4899]/12 dark:bg-[#ff4fd8]/12 hover:bg-[#ec4899]/20 dark:hover:bg-[#ff4fd8]/20"
            : "text-ink-muted hover:border-edge-strong hover:text-ink"
        }`}
      >
        <Bell className="h-4 w-4" />
        {totalCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#db2777] dark:bg-[#ff4fd8] px-1 font-mono text-[10px] font-extrabold text-white shadow-[0_0_12px_rgba(255,79,216,0.75)]">
            {totalCount > 9 ? "9+" : totalCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed right-3 top-[66px] sm:absolute sm:right-0 sm:top-[calc(100%+10px)] z-50 w-[min(360px,calc(100vw-24px))] max-h-[min(480px,calc(100dvh-96px))] overflow-y-auto rounded-3xl glass-card-strong border border-edge-strong p-4 shadow-[0_24px_60px_rgba(4,2,14,0.28)] dark:shadow-[0_24px_60px_rgba(4,2,14,0.85)] animate-pop-in space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-edge">
            <div className="flex items-center gap-2">
              <Bell className="h-3.5 w-3.5 text-accent-pink" />
              <span className="font-arcade text-xs font-bold uppercase tracking-wider text-ink">
                Notifications
              </span>
            </div>
            <div className="flex items-center gap-2">
              {acceptedOutgoingFriends.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAccepted}
                  className="font-arcade text-[10px] font-bold uppercase tracking-wider text-ink-muted hover:text-ink cursor-pointer"
                >
                  Clear read
                </button>
              )}
              <button
                type="button"
                aria-label="Close notifications"
                onClick={() => setOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-chip-hover hover:text-ink cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {actionError && (
            <p className="rounded-xl bg-[#ec4899]/12 dark:bg-[#ff4fd8]/15 border border-[#be185d]/35 dark:border-[#ff4fd8]/40 px-3 py-2 text-xs font-semibold text-accent-pink">
              {actionError}
            </p>
          )}

          {totalCount === 0 ? (
            <div className="py-7 text-center space-y-1">
              <p className="font-arcade text-xs font-bold uppercase tracking-wider text-ink-2">
                All caught up
              </p>
              <p className="text-xs text-ink-faint">
                Friend requests and streak rescues will show up here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Incoming Friend Requests */}
              {pendingIncomingFriends.map((req) => {
                const isBusy = busyId === req.id;
                return (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-surface-chip border border-[#0284c7]/30 dark:border-[#38f9ff]/35 p-3 space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        avatarType={req.senderAvatarType}
                        avatarIconId={req.senderAvatarIconId}
                        avatarDataUrl={req.senderAvatarDataUrl}
                        alt={req.senderName}
                        size={36}
                        className="shrink-0 border-[#0284c7]/40 dark:border-[#38f9ff]/45"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-ink leading-snug">
                          <span className="text-accent-cyan">
                            {req.senderName}
                          </span>{" "}
                          sent you a friend request
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink-muted truncate">
                          {ZODIAC_SYMBOLS[req.senderSunSign]} {req.senderSunSign}{" "}
                          · {ZODIAC_SYMBOLS[req.senderMoonSign]}{" "}
                          {req.senderMoonSign}
                        </p>
                      </div>
                      <UserPlus className="h-4 w-4 shrink-0 text-accent-cyan" />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-sfx="custom"
                        disabled={isBusy}
                        onClick={() => void handleAcceptRequest(req)}
                        className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl pixel-btn-lime px-3 py-1.5 font-arcade text-[10.5px] font-bold uppercase cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeclineRequest(req.id)}
                        className="min-h-[36px] inline-flex items-center justify-center rounded-xl glass-sub px-3 py-1.5 font-arcade text-[10.5px] font-bold uppercase text-ink-2 hover:text-ink cursor-pointer disabled:opacity-60"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Accepted Outgoing Friend Requests */}
              {acceptedOutgoingFriends.map((req) => (
                <div
                  key={`accepted_${req.id}`}
                  className="flex items-center gap-2 rounded-2xl bg-surface-chip border border-[#4d7c0f]/30 dark:border-[#c8ff2e]/35 p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenAcceptedFriend(req)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                  >
                    <UserAvatar
                      avatarType={req.recipientAvatarType}
                      avatarIconId={req.recipientAvatarIconId}
                      avatarDataUrl={req.recipientAvatarDataUrl}
                      alt={req.recipientName}
                      size={36}
                      className="shrink-0 border-[#4d7c0f]/40 dark:border-[#c8ff2e]/45"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-ink leading-snug group-hover:text-accent-lime transition-colors">
                        {req.recipientName} accepted your friend request
                      </p>
                      <p className="mt-0.5 font-arcade text-[10px] font-bold uppercase tracking-wider text-accent-lime">
                        Open Vibe Check →
                      </p>
                    </div>
                    <UserCheck className="h-4 w-4 shrink-0 text-accent-lime" />
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss notification"
                    onClick={() => dismissNotification(`accepted_${req.id}`)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-faint hover:bg-surface-chip-hover hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {/* Incoming Streak Rescue Requests */}
              {pendingIncomingRescues.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenFriendsRequests?.();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-2xl bg-surface-chip border border-[#c2410c]/30 dark:border-[#ff9f1c]/40 p-3 text-left hover:bg-surface-chip-hover transition-colors cursor-pointer"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f97316]/15 dark:bg-[#ff9f1c]/18 border border-[#c2410c]/35 dark:border-[#ff9f1c]/45 text-accent-amber">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-ink leading-snug">
                      {req.requesterName} asked you to restore their streak
                    </p>
                    <p className="mt-0.5 font-arcade text-[10px] font-bold uppercase tracking-wider text-accent-amber">
                      Review in Friends →
                    </p>
                  </div>
                </button>
              ))}

              {/* Approved Outgoing Streak Rescues */}
              {approvedOutgoingRescues.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenStreaks?.();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-2xl bg-surface-chip border border-[#4d7c0f]/35 dark:border-[#c8ff2e]/45 p-3 text-left hover:bg-surface-chip-hover transition-colors cursor-pointer"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#84cc16]/18 dark:bg-[#c8ff2e]/18 border border-[#4d7c0f]/35 dark:border-[#c8ff2e]/45 text-accent-lime">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-ink leading-snug">
                      {req.helperName} restored your {req.buildWeekLabel} streak
                    </p>
                    <p className="mt-0.5 font-arcade text-[10px] font-bold uppercase tracking-wider text-accent-lime">
                      Tap to claim in Streaks →
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface HeaderProps {
  profile: UserProfile | null;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  sfxMuted?: boolean;
  onToggleSfx?: () => void;
  currentStreak?: number;
  onOpenFriendVibe?: (friendId: string) => void;
  onOpenFriendsRequests?: () => void;
  onOpenStreaks?: () => void;
}

export function Header({
  profile,
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  sfxMuted = false,
  onToggleSfx,
  currentStreak = 0,
  onOpenFriendVibe,
  onOpenFriendsRequests,
  onOpenStreaks,
}: HeaderProps) {
  const [taglineIndex, setTaglineIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTaglineIndex((prev) => (prev + 1) % TAGLINES.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  const isWorkspace = Boolean(profile);

  return (
    <header
      className={
        isWorkspace
          ? "sticky top-0 z-30 w-full safe-top-bar glass-bar"
          : "px-4 sm:px-6 py-4 border-b border-edge bg-surface-chip"
      }
    >
      <div className="flex items-center justify-between gap-1.5 sm:gap-4">
        <button
          type="button"
          onClick={() => profile && onSelectTab("daily-roast")}
          className={`flex items-center gap-2 sm:gap-3 min-w-0 text-left ${
            profile ? "cursor-pointer group" : "cursor-default"
          }`}
        >
          <div className="shrink-0 h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl glass-sub border-[#ca8a04]/45 dark:border-[#ffe45e]/55 shadow-[0_0_20px_rgba(255,228,94,0.18),inset_0_1px_0_rgba(255,255,255,0.4)] flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:rotate-[-4deg]">
            <TsukiMoonIcon size={24} className="sm:scale-110" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 sm:gap-2">
              <h1 className="font-arcade text-[13px] min-[390px]:text-[15.5px] sm:text-[21px] font-bold tracking-wide sm:tracking-wider text-ink uppercase leading-none whitespace-nowrap">
                BLAME TSUKI
              </h1>
              <SparklePixelIcon
                size={11}
                color={theme === "dark" ? "#c8ff2e" : "#6d28d9"}
                className="hidden min-[380px]:block shrink-0 animate-pixel-twinkle"
              />
            </div>
            <p
              key={taglineIndex}
              className="hidden sm:block mt-1 text-[13px] font-medium text-ink-muted leading-tight truncate animate-pop-in"
            >
              {TAGLINES[taglineIndex]}
            </p>
          </div>
        </button>

        {profile && (
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Compact Streak Counter Button */}
            {currentStreak > 0 && (
              <button
                type="button"
                onClick={() => onSelectTab("streaks")}
                title={`${currentStreak} day streak — open Streak Calendar`}
                className={`hidden min-[520px]:flex min-h-[38px] sm:min-h-[40px] items-center gap-1 rounded-xl sm:rounded-2xl glass-sub px-2 sm:px-3 py-1.5 font-mono text-xs font-extrabold tabular-nums transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === "streaks"
                    ? "border-[#c2410c]/60 dark:border-[#ff9f1c]/80 bg-[#f97316]/15 dark:bg-[#ff9f1c]/18 text-accent-amber dark:text-[#ffe45e]"
                    : "border-[#c2410c]/35 dark:border-[#ff9f1c]/45 text-accent-amber dark:text-[#ffe45e] hover:bg-[#f97316]/12"
                }`}
              >
                <span aria-hidden="true">🔥</span>
                <span>{currentStreak}</span>
              </button>
            )}

            {/* Light / Dark Mode Toggle Switch */}
            <ThemeToggleSwitch theme={theme} onToggle={onToggleTheme} />

            {/* Top Notification Bell */}
            <NotificationBell
              onOpenFriendVibe={onOpenFriendVibe}
              onOpenFriendsRequests={onOpenFriendsRequests}
              onOpenStreaks={onOpenStreaks}
            />

            <button
              type="button"
              onClick={() => onSelectTab("chart")}
              title="View or edit your Big Three chart and avatar"
              className={`min-h-[36px] sm:min-h-[40px] rounded-xl sm:rounded-2xl glass-sub px-1.5 min-[390px]:px-2.5 sm:px-3.5 py-1 sm:py-1.5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "chart"
                  ? "border-[#6d28d9]/60 dark:border-[#c084fc]/70 bg-[#8b5cf6]/14 dark:bg-[#c084fc]/15 shadow-[0_0_18px_rgba(192,132,252,0.22)]"
                  : "hover:border-edge-strong hover:bg-surface-chip-hover"
              }`}
            >
              <div className="flex items-center gap-1 min-[390px]:gap-1.5 sm:gap-2 text-[11px] min-[390px]:text-[12px] sm:text-[13px] font-mono font-bold">
                <UserAvatar
                  avatarType={profile.avatarType}
                  avatarIconId={profile.avatarIconId}
                  avatarDataUrl={profile.avatarDataUrl}
                  alt={profile.name || "Your avatar"}
                  size={22}
                  className="rounded-lg border-edge-strong sm:scale-105"
                />
                {profile.name.trim() && (
                  <span className="hidden lg:inline font-arcade text-xs text-accent-pink uppercase max-w-[110px] truncate">
                    {profile.name.trim()}
                  </span>
                )}
                <span className="text-accent-yellow" title={`Sun: ${profile.sunSign}`}>
                  ☉{ZODIAC_SYMBOLS[profile.sunSign]}
                  <span className="hidden xl:inline"> {profile.sunSign}</span>
                </span>
                <span className="hidden min-[390px]:inline text-ink-faint/50">·</span>
                <span className="text-accent-cyan" title={`Moon: ${profile.moonSign}`}>
                  ☽{ZODIAC_SYMBOLS[profile.moonSign]}
                  <span className="hidden xl:inline"> {profile.moonSign}</span>
                </span>
                <span className="hidden min-[390px]:inline text-ink-faint/50">·</span>
                <span
                  className="text-accent-lime"
                  title={`Rising: ${profile.risingSign}`}
                >
                  ↑{ZODIAC_SYMBOLS[profile.risingSign]}
                  <span className="hidden xl:inline"> {profile.risingSign}</span>
                </span>
              </div>
            </button>

            {onToggleSfx && (
              <button
                id="header-sfx-toggle-btn"
                type="button"
                data-sfx="silent"
                onClick={onToggleSfx}
                title={
                  sfxMuted ? "Turn sound effects on" : "Turn sound effects off"
                }
                aria-label={
                  sfxMuted ? "Turn sound effects on" : "Turn sound effects off"
                }
                className={`flex h-[36px] min-w-[36px] sm:h-[40px] shrink-0 items-center justify-center gap-1 sm:gap-1.5 rounded-xl sm:rounded-2xl glass-sub px-2 sm:px-3.5 py-1.5 sm:py-2 font-arcade text-[10px] min-[390px]:text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                  sfxMuted
                    ? "text-ink-faint hover:border-edge-strong hover:text-ink"
                    : "border-[#0284c7]/45 dark:border-[#38f9ff]/55 text-accent-cyan bg-[#0ea5e9]/10 dark:bg-[#38f9ff]/10 hover:bg-[#0ea5e9]/18 dark:hover:bg-[#38f9ff]/20"
                }`}
              >
                {sfxMuted ? (
                  <VolumeX className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="hidden min-[460px]:inline">
                  {sfxMuted ? "SFX Off" : "SFX On"}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

interface SidebarNavProps {
  profile?: UserProfile;
  accountEmail?: string | null;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onMusicDockRef?: (node: HTMLDivElement | null) => void;
  friendsCount?: number;
  currentStreak?: number;
  pendingRescuesCount?: number;
}

export function SidebarNav({
  profile,
  accountEmail,
  activeTab,
  onSelectTab,
  onMusicDockRef,
  friendsCount = 0,
  currentStreak = 0,
  pendingRescuesCount = 0,
}: SidebarNavProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className="hidden md:flex md:flex-col justify-between w-[258px] lg:w-[282px] shrink-0 sticky top-[72px] h-[calc(100dvh-72px)] overflow-y-auto glass-rail p-4 lg:p-5 gap-4"
    >
      <div className="space-y-1.5">
        <p className="px-2.5 pt-1 pb-1 font-arcade text-[11px] font-bold uppercase tracking-widest text-ink-muted">
          ✦ EXPLORE YOUR SKY
        </p>
        {DESKTOP_NAV_ITEMS.map((item, idx) => {
          const isActive = activeTab === item.id;
          const trailingMetric =
            item.id === "streaks" && currentStreak > 0
              ? `🔥 ${currentStreak}`
              : item.id === "friends" && pendingRescuesCount > 0
              ? `${pendingRescuesCount} new`
              : item.id === "friends" && friendsCount > 0
              ? `${friendsCount}`
              : null;

          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              type="button"
              data-sfx="custom"
              onClick={() => {
                soundEngine.playMysticalClick("tab", idx);
                onSelectTab(item.id);
              }}
              aria-current={isActive ? "page" : undefined}
              className={`group w-full flex items-center gap-3 rounded-2xl px-3 py-2 text-left border transition-all duration-150 cursor-pointer ${
                isActive
                  ? `${item.activeClass}`
                  : `bg-surface-chip text-ink-2 border-edge ${item.hoverClass}`
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${
                  isActive
                    ? "bg-[#1a103a]/12 dark:bg-[#0b071c]/65 border-edge-strong shadow-inner"
                    : "bg-[#1a103a]/8 dark:bg-[#0b071c]/45 border-edge"
                }`}
              >
                <NavIcon tab={item.id} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1.5">
                  <span className="font-arcade text-[13px] font-bold uppercase leading-tight truncate">
                    {item.label}
                  </span>
                  {trailingMetric && (
                    <span className="shrink-0 font-mono text-[11px] font-extrabold text-accent-yellow tabular-nums">
                      {trailingMetric}
                    </span>
                  )}
                </span>
                <span
                  className={`block mt-0.5 text-[11px] font-medium leading-tight truncate ${
                    isActive ? "text-ink-2" : "text-ink-faint"
                  }`}
                >
                  {item.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Left Rail Stack: Interactive Mini Music Player + Active Birth Chart */}
      <div className="space-y-3 pt-2">
        {onMusicDockRef && <div ref={onMusicDockRef} className="w-full" />}

        {profile && (
          <button
            id="nav-chart"
            type="button"
            data-sfx="custom"
            aria-current={activeTab === "chart" ? "page" : undefined}
            title="Open My Chart, avatar & account settings"
            onClick={() => {
              soundEngine.playMysticalClick("tab", DESKTOP_NAV_ITEMS.length);
              onSelectTab("chart");
            }}
            className={`group relative w-full overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-150 cursor-pointer ${
              activeTab === "chart"
                ? "bg-gradient-to-r from-[#8b5cf6]/22 to-[#a855f7]/12 dark:from-[#c084fc]/28 dark:to-[#c084fc]/14 border-[#6d28d9]/60 dark:border-[#c084fc]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_10px_24px_rgba(109,40,217,0.16)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_24px_rgba(192,132,252,0.24)]"
                : "glass-sub hover:border-[#6d28d9]/50 dark:hover:border-[#c084fc]/60 hover:bg-surface-chip-hover"
            }`}
          >
            <div className="flex items-center gap-3">
              <UserAvatar
                avatarType={profile.avatarType}
                avatarIconId={profile.avatarIconId}
                avatarDataUrl={profile.avatarDataUrl}
                alt={profile.name || "Your avatar"}
                size={44}
                className="border-[#6d28d9]/40 dark:border-[#c084fc]/55 transition-transform duration-150 group-hover:scale-105"
              />
              <div className="min-w-0 flex-1">
                <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-accent-violet">
                  {accountEmail ? "SYNCED CHART ✦" : "GUEST CHART"}
                </span>
                <span className="block mt-0.5 font-display text-[14px] font-extrabold text-ink truncate">
                  {profile.name.trim() || `${profile.sunSign} Main`}
                </span>
                <span className="block mt-0.5 font-mono text-[11px] font-bold text-ink-muted truncate">
                  {ZODIAC_SYMBOLS[profile.sunSign]} {profile.sunSign} ·{" "}
                  {ZODIAC_SYMBOLS[profile.moonSign]} {profile.moonSign}
                </span>
              </div>
              <ChevronRight
                className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                  activeTab === "chart" ? "text-ink" : "text-ink-faint"
                }`}
              />
            </div>
          </button>
        )}
      </div>
    </aside>
  );
}

export function MobileBottomNav({
  profile,
  accountEmail,
  activeTab,
  onSelectTab,
  currentStreak = 0,
  pendingRescuesCount = 0,
}: SidebarNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryItems = MOBILE_PRIMARY_IDS.map(
    (id) => DESKTOP_NAV_ITEMS.find((i) => i.id === id)!
  );
  const moreItems = MOBILE_MORE_IDS.map(
    (id) => DESKTOP_NAV_ITEMS.find((i) => i.id === id)!
  );
  const isMoreActive =
    (MOBILE_MORE_IDS as ActiveTab[]).includes(activeTab) ||
    activeTab === "chart";

  return (
    <>
      {/* Mobile "More" Apple-Glass Bottom Sheet */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Close more tabs menu"
            onClick={() => setMoreOpen(false)}
            className="flex-1 bg-black/45 dark:bg-black/55 backdrop-blur-sm cursor-pointer"
          />
          <div className="rounded-t-3xl glass-card-strong border-t border-edge-strong p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 animate-pop-in">
            <div className="flex items-center justify-between">
              <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-violet">
                ✦ MORE COSMIC TABS
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl glass-sub text-ink-2 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {moreItems.map((item, idx) => {
                const isActive = activeTab === item.id;
                const badgeText =
                  item.id === "streaks" && currentStreak > 0
                    ? `🔥 ${currentStreak}`
                    : item.id === "friends" && pendingRescuesCount > 0
                    ? `${pendingRescuesCount} new`
                    : null;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-sfx="custom"
                    onClick={() => {
                      soundEngine.playMysticalClick("tab", idx + 4);
                      onSelectTab(item.id);
                      setMoreOpen(false);
                    }}
                    className={`min-h-[60px] flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      idx === 0 ? "col-span-2" : ""
                    } ${
                      isActive
                        ? item.activeClass
                        : "glass-sub border-edge text-ink"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1a103a]/8 dark:bg-[#0b071c]/55 border border-edge">
                      <NavIcon tab={item.id} size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-1">
                        <span className="font-arcade text-xs font-bold uppercase leading-tight truncate">
                          {item.label}
                        </span>
                        {badgeText && (
                          <span className="shrink-0 font-mono text-[10px] font-extrabold text-accent-yellow">
                            {badgeText}
                          </span>
                        )}
                      </span>
                      <span className="block mt-0.5 text-[10.5px] text-ink-muted truncate">
                        {item.subtitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {profile && (
              <button
                type="button"
                data-sfx="custom"
                onClick={() => {
                  soundEngine.playMysticalClick("tab", DESKTOP_NAV_ITEMS.length);
                  onSelectTab("chart");
                  setMoreOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                  activeTab === "chart"
                    ? "bg-gradient-to-r from-[#8b5cf6]/22 to-[#a855f7]/12 dark:from-[#c084fc]/28 dark:to-[#c084fc]/14 border-[#6d28d9]/60 dark:border-[#c084fc]/75 text-ink"
                    : "glass-sub border-edge text-ink"
                }`}
              >
                <UserAvatar
                  avatarType={profile.avatarType}
                  avatarIconId={profile.avatarIconId}
                  avatarDataUrl={profile.avatarDataUrl}
                  alt={profile.name || "Your avatar"}
                  size={40}
                  className="shrink-0 border-[#6d28d9]/40 dark:border-[#c084fc]/55"
                />
                <div className="min-w-0 flex-1">
                  <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-accent-violet">
                    {accountEmail ? "SYNCED CHART ✦" : "GUEST CHART"}
                  </span>
                  <span className="block text-sm font-extrabold text-ink truncate">
                    {profile.name.trim() || `${profile.sunSign} Main`} ·{" "}
                    {ZODIAC_SYMBOLS[profile.sunSign]} {profile.sunSign}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
              </button>
            )}
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-dock safe-bottom-nav"
      >
        <div className="mx-auto max-w-lg grid grid-cols-5 gap-1">
          {primaryItems.map((item, idx) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`mobile-nav-${item.id}`}
                type="button"
                data-sfx="custom"
                onClick={() => {
                  soundEngine.playMysticalClick("tab", idx);
                  setMoreOpen(false);
                  onSelectTab(item.id);
                }}
                aria-current={isActive ? "page" : undefined}
                className={`relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-2xl border px-0.5 py-1 transition-all duration-150 cursor-pointer ${
                  isActive
                    ? item.activeClass
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                <NavIcon tab={item.id} size={18} />
                <span className="font-arcade text-[9.5px] min-[380px]:text-[10px] font-bold uppercase leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}

          <button
            id="mobile-nav-more"
            type="button"
            data-sfx="custom"
            onClick={() => {
              soundEngine.playMysticalClick("bubble");
              setMoreOpen((prev) => !prev);
            }}
            aria-expanded={moreOpen}
            className={`relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-2xl border px-0.5 py-1 transition-all duration-150 cursor-pointer ${
              isMoreActive || moreOpen
                ? "bg-gradient-to-r from-[#ec4899]/20 to-[#8b5cf6]/16 dark:from-[#ff4fd8]/26 dark:to-[#c084fc]/16 text-ink border-[#be185d]/50 dark:border-[#ff4fd8]/70"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {pendingRescuesCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-3 h-2 w-2 rounded-full bg-[#db2777] dark:bg-[#ff4fd8] shadow-[0_0_8px_rgba(255,79,216,0.9)]"
              />
            )}
            <LayoutGrid className="h-[18px] w-[18px]" />
            <span className="font-arcade text-[9.5px] min-[380px]:text-[10px] font-bold uppercase leading-none whitespace-nowrap">
              More
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
