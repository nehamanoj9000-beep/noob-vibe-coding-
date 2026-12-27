import { useEffect, useRef, useState } from "react";
import {
  EIGHTBALL_LOADING_MESSAGES,
  EIGHTBALL_PLACEHOLDERS,
  EIGHTBALL_PROMPT_TIERS,
  EIGHTBALL_QUICK_PROMPTS,
} from "../data/constants";
import { fetchEightBallAnswer } from "../lib/api";
import { soundEngine } from "../lib/sound";
import type {
  EightBallHistoryItem,
  EightBallResult,
  EightBallVerdict,
  UserProfile,
} from "../types";
import { EightBallMiniIcon, EightBallPixelArt } from "./PixelArt";

const VERDICT_THEMES: Record<
  EightBallVerdict,
  {
    dropShadow: string;
    ringColor: string;
    labelClass: string;
    badgeClass: string;
    label: string;
    panelBorder: string;
  }
> = {
  YES: {
    dropShadow:
      "drop-shadow(0 0 18px rgba(57, 255, 20, 0.85)) drop-shadow(0 0 40px rgba(57, 255, 20, 0.45))",
    ringColor: "#39ff14",
    labelClass: "text-accent-lime",
    badgeClass: "bg-[#39ff14] text-[#0b071c] border-[#0b071c]",
    label: "YES ✦ GREENLIGHT",
    panelBorder: "border-[#4d9900] dark:border-[#39ff14]",
  },
  NO: {
    dropShadow:
      "drop-shadow(0 0 18px rgba(255, 42, 85, 0.9)) drop-shadow(0 0 40px rgba(255, 42, 85, 0.48))",
    ringColor: "#ff2a55",
    labelClass: "text-accent-rose",
    badgeClass: "bg-[#ff2a55] text-white border-[#0b071c]",
    label: "NO ✦ HARD VETO",
    panelBorder: "border-[#e11d48] dark:border-[#ff2a55]",
  },
  CHAOTIC_MAYBE: {
    dropShadow:
      "drop-shadow(0 0 18px rgba(192, 132, 252, 0.92)) drop-shadow(0 0 42px rgba(168, 85, 247, 0.52))",
    ringColor: "#c084fc",
    labelClass: "text-accent-violet",
    badgeClass: "bg-[#c084fc] text-[#0b071c] border-[#0b071c]",
    label: "CHAOTIC MAYBE ✦ ?!",
    panelBorder: "border-[#7c3aed] dark:border-[#c084fc]",
  },
};

interface CosmicEightBallProps {
  profile: UserProfile;
}

