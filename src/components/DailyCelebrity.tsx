import { useCallback, useEffect, useRef, useState } from "react";
import { Globe, RefreshCw, Sparkles } from "lucide-react";
import { CELEBRITY_LOADING_MESSAGES } from "../data/constants";
import { fetchDailyCelebrity } from "../lib/api";
import { soundEngine } from "../lib/sound";
import {
  getCachedDailyCelebrity,
  getChartSignature,
  getTodayFormatted,
  getTodayKey,
  saveCachedDailyCelebrity,
} from "../lib/storage";
import type { CachedDailyCelebrity, UserProfile } from "../types";
import {
  CosmicOrbitLoader,
  CrownPixelIcon,
  SparklePixelIcon,
} from "./PixelArt";

interface DailyCelebrityProps {
  profile: UserProfile;
  cacheVersion: number;
}

export function DailyCelebrity({ profile, cacheVersion }: DailyCelebrityProps) {
  const [entry, setEntry] = useState<CachedDailyCelebrity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [shortDate] = useState(() =>
    new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(new Date())
  );

  const abortRef = useRef<AbortController | null>(null);
  const lastNameRef = useRef<string>("");

  useEffect(() => {
    if (!isLoading) return;
    const id = window.setInterval(() => {
      setLoadingMsgIdx(
        (prev) => (prev + 1) % CELEBRITY_LOADING_MESSAGES.length
      );
    }, 1200);
    return () => window.clearInterval(id);
  }, [isLoading]);

  const loadCelebrity = useCallback(
    async (
      isReroll: boolean,
      excludeName: string,
      controller: AbortController
    ) => {
      const dateKey = getTodayKey();
      const chartSignature = getChartSignature(profile);

      setError(null);
      setImgFailed(false);

      if (!isReroll) {
        const cached = getCachedDailyCelebrity(dateKey, chartSignature);
        if (cached) {
          setEntry(cached);
          lastNameRef.current = cached.celebrity.name;
          setIsLoading(false);
          return;
        }
      }

      setLoadingMsgIdx(0);
      setIsLoading(true);

      try {
        const celebrity = await fetchDailyCelebrity({
          profile,
          todayFormatted: getTodayFormatted(),
          todayKey: dateKey,
          isReroll,
          excludeName,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const nextEntry: CachedDailyCelebrity = {
          dateKey,
          chartSignature,
          celebrity,
          generatedAt: Date.now(),
        };
        saveCachedDailyCelebrity(nextEntry);
        lastNameRef.current = celebrity.name;
        setEntry(nextEntry);
        soundEngine.playTaDaFanfare();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        soundEngine.playBonk();
        setError(
          err instanceof Error
            ? err.message
            : "History and fiction refused to pick your twin today. Try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [profile]
  );

  const handleReroll = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void loadCelebrity(true, lastNameRef.current, controller);
  }, [loadCelebrity]);

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    const timer = window.setTimeout(() => {
      void loadCelebrity(false, "", controller);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadCelebrity, cacheVersion]);

  const initials = entry
    ? entry.celebrity.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "??";

  const isFictional = entry?.celebrity.entity_type === "FICTIONAL";

  return (
    <section
      aria-label="Celebrity or Fictional Icon of the Day"
      className="space-y-6 lg:space-y-7"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <CrownPixelIcon size={22} className="animate-float-bouncy" />
          <span className="font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wider text-[#ffe45e]">
            {shortDate} ✦ REAL OR FICTIONAL MATCH
          </span>
        </div>
        <h2 className="font-display text-[24px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight text-white leading-[1.1] text-balance">
          Icon Twin of the Day
        </h2>
      </div>

      {isLoading ? (
        <CosmicOrbitLoader
          message={CELEBRITY_LOADING_MESSAGES[loadingMsgIdx]}
          accentColor="#ff9f1c"
          subtext="Scanning global history, pop culture & fiction for your cosmic match..."
        />
      ) : error ? (
        <div
          role="alert"
          className="min-h-[320px] rounded-3xl pixel-panel p-8 flex flex-col items-center justify-center text-center space-y-4 animate-pop-in"
        >
          <p className="text-[16px] font-bold text-[#ffb4c4] max-w-md">
            {error}
          </p>
          <button
            type="button"
            onClick={handleReroll}
            className="pixel-btn-yellow inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-arcade text-xs font-bold uppercase cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.5]" />
            <span>Try Again</span>
          </button>
        </div>
      ) : entry ? (
        <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Liquid Glass Portrait & Vibe Match Card */}
          <div className="lg:col-span-5 animate-stagger-1">
            <div className="h-full relative overflow-hidden rounded-[28px] glass-card border-[#ff4fd8]/35 holo-sheen pixel-card-hover flex flex-col">
              <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 bg-white/[0.05] border-b border-white/12">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 font-arcade text-[11px] sm:text-xs font-bold uppercase">
                  <span
                    className={`shrink-0 ${
                      isFictional ? "text-[#ff7be2]" : "text-[#38f9ff]"
                    }`}
                  >
                    {isFictional ? "Fictional" : "Real"}
                  </span>
                  <span className="text-white/30 shrink-0">·</span>
                  <span className="text-[#c8ff2e] truncate">
                    {entry.celebrity.category}
                  </span>
                </div>
                <span className="font-mono text-[11px] sm:text-[13px] font-bold text-[#ffe45e] tabular-nums shrink-0 whitespace-nowrap">
                  {entry.celebrity.vibe_match_percent}% MATCH
                </span>
              </div>

              <div className="aspect-[4/4] w-full flex-1 overflow-hidden bg-black/30 relative">
                {entry.celebrity.imageUrl && !imgFailed ? (
                  <img
                    src={entry.celebrity.imageUrl}
                    alt={entry.celebrity.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover object-top block transition-transform duration-500 hover:scale-[1.03]"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#291554]/60 via-[#170d36]/60 to-[#0d0821]/60 p-8 text-center">
                    <div className="flex h-28 w-28 items-center justify-center rounded-3xl glass-sub border-[#ffe45e]/55 font-display text-[40px] font-extrabold text-[#ffe45e]">
                      {initials}
                    </div>
                    <span className="font-arcade text-xs uppercase text-[#38f9ff]">
                      {entry.celebrity.country_or_era}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-5 bg-white/[0.06] border-t border-white/12 space-y-1">
                <h3 className="font-display text-[22px] sm:text-[26px] font-extrabold text-white leading-tight">
                  {entry.celebrity.name}
                </h3>
                <p className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#38f9ff]">
                  {isFictional ? (
                    <Sparkles className="h-4 w-4 shrink-0 text-[#ff7be2]" />
                  ) : (
                    <Globe className="h-4 w-4 shrink-0" />
                  )}
                  <span>{entry.celebrity.country_or_era}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Match Breakdown + Motto + Practical Advice */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            <div className="animate-stagger-2 flex-1 rounded-[28px] glass-card border-[#ffe45e]/30 p-5 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-xs font-bold uppercase tracking-wider text-[#ff7be2]">
                    ✦{" "}
                    {isFictional
                      ? "TODAY'S FICTIONAL TWIN"
                      : "TODAY'S SPIRIT TWIN"}
                  </span>
                  <SparklePixelIcon
                    size={16}
                    color="#ffe45e"
                    className="shrink-0 animate-pixel-twinkle"
                  />
                </div>

                <blockquote className="font-display text-[23px] sm:text-[30px] lg:text-[34px] font-extrabold text-white leading-[1.18] text-balance">
                  “{entry.celebrity.iconic_energy_quote}”
                </blockquote>
              </div>

              <p className="text-[15.5px] sm:text-[17px] font-medium text-[#eee7ff] leading-[1.68] pt-4 border-t border-white/12">
                {entry.celebrity.why_they_match}
              </p>
            </div>

            <div className="animate-stagger-3 rounded-[28px] glass-tint-lime p-5 sm:p-7 space-y-2.5 pixel-card-hover">
              <span className="block font-arcade text-xs font-bold uppercase tracking-wider text-[#c8ff2e]">
                ✓ REAL-WORLD TAKEAWAY
              </span>
              <p className="text-[15.5px] sm:text-[17px] font-semibold text-[#f6ffe8] leading-relaxed">
                {entry.celebrity.practical_takeaway}
              </p>
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}
