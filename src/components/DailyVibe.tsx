import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  VIBE_ART_MAP,
  VIBE_LOADING_MESSAGES,
  ZODIAC_SYMBOLS,
} from "../data/constants";
import { fetchDailyVibe } from "../lib/api";
import { soundEngine } from "../lib/sound";
import {
  getCachedDailyVibe,
  getChartSignature,
  getTodayFormatted,
  getTodayKey,
  saveCachedDailyVibe,
} from "../lib/storage";
import type { CachedDailyVibe, UserProfile } from "../types";
import {
  CosmicOrbitLoader,
  SparklePixelIcon,
  TarotCardPixelIcon,
} from "./PixelArt";

const ROMAN_ARCANA = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
  "XIII",
  "XIV",
  "XV",
  "XVI",
  "XVII",
  "XVIII",
  "XIX",
  "XX",
  "XXI",
  "XXII",
];

function getArcanaNumeral(seedText: string): string {
  let h = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    h = (h * 31 + seedText.charCodeAt(i)) | 0;
  }
  return ROMAN_ARCANA[Math.abs(h) % ROMAN_ARCANA.length];
}

interface DailyVibeProps {
  profile: UserProfile;
  cacheVersion: number;
}

export function DailyVibe({ profile, cacheVersion }: DailyVibeProps) {
  const [entry, setEntry] = useState<CachedDailyVibe | null>(() =>
    getCachedDailyVibe(getTodayKey(), getChartSignature(profile))
  );
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [shortDate] = useState(() =>
    new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    }).format(new Date())
  );

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isLoading) return;
    const id = window.setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % VIBE_LOADING_MESSAGES.length);
    }, 1200);
    return () => window.clearInterval(id);
  }, [isLoading]);

  const loadVibe = useCallback(
    async (controller: AbortController) => {
      const dateKey = getTodayKey();
      const chartSignature = getChartSignature(profile);

      setError(null);
      setImgFailed(false);

      const cached = getCachedDailyVibe(dateKey, chartSignature);
      if (cached) {
        setEntry(cached);
        setIsLoading(false);
        return;
      }

      setLoadingMsgIdx(0);
      setIsLoading(true);

      try {
        const vibe = await fetchDailyVibe({
          profile,
          todayFormatted: getTodayFormatted(),
          todayKey: dateKey,
          isReroll: false,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const nextEntry: CachedDailyVibe = {
          dateKey,
          chartSignature,
          vibe,
          generatedAt: Date.now(),
        };
        saveCachedDailyVibe(nextEntry);
        setEntry(nextEntry);
        soundEngine.playCardFlipReveal();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        soundEngine.playBonk();
        setError(
          err instanceof Error
            ? err.message
            : "Could not draw today's card. Try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [profile]
  );

  const handleRetryOnError = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void loadVibe(controller);
  }, [loadVibe]);

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    void loadVibe(controller);

    return () => {
      controller.abort();
    };
  }, [loadVibe, cacheVersion]);

  const art = entry
    ? VIBE_ART_MAP[entry.vibe.art_key] ?? VIBE_ART_MAP.wizard_desk
    : null;
  const arcana = entry
    ? getArcanaNumeral(`${entry.chartSignature}|${entry.dateKey}`)
    : "I";

  return (
    <section
      aria-label="Daily Quote and Image Card"
      className="space-y-6 lg:space-y-7"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <TarotCardPixelIcon size={22} className="animate-float-bouncy" />
          <span className="font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wider text-accent-yellow">
            {shortDate} ✦ DAILY DAY CARD
          </span>
        </div>
        <h2 className="font-display text-[24px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight text-ink leading-[1.1] text-balance">
          Today in One Quote &amp; Frame
        </h2>
      </div>

      {isLoading ? (
        <CosmicOrbitLoader
          message={VIBE_LOADING_MESSAGES[loadingMsgIdx]}
          accentColor="#ffe45e"
          subtext="Pulling your personalized daily arcana card..."
        />
      ) : error ? (
        <div
          role="alert"
          className="min-h-[320px] rounded-3xl pixel-panel p-8 flex flex-col items-center justify-center text-center space-y-4 animate-pop-in"
        >
          <p className="text-[16px] font-bold text-accent-rose max-w-md">
            {error}
          </p>
          <button
            type="button"
            onClick={handleRetryOnError}
            className="pixel-btn-yellow inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-arcade text-xs font-bold uppercase cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.5]" />
            <span>Try Again</span>
          </button>
        </div>
      ) : entry && art ? (
        <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Holographic Liquid Glass Artwork Card */}
          <div className="lg:col-span-6 animate-stagger-1">
            <div className="h-full relative overflow-hidden rounded-[28px] glass-card border-[#a16207]/30 dark:border-[#ffe45e]/35 holo-sheen pixel-card-hover flex flex-col">
              <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 bg-surface-chip border-b border-edge">
                <span className="font-arcade text-[11px] sm:text-[13px] font-bold text-accent-yellow uppercase truncate min-w-0">
                  ★ {entry.vibe.scene_tag || art.tag}
                </span>
                <span className="font-mono text-[11px] sm:text-xs font-bold text-accent-cyan shrink-0 whitespace-nowrap">
                  ARCANA {arcana} · {ZODIAC_SYMBOLS[profile.sunSign]}
                  {ZODIAC_SYMBOLS[profile.moonSign]}
                  {ZODIAC_SYMBOLS[profile.risingSign]}
                </span>
              </div>

              {!imgFailed ? (
                <div className="aspect-[4/3] w-full flex-1 overflow-hidden bg-black/15 dark:bg-black/30">
                  <img
                    src={art.src}
                    alt={art.alt}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover block transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <div className="aspect-[4/3] w-full flex-1 flex flex-col items-center justify-center gap-2 bg-surface-chip p-8 text-center">
                  <SparklePixelIcon size={32} color="#ffe45e" />
                  <span className="font-arcade text-base font-bold text-accent-yellow uppercase">
                    {entry.vibe.vibe_title}
                  </span>
                </div>
              )}

              <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-surface-chip border-t border-edge flex items-center justify-between gap-2">
                <span className="font-display text-[19px] sm:text-[22px] font-extrabold text-ink truncate">
                  {entry.vibe.vibe_title}
                </span>
                <SparklePixelIcon
                  size={17}
                  color={art.accent}
                  className="shrink-0 animate-pixel-twinkle"
                />
              </div>
            </div>
          </div>

          {/* Quote + Practical Summary + Objective Transit Alignment */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-5">
            <div className="animate-stagger-2 flex-1 rounded-[28px] glass-card border-[#a16207]/25 dark:border-[#ffe45e]/30 p-5 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-yellow">
                    ✦ QUOTE OF THE DAY
                  </span>
                  {entry.vibe.transit_note && (
                    <span className="font-mono text-xs font-bold text-accent-cyan">
                      {entry.vibe.transit_note}
                    </span>
                  )}
                </div>

                <blockquote className="font-display text-[23px] sm:text-[31px] lg:text-[34px] font-extrabold tracking-tight text-ink leading-[1.18] text-balance">
                  “{entry.vibe.quote}”
                </blockquote>
              </div>

              <p className="text-[15.5px] sm:text-[17px] font-medium text-ink-2 leading-[1.68] pt-4 border-t border-edge">
                {entry.vibe.summary}
              </p>
            </div>

            <div className="animate-stagger-3 grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
              <div className="rounded-3xl glass-tint-cyan p-5 sm:p-6 pixel-card-hover">
                <span className="block font-arcade text-xs font-bold uppercase tracking-wider text-accent-cyan">
                  ✦ TODAY&apos;S LUCKY CHARM
                </span>
                <p className="mt-2 font-display text-[19px] sm:text-[21px] font-extrabold text-ink leading-snug">
                  {entry.vibe.cursed_item}
                </p>
              </div>

              <div className="rounded-3xl glass-tint-lime p-5 sm:p-6 flex flex-col justify-between pixel-card-hover">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-lime truncate">
                    ⚡ {entry.vibe.vibe_meter_label || "COSMIC ALIGNMENT"}
                  </span>
                  <span className="font-mono text-base font-bold text-accent-yellow tabular-nums shrink-0">
                    {entry.vibe.chaos_score}%
                  </span>
                </div>
                <div className="mt-3 h-3.5 w-full rounded-full bg-surface-inset border border-edge p-0.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38f9ff] via-[#ff4fd8] to-[#c8ff2e] meter-shimmer transition-all duration-700"
                    style={{ width: `${entry.vibe.chaos_score}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}
