import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  LogOut,
  MapPin,
  ShieldCheck,
  Trash,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ZODIAC_SYMBOLS } from "../data/constants";
import {
  calculateBigThree,
  resolveBirthCity,
  searchBirthCities,
} from "../lib/astrology";
import { soundEngine } from "../lib/sound";
import { BLUEPRINT_LIMITS } from "../lib/userAccount";
import type {
  AvatarType,
  BigThreeResult,
  CitySuggestion,
  GoofyAvatarId,
  UserProfile,
} from "../types";
import { AvatarPicker } from "./AvatarPicker";
import { DEFAULT_GOOFY_AVATAR_ID, UserAvatar } from "./GoofyAvatars";
import { GoogleLogoIcon } from "./GoogleLogoIcon";
import {
  ChartStarPixelIcon,
  MoonPixelIcon,
  RisingPixelIcon,
  SparklePixelIcon,
  SunPixelIcon,
} from "./PixelArt";

interface ProfileSetupProps {
  initialProfile: UserProfile | null;
  isOnboarding: boolean;
  onSave: (profile: UserProfile) => void;
  onClearCache?: () => void;
  onSignOut?: () => Promise<void>;
}

export function ProfileSetup({
  initialProfile,
  isOnboarding,
  onSave,
  onClearCache,
  onSignOut,
}: ProfileSetupProps) {
  const {
    user,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutAccount,
    persistChartToAccount,
  } = useAuth();

  const [step, setStep] = useState<"birth" | "identity">(
    isOnboarding ? "birth" : "identity"
  );
  const [name, setName] = useState(
    initialProfile?.name ??
      (user?.displayName
        ? user.displayName.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX)
        : "")
  );
  const [avatarType, setAvatarType] = useState<AvatarType>(
    initialProfile?.avatarType ?? "icon"
  );
  const [avatarIconId, setAvatarIconId] = useState<GoofyAvatarId>(
    initialProfile?.avatarIconId ?? DEFAULT_GOOFY_AVATAR_ID
  );
  const [avatarDataUrl, setAvatarDataUrl] = useState(
    initialProfile?.avatarDataUrl ?? ""
  );
  const [birthDate, setBirthDate] = useState(
    initialProfile?.birthDate ?? ""
  );
  const [birthTime, setBirthTime] = useState(
    initialProfile?.birthTime ?? ""
  );
  const [birthPlace, setBirthPlace] = useState(
    initialProfile?.birthPlace ?? ""
  );
  const [selectedCity, setSelectedCity] = useState<CitySuggestion | null>(
    initialProfile?.birthPlace
      ? {
          label: initialProfile.birthPlace,
          city:
            initialProfile.birthPlace.split(",")[0] ?? initialProfile.birthPlace,
          country: "",
          latitude: initialProfile.latitude,
          longitude: initialProfile.longitude,
          timezone: initialProfile.timezone,
        }
      : null
  );
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [bigThree, setBigThree] = useState<BigThreeResult | null>(() =>
    initialProfile
      ? {
          sunSign: initialProfile.sunSign,
          moonSign: initialProfile.moonSign,
          risingSign: initialProfile.risingSign,
          sunDegree: initialProfile.sunDegree ?? 0,
          moonDegree: initialProfile.moonDegree ?? 0,
          risingDegree: initialProfile.risingDegree ?? 0,
        }
      : null
  );
  const [cacheCleared, setCacheCleared] = useState(false);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Pre-fill display name once a user connects Google on Step 1 (only if still blank)
  useEffect(() => {
    if (user?.displayName && !name.trim() && isOnboarding) {
      setName(user.displayName.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX));
    }
  }, [user?.displayName, isOnboarding, name]);

  useEffect(() => {
    if (step !== "birth" || !dropdownOpen) return;
    const timer = window.setTimeout(async () => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      try {
        const results = await searchBirthCities(birthPlace, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(results);
        }
      } catch {
        // Ignore aborted lookups
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      searchAbortRef.current?.abort();
    };
  }, [birthPlace, dropdownOpen, step]);

  const buildProfilePayload = (overrideName?: string): UserProfile | null => {
    if (!bigThree) return null;
    return {
      name: (overrideName ?? name).trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX),
      avatarType,
      avatarIconId,
      avatarDataUrl: avatarType === "upload" ? avatarDataUrl : "",
      friendCode: initialProfile?.friendCode ?? "",
      birthDate,
      birthTime,
      birthPlace: selectedCity?.label || birthPlace.trim() || "Earth",
      latitude: selectedCity?.latitude ?? initialProfile?.latitude ?? 19.076,
      longitude: selectedCity?.longitude ?? initialProfile?.longitude ?? 72.8777,
      timezone: selectedCity?.timezone ?? initialProfile?.timezone ?? "UTC",
      sunSign: bigThree.sunSign,
      moonSign: bigThree.moonSign,
      risingSign: bigThree.risingSign,
      sunDegree: bigThree.sunDegree,
      moonDegree: bigThree.moonDegree,
      risingDegree: bigThree.risingDegree,
    };
  };

  const handleConnectAccountOnFirstScreen = async () => {
    setError(null);
    clearAuthError();
    setIsAuthBusy(true);
    try {
      const outcome = await signInWithGoogle();
      if (!outcome) return;

      if (outcome.profile) {
        onSave(outcome.profile);
        return;
      }

      soundEngine.playMysticalClick("sparkle");
      if (outcome.user.displayName && !name.trim()) {
        setName(
          outcome.user.displayName.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX)
        );
      }
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleConnectGuestAccountInWorkspace = async () => {
    if (!initialProfile) return;
    setError(null);
    clearAuthError();
    setIsAuthBusy(true);
    try {
      const outcome = await signInWithGoogle();
      if (!outcome) return;

      const payload = buildProfilePayload(
        name.trim() || outcome.user.displayName || ""
      );
      if (!payload) return;

      const saved = await persistChartToAccount(
        payload,
        outcome.user,
        outcome.hasCloudProfile
      );
      onSave(saved);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    } catch {
      soundEngine.playBonk();
      setError("Could not save your chart to your account. Please try again.");
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleBirthSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    clearAuthError();

    if (!birthDate || !BLUEPRINT_LIMITS.BIRTH_DATE_PATTERN.test(birthDate)) {
      soundEngine.playBonk();
      setError("Drop your birth date so Tsuki knows which sky to blame.");
      return;
    }
    if (
      !birthTime ||
      !BLUEPRINT_LIMITS.BIRTH_TIME_PATTERN.test(birthTime.slice(0, 5))
    ) {
      soundEngine.playBonk();
      setError("Enter your birth time (use 12:00 if unsure).");
      return;
    }
    if (!birthPlace.trim()) {
      soundEngine.playBonk();
      setError("Enter your birth city so we can calculate your Rising sign.");
      return;
    }

    setIsCalculating(true);
    try {
      const city = await resolveBirthCity(birthPlace, selectedCity);
      setSelectedCity(city);
      setBirthPlace(city.label);
      const calculated = calculateBigThree({
        birthDate,
        birthTime: birthTime.slice(0, 5),
        latitude: city.latitude,
        longitude: city.longitude,
        timezone: city.timezone,
      });
      setBigThree(calculated);
      setDropdownOpen(false);
      soundEngine.playBigThreeReveal();
      setStep("identity");
    } catch {
      soundEngine.playBonk();
      setError(
        "Could not calculate your chart. Check your birth details and try again."
      );
    } finally {
      setIsCalculating(false);
    }
  };

  const handleIdentitySubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    clearAuthError();

    const nextProfile = buildProfilePayload();
    if (!nextProfile) {
      setStep("birth");
      return;
    }

    setIsSaving(true);
    try {
      if (isOnboarding) {
        if (user) {
          const saved = await persistChartToAccount(nextProfile);
          onSave(saved);
          return;
        }

        const outcome = await signInWithGoogle();
        if (!outcome) {
          return;
        }
        const resolvedName =
          nextProfile.name ||
          (outcome.user.displayName
            ? outcome.user.displayName.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX)
            : "");
        const saved = await persistChartToAccount(
          { ...nextProfile, name: resolvedName },
          outcome.user,
          outcome.hasCloudProfile
        );
        onSave(saved);
        return;
      }

      // Workspace "My Chart" edit
      if (user) {
        const saved = await persistChartToAccount(nextProfile);
        onSave(saved);
      } else {
        onSave(nextProfile);
      }
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    } catch {
      soundEngine.playBonk();
      setError(
        "Could not save your chart to the cloud right now. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleContinueAsGuest = () => {
    const nextProfile = buildProfilePayload();
    if (!nextProfile) return;
    onSave(nextProfile);
  };

  const handleCopyFriendCode = async () => {
    if (!initialProfile?.friendCode) return;
    try {
      await navigator.clipboard.writeText(initialProfile.friendCode);
      soundEngine.playMysticalClick("sparkle");
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const activeError = error || authError;

  if (step === "birth") {
    return (
      <section
        aria-label="Enter profile and birth details"
        className={`${isOnboarding ? "p-5 sm:p-6" : ""} space-y-5 animate-pop-in`}
      >
        {/* First-Screen Account Creation / Returning User Sign-In Bar */}
        {isOnboarding && (
          <div className="rounded-2xl glass-sub border-[#0369a1]/30 dark:border-[#38f9ff]/35 p-3.5 sm:p-4">
            {user ? (
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#4d9900]/12 dark:bg-[#c8ff2e]/15 border border-[#4d9900]/40 dark:border-[#c8ff2e]/50 text-accent-lime">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-accent-lime">
                      ACCOUNT READY ✦ AUTO-SAVE ON
                    </span>
                    <span className="block text-[12.5px] font-semibold text-ink truncate">
                      {user.email}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutAccount()}
                  className="shrink-0 min-h-[34px] rounded-xl px-2.5 py-1 text-[11px] font-bold text-ink-muted hover:text-ink hover:bg-surface-chip-hover transition-colors cursor-pointer"
                >
                  Switch
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-[10.5px] font-bold uppercase tracking-wider text-accent-cyan">
                    ✦ SAVE YOUR CHART ONCE
                  </span>
                  <span className="font-mono text-[10.5px] font-bold text-ink-muted">
                    Skip re-entering later
                  </span>
                </div>
                <button
                  id="first-screen-google-auth-btn"
                  type="button"
                  disabled={isAuthBusy}
                  onClick={() => void handleConnectAccountOnFirstScreen()}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2.5 rounded-xl bg-white hover:bg-[#faf8ff] text-[#140d2d] border border-[#191038]/15 dark:border-transparent px-4 py-2.5 text-[13.5px] font-extrabold shadow-[0_6px_18px_rgba(32,18,74,0.12)] dark:shadow-[0_6px_20px_rgba(4,2,14,0.35)] transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
                >
                  {isAuthBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#140d2d]" />
                  ) : (
                    <GoogleLogoIcon className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {isAuthBusy
                      ? "Connecting account..."
                      : "Create Account or Sign In with Google"}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#ff4fd8] text-[#0b071c] font-arcade text-[11px] sm:text-xs font-bold tracking-wider pixel-sticker -rotate-1">
              {isOnboarding
                ? "STEP 1/2 ✦ YOUR COSMIC ID"
                : "UPDATE BIRTH RECEIPTS"}
            </span>
            {!isOnboarding && bigThree && (
              <button
                type="button"
                onClick={() => setStep("identity")}
                className="min-h-[36px] text-xs font-bold text-accent-cyan hover:underline cursor-pointer"
              >
                Back to chart →
              </button>
            )}
          </div>
          <h2 className="font-display text-[23px] sm:text-[27px] font-extrabold tracking-tight text-ink leading-[1.15] text-balance">
            Who are we blaming today?
          </h2>
          <p className="text-[13.5px] text-ink-muted font-medium leading-snug">
            Pick your name, goofy avatar, and spawn details once — Tsuki handles
            the Big Three math.
          </p>
        </div>

        <form onSubmit={handleBirthSubmit} className="space-y-4 max-w-xl">
          {/* Name / Alias on First Screen */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="user-name-input"
                className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-pink"
              >
                Your Name / Alias
              </label>
              <span className="font-mono text-[11px] font-bold text-ink-muted">
                Shown to friends
              </span>
            </div>
            <input
              id="user-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="What should Tsuki call you? (e.g. Riya)"
              maxLength={BLUEPRINT_LIMITS.NAME_MAX}
              className="pixel-input w-full rounded-xl px-3.5 py-2.5 text-[14.5px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-faint"
            />
          </div>

          {/* 7 Goofy Default Icons + Custom Photo Upload */}
          <AvatarPicker
            avatarType={avatarType}
            avatarIconId={avatarIconId}
            avatarDataUrl={avatarDataUrl}
            onChange={({ avatarType: t, avatarIconId: id, avatarDataUrl: url }) => {
              setAvatarType(t);
              setAvatarIconId(id);
              setAvatarDataUrl(url);
            }}
            label="Pick Your Goofy Icon or Upload Photo"
            compact={true}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="min-w-0">
              <label
                htmlFor="birth-date-input"
                className="block mb-1.5 font-arcade text-xs font-bold uppercase tracking-wider text-accent-yellow"
              >
                Date of Birth
              </label>
              <input
                id="birth-date-input"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                required
                className="pixel-input w-full min-w-0 rounded-xl px-3 py-2.5 text-[14px] font-mono font-bold text-ink"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="birth-time-input"
                className="block mb-1.5 font-arcade text-xs font-bold uppercase tracking-wider text-accent-cyan"
              >
                Time of Birth
              </label>
              <input
                id="birth-time-input"
                type="time"
                value={birthTime}
                onChange={(e) => setBirthTime(e.target.value)}
                required
                className="pixel-input w-full min-w-0 rounded-xl px-3 py-2.5 text-[14px] font-mono font-bold text-ink"
              />
            </div>
          </div>

          <div className="relative">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="birth-place-input"
                className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-lime"
              >
                Place of Birth
              </label>
              {selectedCity && (
                <span className="text-xs font-mono text-accent-cyan">
                  {selectedCity.timezone}
                </span>
              )}
            </div>

            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-accent-pink" />
              <input
                id="birth-place-input"
                type="text"
                value={birthPlace}
                onFocus={() => setDropdownOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setDropdownOpen(false), 180);
                }}
                onChange={(e) => {
                  setBirthPlace(e.target.value);
                  setSelectedCity(null);
                  setDropdownOpen(true);
                }}
                placeholder="City, Country (e.g. Mumbai, NYC, Tokyo)"
                autoComplete="off"
                maxLength={BLUEPRINT_LIMITS.BIRTH_PLACE_MAX}
                required
                className="pixel-input w-full rounded-xl pl-9 pr-3 py-2.5 text-[14px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-faint"
              />
            </div>

            {dropdownOpen && suggestions.length > 0 && (
              <ul
                role="listbox"
                aria-label="Matching birth cities"
                className="absolute z-30 mt-1.5 w-full max-h-44 overflow-y-auto rounded-2xl glass-card-strong divide-y divide-[var(--tsuki-border)]"
              >
                {suggestions.map((city) => (
                  <li key={`${city.label}-${city.latitude}`}>
                    <button
                      type="button"
                      data-sfx="custom"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        soundEngine.playMysticalClick("bubble");
                        setSelectedCity(city);
                        setBirthPlace(city.label);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[#be185d]/10 dark:hover:bg-[#ff4fd8]/20 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="text-[13px] font-bold text-ink truncate">
                        {city.label}
                      </span>
                      <span className="shrink-0 text-xs font-mono text-accent-lime">
                        {city.timezone}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-1.5 text-xs text-ink-faint">
              Used locally for exact latitude, longitude &amp; Rising sign math.
            </p>
          </div>

          {activeError && (
            <p
              role="alert"
              className="rounded-xl glass-tint-red border-2 border-[#e11d48] dark:border-[#ff2a55] px-3.5 py-2.5 text-[13px] font-bold text-accent-rose"
            >
              {activeError}
            </p>
          )}

          <button
            id="calculate-big-three-btn"
            type="submit"
            disabled={isCalculating}
            className="pixel-btn-lime w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl py-3 px-4 font-arcade text-sm font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60"
          >
            <span>
              {isCalculating ? "READING THE SKY..." : "REVEAL MY BIG THREE"}
            </span>
            <ArrowRight className="h-4 w-4 stroke-[2.5]" />
          </button>
        </form>
      </section>
    );
  }

  return (
    <section
      aria-label={isOnboarding ? "Big Three reveal and lock in" : "My Chart"}
      className={`${
        isOnboarding ? "p-5 sm:p-6 space-y-5" : "space-y-6 lg:space-y-7"
      } animate-pop-in`}
    >
      <div className="flex flex-wrap items-end justify-between gap-3.5 sm:gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <UserAvatar
            avatarType={avatarType}
            avatarIconId={avatarIconId}
            avatarDataUrl={avatarDataUrl}
            alt={name.trim() || "Your avatar"}
            size={isOnboarding ? 56 : 64}
            className="border-[#4d9900]/45 dark:border-[#c8ff2e]/50"
          />
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <ChartStarPixelIcon
                size={isOnboarding ? 18 : 20}
                className="animate-float-bouncy shrink-0"
              />
              <span className="font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wider text-accent-violet truncate">
                {isOnboarding
                  ? "STEP 2/2 ✦ BIG THREE LOCKED"
                  : "MY CHART ✦ COSMIC RECEIPTS"}
              </span>
            </div>
            <h2
              className={`font-display font-extrabold tracking-tight text-ink leading-[1.1] flex items-center gap-2 ${
                isOnboarding
                  ? "text-[22px] sm:text-[28px]"
                  : "text-[24px] sm:text-[34px] lg:text-[40px]"
              }`}
            >
              <span className="truncate">
                {name.trim()
                  ? `${name.trim()}'s Cosmic Receipts`
                  : "Your Cosmic Receipts"}
              </span>
              <SparklePixelIcon
                size={isOnboarding ? 16 : 20}
                color="#ffe45e"
                className="shrink-0 animate-pixel-twinkle"
              />
            </h2>
          </div>
        </div>

        <button
          id="edit-birth-info-btn"
          type="button"
          onClick={() => setStep("birth")}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl glass-sub border-[#0369a1]/40 dark:border-[#38f9ff]/45 px-4 py-2.5 text-xs sm:text-[13px] font-bold text-accent-cyan hover:bg-[#0369a1]/10 dark:hover:bg-[#38f9ff]/18 hover:border-[#0369a1]/70 dark:hover:border-[#38f9ff]/80 transition-all cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
          <span>{isOnboarding ? "Edit Details & Avatar" : "Edit Birth Info"}</span>
        </button>
      </div>

      {bigThree && (
        <div
          className={`grid grid-cols-3 ${
            isOnboarding ? "gap-2 sm:gap-3.5" : "gap-2.5 sm:gap-4 lg:gap-6"
          }`}
        >
          <div
            className={`animate-stagger-1 min-w-0 rounded-2xl sm:rounded-3xl glass-tint-yellow text-center pixel-card-hover ${
              isOnboarding ? "px-1.5 sm:px-3 py-3.5 sm:py-4" : "px-2 sm:px-4 py-4 sm:py-8"
            }`}
          >
            <div className="flex justify-center mb-2">
              <SunPixelIcon
                size={isOnboarding ? 26 : 36}
                className="animate-float-bouncy"
              />
            </div>
            <span className="block font-arcade text-[10px] min-[390px]:text-[11px] sm:text-[13px] font-bold text-accent-yellow uppercase whitespace-nowrap">
              SUN {ZODIAC_SYMBOLS[bigThree.sunSign]}
            </span>
            <span
              id="calculated-sun-sign"
              className={`block mt-1 font-display font-extrabold tracking-tight text-ink truncate ${
                isOnboarding
                  ? "text-[13px] min-[390px]:text-[15px] sm:text-[19px]"
                  : "text-[13.5px] min-[390px]:text-[16px] sm:text-[24px] lg:text-[26px]"
              }`}
            >
              {bigThree.sunSign}
            </span>
          </div>

          <div
            className={`animate-stagger-2 min-w-0 rounded-2xl sm:rounded-3xl glass-tint-cyan text-center pixel-card-hover ${
              isOnboarding ? "px-1.5 sm:px-3 py-3.5 sm:py-4" : "px-2 sm:px-4 py-4 sm:py-8"
            }`}
          >
            <div className="flex justify-center mb-2">
              <MoonPixelIcon
                size={isOnboarding ? 26 : 36}
                className="animate-float-bouncy"
              />
            </div>
            <span className="block font-arcade text-[10px] min-[390px]:text-[11px] sm:text-[13px] font-bold text-accent-cyan uppercase whitespace-nowrap">
              MOON {ZODIAC_SYMBOLS[bigThree.moonSign]}
            </span>
            <span
              id="calculated-moon-sign"
              className={`block mt-1 font-display font-extrabold tracking-tight text-ink truncate ${
                isOnboarding
                  ? "text-[13px] min-[390px]:text-[15px] sm:text-[19px]"
                  : "text-[13.5px] min-[390px]:text-[16px] sm:text-[24px] lg:text-[26px]"
              }`}
            >
              {bigThree.moonSign}
            </span>
          </div>

          <div
            className={`animate-stagger-3 min-w-0 rounded-2xl sm:rounded-3xl glass-tint-lime text-center pixel-card-hover ${
              isOnboarding ? "px-1.5 sm:px-3 py-3.5 sm:py-4" : "px-2 sm:px-4 py-4 sm:py-8"
            }`}
          >
            <div className="flex justify-center mb-2">
              <RisingPixelIcon
                size={isOnboarding ? 26 : 36}
                className="animate-float-bouncy"
              />
            </div>
            <span className="block font-arcade text-[10px] min-[390px]:text-[11px] sm:text-[13px] font-bold text-accent-lime uppercase whitespace-nowrap">
              RISING {ZODIAC_SYMBOLS[bigThree.risingSign]}
            </span>
            <span
              id="calculated-rising-sign"
              className={`block mt-1 font-display font-extrabold tracking-tight text-ink truncate ${
                isOnboarding
                  ? "text-[13px] min-[390px]:text-[15px] sm:text-[19px]"
                  : "text-[13.5px] min-[390px]:text-[16px] sm:text-[24px] lg:text-[26px]"
              }`}
            >
              {bigThree.risingSign}
            </span>
          </div>
        </div>
      )}

      {/* Workspace Account Sync, Friend Code & Sign-Out Card */}
      {!isOnboarding && (
        <div className="animate-stagger-4 rounded-[26px] glass-card border-[#0369a1]/25 dark:border-[#38f9ff]/30 p-5 sm:p-6 max-w-2xl space-y-4">
          {user ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <UserAvatar
                    avatarType={avatarType}
                    avatarIconId={avatarIconId}
                    avatarDataUrl={avatarDataUrl}
                    alt={name.trim() || "Profile avatar"}
                    size={52}
                    className="border-[#4d9900]/45 dark:border-[#c8ff2e]/50"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent-lime" />
                      <span className="font-arcade text-[10.5px] font-bold uppercase tracking-wider text-accent-lime">
                        ACCOUNT SYNCED ACROSS LOGINS
                      </span>
                    </div>
                    <p className="mt-0.5 font-display text-[15px] font-extrabold text-ink truncate">
                      {name.trim() || user.displayName || "Blame Tsuki Member"}
                    </p>
                    <p className="text-xs font-mono text-ink-muted truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <button
                  id="account-signout-btn"
                  type="button"
                  onClick={() => void (onSignOut ? onSignOut() : signOutAccount())}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl glass-sub border-[#be185d]/40 dark:border-[#ff4fd8]/45 px-4 py-2.5 text-xs sm:text-[13px] font-bold text-accent-pink hover:bg-[#be185d]/10 dark:hover:bg-[#ff4fd8]/15 hover:border-[#be185d]/75 dark:hover:border-[#ff4fd8]/80 transition-all cursor-pointer shrink-0"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>

              {initialProfile?.friendCode && (
                <div className="rounded-2xl glass-sub px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-accent-cyan">
                      YOUR COSMIC FRIEND CODE
                    </span>
                    <span className="font-mono text-base font-extrabold tracking-widest text-ink">
                      {initialProfile.friendCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-sfx="custom"
                    onClick={() => void handleCopyFriendCode()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#0369a1]/10 dark:bg-[#38f9ff]/15 border border-[#0369a1]/35 dark:border-[#38f9ff]/45 px-3.5 py-1.5 text-xs font-bold text-accent-cyan hover:bg-[#0369a1]/18 dark:hover:bg-[#38f9ff]/25 transition-colors cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <span className="block font-arcade text-[11px] font-bold uppercase tracking-wider text-accent-yellow">
                  ✦ GUEST SESSION
                </span>
                <p className="text-[14px] font-semibold text-ink-2 leading-snug">
                  Connect a Google account to save your chart, avatar, friends,
                  and daily streaks across devices.
                </p>
              </div>
              <button
                id="workspace-connect-google-btn"
                type="button"
                disabled={isAuthBusy}
                onClick={() => void handleConnectGuestAccountInWorkspace()}
                className="w-full sm:w-auto shrink-0 min-h-[44px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-white hover:bg-[#faf8ff] text-[#140d2d] border border-[#191038]/15 dark:border-transparent px-4 py-2.5 text-[13px] font-extrabold shadow-[0_6px_18px_rgba(32,18,74,0.12)] dark:shadow-[0_6px_20px_rgba(4,2,14,0.35)] transition-all cursor-pointer disabled:opacity-60"
              >
                {isAuthBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#140d2d]" />
                ) : (
                  <GoogleLogoIcon className="h-4 w-4 shrink-0" />
                )}
                <span>
                  {isAuthBusy ? "Saving..." : "Create Account & Save"}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleIdentitySubmit}
        className={
          isOnboarding
            ? "space-y-4 max-w-xl"
            : "animate-stagger-4 rounded-[28px] glass-card p-5 sm:p-8 space-y-5 max-w-2xl"
        }
      >
        {/* In Workspace My Chart, allow editing Name + Avatar right here */}
        {!isOnboarding && (
          <>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="workspace-user-name-input"
                  className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-pink"
                >
                  Your Name / Alias
                </label>
                <span className="font-mono text-[11px] font-bold text-ink-muted">
                  Shown to friends
                </span>
              </div>
              <input
                id="workspace-user-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What should Tsuki call you? (e.g. Riya)"
                maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                className="pixel-input w-full rounded-2xl px-4 py-3 text-[15px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-faint"
              />
            </div>

            <AvatarPicker
              avatarType={avatarType}
              avatarIconId={avatarIconId}
              avatarDataUrl={avatarDataUrl}
              onChange={({
                avatarType: t,
                avatarIconId: id,
                avatarDataUrl: url,
              }) => {
                setAvatarType(t);
                setAvatarIconId(id);
                setAvatarDataUrl(url);
              }}
              label="Customize Your Avatar"
            />
          </>
        )}

        <div className="rounded-2xl glass-sub px-3.5 sm:px-4 py-3 text-[12.5px] sm:text-[13px] font-mono text-ink-2 flex items-center justify-between gap-2">
          <span className="truncate">
            {birthDate} · {birthTime}
          </span>
          <span className="shrink-0 text-accent-cyan truncate max-w-[140px] sm:max-w-[220px]">
            {(selectedCity?.label || birthPlace).split(",")[0]}
          </span>
        </div>

        {isOnboarding && user && (
          <div className="rounded-2xl glass-tint-lime px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-ink-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-lime" />
            <span className="truncate">
              Saving permanently to{" "}
              <strong className="text-ink">{user.email}</strong>
            </span>
          </div>
        )}

        {activeError && (
          <p
            role="alert"
            className="rounded-xl glass-tint-red border-2 border-[#e11d48] dark:border-[#ff2a55] px-3.5 py-2.5 text-[13px] font-bold text-accent-rose"
          >
            {activeError}
          </p>
        )}

        <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
          <button
            id="lock-in-chart-btn"
            type="submit"
            data-sfx="custom"
            disabled={isSaving}
            className="pixel-btn-pink w-full sm:w-auto sm:flex-1 sm:min-w-[200px] min-h-[48px] flex items-center justify-center gap-2.5 rounded-2xl py-3.5 px-5 font-arcade text-xs sm:text-sm font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Chart...</span>
              </>
            ) : savedNotice ? (
              <>
                <Check className="h-4 w-4 stroke-[3]" />
                <span>{user ? "Profile Synced ✦" : "Profile Updated"}</span>
              </>
            ) : isOnboarding ? (
              user ? (
                <span>Save Chart &amp; Enter ✦</span>
              ) : (
                <>
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                    <GoogleLogoIcon className="h-3.5 w-3.5" />
                  </span>
                  <span>Create Account &amp; Save Chart</span>
                </>
              )
            ) : (
              <span>
                {user ? "Save & Sync Profile ✦" : "Save Profile Changes ✦"}
              </span>
            )}
          </button>

          {!isOnboarding && onClearCache && (
            <button
              id="clear-cache-btn"
              type="button"
              data-sfx="custom"
              onClick={() => {
                onClearCache();
                setCacheCleared(true);
                window.setTimeout(() => setCacheCleared(false), 2200);
              }}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl glass-sub px-5 py-3 text-xs sm:text-[13px] font-bold text-ink-2 hover:border-[#a16207]/60 dark:hover:border-[#ffe45e]/60 hover:text-accent-yellow hover:bg-surface-chip-hover transition-all cursor-pointer"
            >
              <Trash className="h-4 w-4 shrink-0" />
              <span>
                {cacheCleared
                  ? "All daily reads reset!"
                  : "Refresh all daily reads"}
              </span>
            </button>
          )}
        </div>

        {isOnboarding && !user && (
          <div className="text-center pt-0.5">
            <button
              id="continue-as-guest-btn"
              type="button"
              onClick={handleContinueAsGuest}
              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink underline underline-offset-4 transition-colors cursor-pointer"
            >
              Continue as guest (won&apos;t save for next login)
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
