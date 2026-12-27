import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  GENDER_IDENTITY_OPTIONS,
  LOVE_LOADING_MESSAGES,
  SEXUAL_ORIENTATION_OPTIONS,
  ZODIAC_SYMBOLS,
} from "../data/constants";
import { useAuth } from "../context/AuthContext";
import { fetchLoveLife } from "../lib/api";
import { soundEngine } from "../lib/sound";
import {
  clearLoveLifeCache,
  getCachedLoveLife,
  getChartSignature,
  getLovePrefsSignature,
  getTodayFormatted,
  getTodayKey,
  loadLovePreferences,
  saveCachedLoveLife,
} from "../lib/storage";
import type { CachedLoveLife, LovePreferences, UserProfile } from "../types";
import {
  CosmicOrbitLoader,
  HeartPixelIcon,
  SparklePixelIcon,
} from "./PixelArt";

const PRESET_GENDERS = new Set<string>(
  GENDER_IDENTITY_OPTIONS.filter((opt) => opt !== "Custom")
);
const PRESET_ORIENTATIONS = new Set<string>(
  SEXUAL_ORIENTATION_OPTIONS.filter((opt) => opt !== "Custom")
);

interface LoveLifeProps {
  profile: UserProfile;
  cacheVersion: number;
}

export function LoveLife({ profile, cacheVersion }: LoveLifeProps) {
  const { persistLovePrefsToAccount } = useAuth();
  const [initialPrefs] = useState<LovePreferences>(() => loadLovePreferences());
  const [lovePrefs, setLovePrefs] = useState<LovePreferences>(initialPrefs);
  const [genderSelect, setGenderSelect] = useState<string>(() =>
    PRESET_GENDERS.has(initialPrefs.genderIdentity)
      ? initialPrefs.genderIdentity
      : "Custom"
  );
  const [customGender, setCustomGender] = useState<string>(() =>
    PRESET_GENDERS.has(initialPrefs.genderIdentity)
      ? ""
      : initialPrefs.genderIdentity
  );
  const [orientationSelect, setOrientationSelect] = useState<string>(() =>
    PRESET_ORIENTATIONS.has(initialPrefs.sexualOrientation)
      ? initialPrefs.sexualOrientation
      : "Custom"
  );
  const [customOrientation, setCustomOrientation] = useState<string>(() =>
    PRESET_ORIENTATIONS.has(initialPrefs.sexualOrientation)
      ? ""
      : initialPrefs.sexualOrientation
  );

  const [entry, setEntry] = useState<CachedLoveLife | null>(() =>
    getCachedLoveLife(
      getTodayKey(),
      getChartSignature(profile),
      getLovePrefsSignature(initialPrefs)
    )
  );
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [matchImgFailed, setMatchImgFailed] = useState(false);
  const [shortDate] = useState(() =>
    new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(new Date())
  );

  const abortRef = useRef<AbortController | null>(null);
  const forceRerollNextRef = useRef(false);

  useEffect(() => {
    if (!isLoading) return;
    const id = window.setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % LOVE_LOADING_MESSAGES.length);
    }, 1200);
    return () => window.clearInterval(id);
  }, [isLoading]);

  const loadLove = useCallback(
    async (
      prefs: LovePreferences,
      isReroll: boolean,
      controller: AbortController
    ) => {
      const dateKey = getTodayKey();
      const chartSignature = getChartSignature(profile);
      const prefsSignature = getLovePrefsSignature(prefs);

      setError(null);
      setMatchImgFailed(false);

      if (!isReroll) {
        const cached = getCachedLoveLife(
          dateKey,
          chartSignature,
          prefsSignature
        );
        if (cached) {
          setEntry(cached);
          setIsLoading(false);
          return;
        }
      }

      setLoadingMsgIdx(0);
      setIsLoading(true);

      try {
        const love = await fetchLoveLife({
          profile,
          lovePrefs: prefs,
          todayFormatted: getTodayFormatted(),
          todayKey: dateKey,
          isReroll,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const nextEntry: CachedLoveLife = {
          dateKey,
          chartSignature,
          prefsSignature,
          love,
          generatedAt: Date.now(),
        };
        saveCachedLoveLife(nextEntry);
        setEntry(nextEntry);
        soundEngine.playCupidReveal();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        soundEngine.playBonk();
        setError(
          err instanceof Error
            ? err.message
            : "Cupid dropped the call. Try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [profile]
  );

  const applyPreferences = useCallback(
    (nextPrefs: LovePreferences, forceRefresh = false) => {
      void persistLovePrefsToAccount(nextPrefs);
      if (forceRefresh) {
        clearLoveLifeCache();
        forceRerollNextRef.current = true;
      }
      setLovePrefs({ ...nextPrefs });
    },
    [persistLovePrefsToAccount]
  );

  const handleGenderChange = (value: string) => {
    soundEngine.playMysticalClick("bubble");
    setGenderSelect(value);
    if (value !== "Custom") {
      applyPreferences({
        ...lovePrefs,
        genderIdentity: value,
      });
    }
  };

  const handleOrientationChange = (value: string) => {
    soundEngine.playMysticalClick("bubble");
    setOrientationSelect(value);
    if (value !== "Custom") {
      applyPreferences({
        ...lovePrefs,
        sexualOrientation: value,
      });
    }
  };

  const handleSaveCustomPrefs = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedGender =
      genderSelect === "Custom"
        ? customGender.trim() || "Prefer not to say"
        : genderSelect;
    const resolvedOrientation =
      orientationSelect === "Custom"
        ? customOrientation.trim() || "Questioning / Open"
        : orientationSelect;

    applyPreferences(
      {
        genderIdentity: resolvedGender,
        sexualOrientation: resolvedOrientation,
      },
      true
    );
  };

  const handleReroll = useCallback(() => {
    soundEngine.playSlotReroll();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void loadLove(lovePrefs, true, controller);
  }, [loadLove, lovePrefs]);

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    const isReroll = forceRerollNextRef.current;
    forceRerollNextRef.current = false;
    void loadLove(lovePrefs, isReroll, controller);

    return () => {
      controller.abort();
    };
  }, [loadLove, lovePrefs, cacheVersion]);

  const match = entry?.love.romantic_match ?? null;
  const matchInitials = match
    ? match.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "♥";

  const showCustomSubmit =
    genderSelect === "Custom" || orientationSelect === "Custom";

  return (
    <section
      aria-label="Daily Love Life Forecast"
      className="space-y-6 lg:space-y-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <HeartPixelIcon
              size={22}
              color="#ff4fd8"
              className="animate-heart-float"
            />
            <span className="font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wider text-accent-pink">
              {shortDate} ✦ VENUS &amp; MOON TRANSITS
            </span>
          </div>
          <h2 className="font-display text-[24px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight text-ink leading-[1.1] text-balance">
            Love Life &amp; Daily Match
          </h2>
        </div>

        <button
          id="refresh-love-btn"
          type="button"
          data-sfx="custom"
          onClick={handleReroll}
          disabled={isLoading}
          className="pixel-btn-pink inline-flex min-h-[44px] items-center gap-2 rounded-xl py-2.5 sm:py-3 px-4 sm:px-5 font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw
            className={`h-4 w-4 stroke-[2.5] ${
              isLoading ? "animate-spin" : ""
            }`}
          />
          <span>New Read</span>
        </button>
      </div>

      {/* Inclusive Gender Identity & Sexual Orientation Selector */}
      <form
        onSubmit={handleSaveCustomPrefs}
        aria-label="Romantic identity and orientation preferences"
        className="rounded-[26px] glass-card border-[#be185d]/25 dark:border-[#ff4fd8]/30 p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-accent-pink" />
            <span className="font-arcade text-[11px] sm:text-xs font-bold uppercase tracking-wider text-accent-yellow">
              MATCH PREFERENCES (INCLUSIVE &amp; PERSONALIZED)
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-xs font-bold text-ink-muted">
            Tailors today&apos;s real/fictional match
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="block space-y-1.5 min-w-0">
            <span className="block font-arcade text-[11px] font-bold uppercase text-accent-cyan">
              Your Gender Identity
            </span>
            <select
              id="love-gender-select"
              value={genderSelect}
              onChange={(e) => handleGenderChange(e.target.value)}
              className="pixel-input glass-select w-full min-h-[46px] rounded-2xl px-3.5 py-2.5 text-[14px] font-semibold text-ink cursor-pointer"
            >
              {GENDER_IDENTITY_OPTIONS.map((option) => (
                <option
                  key={option}
                  value={option}
                  className="bg-white text-[#171030] dark:bg-[#130b2e] dark:text-white"
                >
                  {option}
                </option>
              ))}
            </select>
            {genderSelect === "Custom" && (
              <input
                type="text"
                value={customGender}
                onChange={(e) => setCustomGender(e.target.value)}
                placeholder="Self-describe your gender..."
                maxLength={60}
                className="pixel-input mt-1.5 w-full min-h-[46px] rounded-2xl px-3.5 py-2.5 text-[14px] font-medium text-ink placeholder:text-ink-faint"
              />
            )}
          </label>

          <label className="block space-y-1.5 min-w-0">
            <span className="block font-arcade text-[11px] font-bold uppercase text-accent-pink">
              Sexual / Romantic Orientation
            </span>
            <select
              id="love-orientation-select"
              value={orientationSelect}
              onChange={(e) => handleOrientationChange(e.target.value)}
              className="pixel-input glass-select w-full min-h-[46px] rounded-2xl px-3.5 py-2.5 text-[14px] font-semibold text-ink cursor-pointer"
            >
              {SEXUAL_ORIENTATION_OPTIONS.map((option) => (
                <option
                  key={option}
                  value={option}
                  className="bg-white text-[#171030] dark:bg-[#130b2e] dark:text-white"
                >
                  {option}
                </option>
              ))}
            </select>
            {orientationSelect === "Custom" && (
              <input
                type="text"
                value={customOrientation}
                onChange={(e) => setCustomOrientation(e.target.value)}
                placeholder="Self-describe your orientation..."
                maxLength={60}
                className="pixel-input mt-1.5 w-full min-h-[46px] rounded-2xl px-3.5 py-2.5 text-[14px] font-medium text-ink placeholder:text-ink-faint"
              />
            )}
          </label>
        </div>

        {showCustomSubmit && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="pixel-btn-lime min-h-[44px] rounded-xl px-5 py-2.5 font-arcade text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
            >
              Save &amp; Update Match
            </button>
          </div>
        )}
      </form>

      {isLoading ? (
        <CosmicOrbitLoader
          message={LOVE_LOADING_MESSAGES[loadingMsgIdx]}
          accentColor="#ff4fd8"
          subtext="Scanning Venus, Moon & Mars chemistry for your chart..."
        />
      ) : error ? (
        <div
          role="alert"
          className="min-h-[320px] rounded-[28px] pixel-panel p-8 flex flex-col items-center justify-center text-center space-y-4 animate-pop-in"
        >
          <p className="text-[16px] font-bold text-accent-rose max-w-md">
            {error}
          </p>
          <button
            type="button"
            onClick={handleReroll}
            className="pixel-btn-pink inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-arcade text-xs font-bold uppercase cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.5]" />
            <span>Try Again</span>
          </button>
        </div>
      ) : entry ? (
        <article className="space-y-6">
          {/* Today's Real or Fictional Romantic Match Spotlight */}
          {match && (
            <div className="animate-stagger-1 rounded-[28px] overflow-hidden glass-card border-[#a16207]/30 dark:border-[#ffe45e]/35 grid grid-cols-1 md:grid-cols-12 items-stretch holo-sheen">
              <div className="md:col-span-4 relative bg-black/15 dark:bg-black/30 min-h-[260px] flex items-center justify-center overflow-hidden border-b md:border-b-0 md:border-r border-edge">
                {match.imageUrl && !matchImgFailed ? (
                  <img
                    src={match.imageUrl}
                    alt={match.name}
                    referrerPolicy="no-referrer"
                    onError={() => setMatchImgFailed(true)}
                    className="h-full w-full max-h-[360px] md:max-h-none object-cover object-top block transition-transform duration-500 hover:scale-[1.03]"
                  />
                ) : (
                  <div className="h-full w-full min-h-[260px] flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#fae8ff] via-[#f3e8ff] to-[#e0f2fe] dark:from-[#35134f]/60 dark:via-[#1b0d3b]/60 dark:to-[#0d0821]/60 p-8 text-center">
                    <div className="flex h-24 w-24 items-center justify-center rounded-3xl glass-sub border-[#be185d]/45 dark:border-[#ff4fd8]/55 font-display text-[34px] font-extrabold text-accent-yellow">
                      {matchInitials}
                    </div>
                    <span className="font-arcade text-xs uppercase text-accent-cyan">
                      {match.origin}
                    </span>
                  </div>
                )}

                <span className="absolute top-3.5 left-3.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/25 px-3 py-1 font-arcade text-[10.5px] font-bold uppercase text-white">
                  {match.entity_type === "FICTIONAL"
                    ? "Fictional Crush"
                    : "Real Match"}
                </span>
              </div>

              <div className="md:col-span-8 p-5 sm:p-8 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-yellow">
                      ♥ TODAY&apos;S ROMANTIC MATCH
                    </span>
                    <span className="font-mono text-sm font-bold text-accent-lime tabular-nums">
                      {match.compatibility_percent}% CHEMISTRY
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-[24px] sm:text-[32px] font-extrabold text-ink leading-tight">
                      {match.name}
                    </h3>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent-cyan">
                      <Sparkles className="h-4 w-4 shrink-0 text-accent-pink" />
                      <span>{match.origin}</span>
                    </p>
                  </div>

                  <p className="text-[15.5px] sm:text-[17px] font-medium text-ink-2 leading-relaxed">
                    {match.why_you_click}
                  </p>
                </div>

                <div className="rounded-2xl glass-tint-pink px-4 sm:px-5 py-3.5">
                  <span className="block font-arcade text-[11px] font-bold uppercase tracking-wider text-accent-pink">
                    ✦ IDEAL DATE VIBE
                  </span>
                  <p className="mt-1 text-[14.5px] sm:text-[15px] font-semibold text-ink leading-snug">
                    {match.date_vibe}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Balanced 2-Column Split: Hero Love Quote + Grounded Advice */}
          <div className="animate-stagger-2 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
            <div className="lg:col-span-7 relative overflow-hidden rounded-[28px] glass-tint-pink p-5 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-pink">
                    ♥ {entry.love.headline}
                  </span>
                  <div className="flex items-center gap-2">
                    {entry.love.transit_note && (
                      <span className="font-mono text-xs font-bold text-accent-cyan">
                        {entry.love.transit_note}
                      </span>
                    )}
                    <HeartPixelIcon
                      size={16}
                      color="#ff4fd8"
                      className="animate-heart-float shrink-0"
                    />
                  </div>
                </div>

                <blockquote className="font-display text-[22px] sm:text-[28px] lg:text-[31px] font-extrabold tracking-tight text-ink leading-[1.2] text-balance">
                  “{entry.love.love_quote}”
                </blockquote>
              </div>

              <p className="pt-3 border-t border-edge font-mono text-xs font-bold text-accent-pink">
                For {profile.sunSign} Sun · {profile.moonSign} Moon ·{" "}
                {profile.risingSign} Rising
              </p>
            </div>

            <div className="lg:col-span-5 rounded-[28px] glass-card border-[#0369a1]/25 dark:border-[#38f9ff]/30 p-5 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <span className="block font-arcade text-xs font-bold uppercase tracking-wider text-accent-cyan">
                  ✦ ACTUAL LOVE ADVICE
                </span>
                <p className="text-[15.5px] sm:text-[17px] font-medium text-ink-2 leading-[1.68]">
                  {entry.love.real_advice}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-4 border-t border-edge">
                <div className="min-w-0 rounded-2xl glass-tint-yellow p-3 sm:p-3.5">
                  <span className="block font-arcade text-[10px] sm:text-[10.5px] font-bold uppercase text-accent-yellow truncate">
                    ★ BEST MATCH
                  </span>
                  <span className="block mt-1 font-display text-[14.5px] min-[390px]:text-[16px] sm:text-[18px] font-extrabold text-ink truncate">
                    {ZODIAC_SYMBOLS[entry.love.match_sign]}{" "}
                    {entry.love.match_sign}
                  </span>
                </div>
                <div className="min-w-0 rounded-2xl glass-tint-violet p-3 sm:p-3.5">
                  <span className="block font-arcade text-[10px] sm:text-[10.5px] font-bold uppercase text-accent-violet truncate">
                    ☠ DODGE TODAY
                  </span>
                  <span className="block mt-1 font-display text-[14.5px] min-[390px]:text-[16px] sm:text-[18px] font-extrabold text-ink truncate">
                    {ZODIAC_SYMBOLS[entry.love.avoid_sign]}{" "}
                    {entry.love.avoid_sign}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Flags Row */}
          <div className="animate-stagger-3 grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            <div className="rounded-3xl glass-tint-lime p-5 sm:p-6 pixel-card-hover">
              <span className="block font-arcade text-xs font-bold uppercase tracking-wider text-accent-lime">
                ✓ GREEN FLAG TO CHASE
              </span>
              <p className="mt-3 text-[15.5px] font-semibold text-ink leading-relaxed">
                {entry.love.green_flag}
              </p>
            </div>

            <div className="rounded-3xl glass-tint-red p-5 sm:p-6 pixel-card-hover">
              <span className="block font-arcade text-xs font-bold uppercase tracking-wider text-accent-rose">
                ✕ RED FLAG TO BLOCK
              </span>
              <p className="mt-3 text-[15.5px] font-semibold text-ink leading-relaxed">
                {entry.love.red_flag}
              </p>
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}
