import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { MOOD_BADGES, ROAST_LOADING_MESSAGES } from "../data/constants";
import { fetchDailyRoast, fetchGifFallback } from "../lib/api";
import { soundEngine } from "../lib/sound";
import {
  getCachedRoast,
  getChartSignature,
  getTodayFormatted,
  getTodayKey,
  saveCachedRoast,
} from "../lib/storage";
import type { CachedRoast, UserProfile } from "../types";
import {
  CosmicOrbitLoader,
  FlamePixelIcon,
  SparklePixelIcon,
} from "./PixelArt";

function getMoodBadgeForQuery(query: string) {
  let hash = 0;
  for (let i = 0; i < query.length; i += 1) {
    hash = (hash * 31 + query.charCodeAt(i)) | 0;
  }
  return MOOD_BADGES[Math.abs(hash) % MOOD_BADGES.length];
}

function getAlignmentMeta(score?: number): {
  label: string;
  badgeClass: string;
  scoreClass: string;
} {
  const val = typeof score === "number" ? score : 58;
  if (val >= 68) {
    return {
      label: "FAVORABLE TRANSITS",
      badgeClass: "bg-[#c8ff2e] text-[#0b071c]",
      scoreClass: "text-accent-lime border-[#4d9900]/60 dark:border-[#c8ff2e]/60",
    };
  }
  if (val >= 46) {
    return {
      label: "MIXED SKY WEATHER",
      badgeClass: "bg-[#38f9ff] text-[#0b071c]",
      scoreClass: "text-accent-cyan border-[#0369a1]/60 dark:border-[#38f9ff]/60",
    };
  }
  return {
    label: "SPICY TRANSITS",
    badgeClass: "bg-[#ff2a55] text-white",
    scoreClass: "text-accent-pink border-[#be185d]/60 dark:border-[#ff4fd8]/60",
  };
}

interface DailyRoastProps {
  profile: UserProfile;
  cacheVersion: number;
}