export function CosmicEightBall({ profile }: CosmicEightBallProps) {
  const [question, setQuestion] = useState("");
  const [askedQuestion, setAskedQuestion] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [result, setResult] = useState<EightBallResult | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [history, setHistory] = useState<EightBallHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [quickPrompts, setQuickPrompts] = useState<
    Array<{ text: string; tierIndex: number; gen: number }>
  >(() =>
    EIGHTBALL_QUICK_PROMPTS.map((text) => ({ text, tierIndex: 0, gen: 0 }))
  );
  const [escalationCount, setEscalationCount] = useState(0);

  const usedPromptsRef = useRef<Set<string>>(new Set(EIGHTBALL_QUICK_PROMPTS));
  const abortRef = useRef<AbortController | null>(null);

  const pickNextDiabolicalPrompt = (
    nextEscalation: number,
    activeTexts: Set<string>
  ): { text: string; tierIndex: number } => {
    const maxTier = EIGHTBALL_PROMPT_TIERS.length - 1;
    // Every single refresh climbs one tier higher in diabolical specificity
    const targetTier = Math.min(maxTier, nextEscalation);

    // Search starting at targetTier upward, then fallback to any unused prompt from highest tier down
    const searchOrder: number[] = [];
    for (let t = targetTier; t <= maxTier; t += 1) searchOrder.push(t);
    for (let t = targetTier - 1; t >= 1; t -= 1) searchOrder.push(t);

    for (const tierIdx of searchOrder) {
      const candidates = EIGHTBALL_PROMPT_TIERS[tierIdx].prompts.filter(
        (p) => !usedPromptsRef.current.has(p) && !activeTexts.has(p)
      );
      if (candidates.length > 0) {
        const picked =
          candidates[Math.floor(Math.random() * candidates.length)];
        usedPromptsRef.current.add(picked);
        return { text: picked, tierIndex: tierIdx };
      }
    }

    // If all 30+ diabolical prompts have been exhausted, cycle peak-tier prompts not currently visible
    const peakPool = [
      ...EIGHTBALL_PROMPT_TIERS[maxTier].prompts,
      ...EIGHTBALL_PROMPT_TIERS[maxTier - 1].prompts,
    ].filter((p) => !activeTexts.has(p));
    const fallback =
      peakPool[Math.floor(Math.random() * peakPool.length)] ??
      EIGHTBALL_PROMPT_TIERS[maxTier].prompts[0];
    return { text: fallback, tierIndex: maxTier };
  };

  const handleQuickPromptClick = (slotIndex: number, promptText: string) => {
    setQuestion(promptText);
    void askQuestion(promptText);

    const nextEscalation = escalationCount + 1;
    setEscalationCount(nextEscalation);
    setQuickPrompts((prev) => {
      const activeTexts = new Set(prev.map((item) => item.text));
      const replacement = pickNextDiabolicalPrompt(nextEscalation, activeTexts);
      return prev.map((item, idx) =>
        idx === slotIndex
          ? {
              text: replacement.text,
              tierIndex: replacement.tierIndex,
              gen: item.gen + 1,
            }
          : item
      );
    });
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % EIGHTBALL_PLACEHOLDERS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isShaking) return;
    const id = window.setInterval(() => {
      setLoadingMsgIdx(
        (prev) => (prev + 1) % EIGHTBALL_LOADING_MESSAGES.length
      );
    }, 1150);
    return () => window.clearInterval(id);
  }, [isShaking]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const askQuestion = async (rawQuestion: string) => {
    const resolvedQuestion =
      rawQuestion.trim() || EIGHTBALL_PLACEHOLDERS[placeholderIdx];

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setAskedQuestion(resolvedQuestion);
    setLoadingMsgIdx(0);
    setIsShaking(true);
    soundEngine.playEightBallShake();

    const minShakeDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 380);
    });

    try {
      const [answer] = await Promise.all([
        fetchEightBallAnswer({
          question: resolvedQuestion,
          profile,
          signal: controller.signal,
        }),
        minShakeDelay,
      ]);

      if (controller.signal.aborted) return;
      setResult(answer);
      setBurstKey((prev) => prev + 1);
      soundEngine.playVerdictSound(answer.verdict);
      setHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          question: resolvedQuestion,
          result: answer,
        },
        ...prev.slice(0, 3),
      ]);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      soundEngine.playBonk();
      setError(
        err instanceof Error
          ? err.message
          : "The void dropped your call. Try shaking again."
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsShaking(false);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void askQuestion(question);
  };

  const verdictTheme = result ? VERDICT_THEMES[result.verdict] : null;
  const orbFilter = isShaking
    ? "drop-shadow(0 0 18px rgba(56, 249, 255, 0.78))"
    : verdictTheme
      ? verdictTheme.dropShadow
      : "drop-shadow(0 0 14px rgba(56, 249, 255, 0.35))";

  return (
    <section aria-label="Cosmic 8-Ball" className="space-y-6 lg:space-y-7">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <EightBallMiniIcon size={22} className="animate-float-bouncy" />
          <span className="font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wider text-accent-cyan">
            COSMIC 8-BALL ✦ UNFILTERED VERDICT
          </span>
        </div>
        <h2 className="font-display text-[24px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight text-ink leading-[1.1] text-balance">
          Ask the Void Something Reckless
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Input + Escalating Quick Prompts + Recent History */}
        <div className="lg:col-span-6 space-y-5 animate-stagger-1">
          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] glass-card p-4 sm:p-7 space-y-4"
          >
            <label
              htmlFor="eightball-question-input"
              className="block font-arcade text-xs font-bold uppercase tracking-wider text-accent-yellow"
            >
              YOUR QUESTIONABLE DECISION
            </label>
            <div className="flex items-center gap-2 sm:gap-3">
              <input
                id="eightball-question-input"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={EIGHTBALL_PLACEHOLDERS[placeholderIdx]}
                disabled={isShaking}
                maxLength={180}
                aria-label="Ask Tsuki a question"
                className="pixel-input min-w-0 min-h-[48px] flex-1 rounded-2xl px-3.5 sm:px-4 py-3 text-[15px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-faint disabled:opacity-60"
              />
              <button
                id="ask-tsuki-btn"
                type="submit"
                data-sfx="custom"
                disabled={isShaking}
                className="pixel-btn-cyan shrink-0 min-h-[48px] rounded-2xl px-4 sm:px-5 py-3 font-arcade text-xs sm:text-[13px] font-bold uppercase cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                Shake
              </button>
            </div>

            <div className="pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <p className="font-arcade text-xs font-bold uppercase text-ink-muted">
                  OR TAP A QUICK PROMPT:
                </p>
                {escalationCount > 0 && (() => {
                  const highestTier = Math.max(
                    ...quickPrompts.map((p) => p.tierIndex)
                  );
                  const tierMeta = EIGHTBALL_PROMPT_TIERS[highestTier];
                  return (
                    <span
                      key={highestTier}
                      className={`rounded-xl border px-2.5 py-0.5 font-arcade text-[10.5px] font-bold uppercase animate-pop-in ${tierMeta.colorClass}`}
                    >
                      {tierMeta.label}
                    </span>
                  );
                })()}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quickPrompts.map((item, slotIdx) => (
                  <button
                    key={`${slotIdx}-${item.gen}`}
                    type="button"
                    data-sfx="custom"
                    disabled={isShaking}
                    onClick={() => handleQuickPromptClick(slotIdx, item.text)}
                    className={`min-h-[44px] rounded-2xl glass-sub px-3.5 py-3 text-left text-[13.5px] font-semibold text-ink-2 hover:text-ink hover:bg-surface-chip-hover transition-all cursor-pointer disabled:opacity-50 pixel-card-hover ${
                      item.gen > 0 ? "animate-pop-in" : ""
                    } ${
                      item.tierIndex >= 4
                        ? "border-[#be185d]/50 dark:border-[#ff4fd8]/55 hover:border-[#e11d48] dark:hover:border-[#ff2a55]"
                        : item.tierIndex >= 2
                          ? "border-[#a16207]/45 dark:border-[#ffe45e]/45 hover:border-[#a16207] dark:hover:border-[#ffe45e]"
                          : "hover:border-[#0369a1]/60 dark:hover:border-[#38f9ff]/65"
                    }`}
                  >
                    {item.text}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {history.length > 0 && (
            <div className="rounded-[28px] glass-card p-5 space-y-3 animate-pop-in">
              <span className="block font-arcade text-xs font-bold uppercase tracking-wider text-accent-lime">
                ✦ RECENT VOID RECEIPTS
              </span>
              <ul className="space-y-2.5">
                {history.map((item) => {
                  const theme = VERDICT_THEMES[item.result.verdict];
                  return (
                    <li
                      key={item.id}
                      className="rounded-2xl glass-sub px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-ink-muted truncate">
                          Q: {item.question}
                        </p>
                        <p className="mt-0.5 text-[14.5px] font-extrabold text-ink truncate">
                          “{item.result.answer}”
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-0.5 font-arcade text-[11px] font-bold border ${theme.badgeClass}`}
                      >
                        {item.result.verdict === "CHAOTIC_MAYBE"
                          ? "MAYBE"
                          : item.result.verdict}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Animated Kinetic Pixel 8-Ball Stage + Verdict */}
        <div className="lg:col-span-6 space-y-5 animate-stagger-2">
          <div className="relative rounded-[28px] glass-card py-8 sm:py-12 px-5 sm:px-6 flex flex-col items-center justify-center overflow-hidden min-h-[260px] sm:min-h-[320px]">
            {/* Rotating Cosmic Orbit Rings Behind the 8-Ball */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute h-48 w-48 sm:h-64 sm:w-64 rounded-full border-2 border-dashed transition-colors duration-500 animate-intro-spin ${
                isShaking
                  ? "border-[#4d9900]/80 dark:border-[#c8ff2e]/80"
                  : "border-[#0369a1]/35 dark:border-[#38f9ff]/40"
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-60 w-60 sm:h-80 sm:w-80 rounded-full border border-[#be185d]/25 dark:border-[#ff4fd8]/30 animate-intro-spin-reverse"
            />

            {burstKey > 0 && verdictTheme && !isShaking && (
              <>
                <div
                  key={`ring-a-${burstKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute h-44 w-44 rounded-full border-4 animate-burst-ring"
                  style={{ borderColor: verdictTheme.ringColor }}
                />
                <div
                  key={`ring-b-${burstKey}`}
                  aria-hidden="true"
                  style={{
                    borderColor: verdictTheme.ringColor,
                    animationDelay: "120ms",
                  }}
                  className="pointer-events-none absolute h-52 w-52 rounded-full border-2 animate-burst-ring"
                />
              </>
            )}

            <button
              type="button"
              data-sfx="custom"
              onClick={() => !isShaking && void askQuestion(question)}
              aria-label="Shake the Cosmic 8-Ball"
              className="relative z-10 cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
            >
              <div
                id="cosmic-eightball-orb"
                data-verdict={result?.verdict ?? "IDLE"}
                data-shaking={isShaking ? "true" : "false"}
                style={{ filter: orbFilter }}
                className={`transition-[filter] duration-500 select-none ${
                  isShaking ? "animate-eightball-shake" : "animate-float-bouncy"
                }`}
              >
                <EightBallPixelArt
                  verdict={result?.verdict ?? null}
                  isShaking={isShaking}
                  size={196}
                />
              </div>
            </button>
          </div>

          {isShaking ? (
            <div
              aria-live="polite"
              className="rounded-[28px] glass-tint-cyan px-6 py-6 text-center space-y-1.5 animate-pop-in"
            >
              <p
                key={loadingMsgIdx}
                className="font-display text-[20px] font-extrabold text-accent-cyan animate-pop-in"
              >
                {EIGHTBALL_LOADING_MESSAGES[loadingMsgIdx]}
              </p>
              <p className="text-xs sm:text-[13px] font-bold text-ink-muted truncate">
                “{askedQuestion}”
              </p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-[28px] glass-tint-red p-5 text-center text-[15px] font-bold text-accent-rose animate-pop-in"
            >
              {error}
            </div>
          ) : result && verdictTheme ? (
            <div
              aria-live="polite"
              className={`rounded-[28px] glass-card-strong ${verdictTheme.panelBorder} p-6 sm:p-7 text-center space-y-3 animate-pop-in`}
            >
              <div className="flex items-center justify-center">
                <span
                  className={`font-arcade text-xs font-bold uppercase tracking-wider ${verdictTheme.labelClass}`}
                >
                  {verdictTheme.label}
                </span>
              </div>

              <h3 className="font-display text-[25px] sm:text-[28px] font-extrabold text-ink leading-snug text-balance">
                “{result.answer}”
              </h3>

              <p className="text-[16px] font-medium text-ink-2 leading-relaxed">
                {result.cosmic_excuse}
              </p>

              {askedQuestion && (
                <p className="pt-3 border-t border-edge text-xs font-mono text-ink-muted truncate">
                  Q: {askedQuestion}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-[28px] glass-card px-6 py-5 text-center">
              <p className="text-[15.5px] font-bold text-ink-2 leading-relaxed">
                Tap a prompt or click the orb for an{" "}
                <span className="text-accent-cyan">instant unhinged verdict</span>.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