export function DailyRoast({ profile, cacheVersion }: DailyRoastProps) {
  const [entry, setEntry] = useState<CachedRoast | null>(() =>
    getCachedRoast(getTodayKey(), getChartSignature(profile))
  );
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(() =>
    Boolean(getCachedRoast(getTodayKey(), getChartSignature(profile)))
  );
  const [gifFailed, setGifFailed] = useState(false);
  const [retriedGif, setRetriedGif] = useState(false);
  const [shortDate] = useState(() =>
    new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(new Date())
  );

  const abortRef = useRef<AbortController | null>(null);
  const gifAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      gifAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!isLoading) return;
    const id = window.setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % ROAST_LOADING_MESSAGES.length);
    }, 1200);
    return () => window.clearInterval(id);
  }, [isLoading]);

  const hydrateMissingGif = useCallback(
    async (target: CachedRoast, signal: AbortSignal): Promise<boolean> => {
      try {
        const res = await fetchGifFallback({
          query: target.roast.gif_search_query,
          signal,
        });
        if (signal.aborted || !res.gifUrl) return false;
        const updated: CachedRoast = {
          ...target,
          gifUrl: res.gifUrl,
          gifTitle: res.gifTitle,
        };
        saveCachedRoast(updated);
        setEntry((prev) =>
          prev && prev.generatedAt === target.generatedAt ? updated : prev
        );
        setGifFailed(false);
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const loadRoast = useCallback(
    async (isReroll: boolean, controller: AbortController) => {
      const dateKey = getTodayKey();
      const chartSignature = getChartSignature(profile);

      setError(null);
      setGifFailed(false);
      setRetriedGif(false);

      if (!isReroll) {
        const cached = getCachedRoast(dateKey, chartSignature);
        if (cached) {
          setEntry(cached);
          setIsFromCache(true);
          setIsLoading(false);
          if (!cached.gifUrl) {
            void hydrateMissingGif(cached, controller.signal);
          }
          return;
        }
      }

      setLoadingMsgIdx(0);
      setIsLoading(true);
      setIsFromCache(false);

      try {
        const result = await fetchDailyRoast({
          profile,
          todayFormatted: getTodayFormatted(),
          todayKey: dateKey,
          isReroll,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const nextEntry: CachedRoast = {
          dateKey,
          chartSignature,
          roast: result.roast,
          gifUrl: result.gifUrl,
          gifTitle: result.gifTitle,
          generatedAt: Date.now(),
        };
        saveCachedRoast(nextEntry);
        setEntry(nextEntry);
        setIsFromCache(false);

        const score =
          typeof result.roast.alignment_score === "number"
            ? result.roast.alignment_score
            : 58;
        soundEngine.playRoastDrop(
          score >= 68 ? "good" : score < 46 ? "spicy" : "mixed"
        );

        if (!nextEntry.gifUrl) {
          void hydrateMissingGif(nextEntry, controller.signal);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        soundEngine.playBonk();
        setError(
          err instanceof Error
            ? err.message
            : "Something cosmic went sideways. Try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [profile, hydrateMissingGif]
  );

  const handleReroll = useCallback(() => {
    soundEngine.playSlotReroll();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void loadRoast(true, controller);
  }, [loadRoast]);

  const handleGifError = useCallback(() => {
    if (!entry || retriedGif) {
      setGifFailed(true);
      return;
    }
    setRetriedGif(true);
    gifAbortRef.current?.abort();
    const controller = new AbortController();
    gifAbortRef.current = controller;
    void hydrateMissingGif(entry, controller.signal).then((hydrated) => {
      if (!controller.signal.aborted && !hydrated) {
        setGifFailed(true);
      }
    });
  }, [entry, retriedGif, hydrateMissingGif]);

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    void loadRoast(false, controller);

    return () => {
      controller.abort();
    };
  }, [loadRoast, cacheVersion]);

  const moodBadge = entry
    ? getMoodBadgeForQuery(entry.roast.gif_search_query)
    : null;
  const alignment = getAlignmentMeta(entry?.roast.alignment_score);

  return (
    <section aria-label="Daily Roast & Live Horoscope" className="space-y-6 lg:space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FlamePixelIcon size={22} className="animate-float-bouncy" />
            <span className="font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wider text-accent-lime">
              {shortDate} ✦ REAL-TIME TRANSITS
            </span>
          </div>
          <h2 className="font-display text-[24px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight text-ink leading-[1.1] text-balance">
            Your Unfiltered Daily Horoscope
          </h2>
        </div>

        <button
          id="roast-me-again-btn"
          type="button"
          data-sfx="custom"
          onClick={handleReroll}
          disabled={isLoading}
          className="pixel-btn-lime inline-flex min-h-[44px] items-center gap-2 rounded-xl py-2.5 sm:py-3 px-4 sm:px-5 font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw
            className={`h-4 w-4 stroke-[2.5] ${
              isLoading ? "animate-spin" : ""
            }`}
          />
          <span>New Read</span>
        </button>
      </div>

      {isLoading ? (
        <CosmicOrbitLoader
          message={ROAST_LOADING_MESSAGES[loadingMsgIdx]}
          accentColor="#c8ff2e"
          subtext="Checking live transits against your exact Sun, Moon & Rising..."
        />
      ) : error ? (
        <div
          role="alert"
          className="min-h-[320px] rounded-3xl pixel-panel p-8 flex flex-col items-center justify-center text-center space-y-4 animate-pop-in"
        >
          <p className="text-[16px] font-bold text-accent-rose max-w-md leading-relaxed">
            {error}
          </p>
          <button
            type="button"
            onClick={handleReroll}
            className="pixel-btn-lime inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-arcade text-xs font-bold uppercase cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.5]" />
            <span>Try Again</span>
          </button>
        </div>
      ) : entry ? (
        <article className="space-y-6">
          {/* Live Planetary Transit Weather Strip */}
          {entry.roast.transit_summary && (
            <div className="animate-stagger-1 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded-2xl glass-card px-4 sm:px-5 py-3.5">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                <SparklePixelIcon
                  size={15}
                  color="#38f9ff"
                  className="shrink-0 mt-0.5 sm:mt-0 animate-pixel-twinkle"
                />
                <span className="font-mono text-xs sm:text-[13px] font-bold text-ink-2 line-clamp-2 sm:truncate leading-snug">
                  {entry.roast.transit_summary}
                </span>
              </div>
              {typeof entry.roast.alignment_score === "number" && (
                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:block w-28 h-2.5 rounded-full bg-surface-chip border border-edge overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#ff4fd8] via-[#ffe45e] to-[#c8ff2e] meter-shimmer transition-all duration-700"
                      style={{ width: `${entry.roast.alignment_score}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      alignment.scoreClass.split(" ")[0]
                    }`}
                  >
                    {entry.roast.alignment_score}% ALIGNMENT
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top Split: Equal-Height Hero Roast + Reaction GIF Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
            <div className="lg:col-span-7 animate-stagger-2">
              <div className="h-full rounded-[28px] glass-card p-5 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span
                      className={`font-arcade uppercase tracking-wider ${
                        (entry.roast.alignment_score ?? 58) >= 68
                          ? "text-accent-lime"
                          : (entry.roast.alignment_score ?? 58) >= 46
                            ? "text-accent-cyan"
                            : "text-accent-rose"
                      }`}
                    >
                      ✦ {alignment.label}
                    </span>
                    <span className="font-mono text-xs font-bold text-ink-muted uppercase">
                      {isFromCache ? "Today's Read" : "Live Transit Read"}
                    </span>
                  </div>

                  <h3 className="font-display text-[23px] sm:text-[32px] lg:text-[36px] font-extrabold tracking-tight text-ink leading-[1.14] text-balance">
                    {entry.roast.headline}
                  </h3>

                  <p className="text-[15.5px] sm:text-[17.5px] font-medium text-ink-2 leading-[1.68]">
                    {entry.roast.roast}
                  </p>
                </div>

                <div className="pt-4 border-t border-edge flex items-center justify-between gap-2 text-xs font-mono text-ink-muted">
                  <span>
                    Tailored for {profile.sunSign} Sun · {profile.moonSign} Moon ·{" "}
                    {profile.risingSign} Rising
                  </span>
                  <SparklePixelIcon
                    size={14}
                    color="#c8ff2e"
                    className="shrink-0 animate-pixel-twinkle"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 animate-stagger-3">
              {entry.gifUrl && !gifFailed ? (
                <div className="h-full overflow-hidden rounded-[28px] glass-card border-[#0369a1]/30 dark:border-[#38f9ff]/40 flex flex-col">
                  <div className="relative flex-1 min-h-[260px] lg:min-h-[320px] bg-black/15 dark:bg-black/35 overflow-hidden">
                    <img
                      src={entry.gifUrl}
                      alt={entry.gifTitle || entry.roast.gif_search_query}
                      referrerPolicy="no-referrer"
                      onError={handleGifError}
                      className="w-full h-full object-cover block transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex items-center justify-between px-5 py-3.5 bg-surface-chip border-t border-edge text-xs font-mono font-bold text-accent-cyan">
                    <span className="truncate">
                      vibe: “{entry.roast.gif_search_query}”
                    </span>
                    <span className="shrink-0 text-accent-lime ml-2">GIPHY</span>
                  </div>
                </div>
              ) : (
                moodBadge && (
                  <div className="h-full flex flex-col items-center justify-center gap-4 rounded-[28px] glass-tint-cyan p-8 text-center min-h-[260px]">
                    <span
                      aria-hidden="true"
                      className="flex h-20 w-20 items-center justify-center rounded-2xl glass-sub border-[#a16207]/45 dark:border-[#ffe45e]/55 text-[38px] animate-float-bouncy"
                    >
                      {moodBadge.emoji}
                    </span>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="font-display text-[18px] font-extrabold text-ink">
                          {moodBadge.label}
                        </span>
                        <SparklePixelIcon size={13} color="#c8ff2e" />
                      </div>
                      <p className="text-xs font-mono font-bold text-accent-cyan">
                        mood: “{entry.roast.gif_search_query}”
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Full-Width Uniform 4-Card Row: Liquid Tinted Glass Balance & Advice */}
          <div className="animate-stagger-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5 items-stretch">
            <div className="rounded-3xl glass-tint-cyan p-5 sm:p-6 flex flex-col gap-3 pixel-card-hover">
              <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-cyan">
                ★ COSMIC WIN TODAY
              </span>
              <p className="text-[15px] font-semibold text-ink leading-relaxed">
                {entry.roast.cosmic_win}
              </p>
            </div>

            <div className="rounded-3xl glass-tint-yellow p-5 sm:p-6 flex flex-col gap-3 pixel-card-hover">
              <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-yellow">
                ⚠ REAL WATCH-OUT
              </span>
              <p className="text-[15px] font-semibold text-ink leading-relaxed">
                {entry.roast.cosmic_watchout}
              </p>
            </div>

            <div className="rounded-3xl glass-tint-lime p-5 sm:p-6 flex flex-col gap-3 pixel-card-hover">
              <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-lime">
                ✓ REAL ADVICE: DO
              </span>
              <p className="text-[15px] font-semibold text-ink leading-relaxed">
                {entry.roast.do_quest}
              </p>
            </div>

            <div className="rounded-3xl glass-tint-pink p-5 sm:p-6 flex flex-col gap-3 pixel-card-hover">
              <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-pink">
                ✕ REAL ADVICE: DON&apos;T
              </span>
              <p className="text-[15px] font-semibold text-ink leading-relaxed">
                {entry.roast.dont_quest}
              </p>
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}
