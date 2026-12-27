import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { soundEngine } from "../lib/sound";
import { GoogleLogoIcon } from "./GoogleLogoIcon";
import {
  FlamePixelIcon,
  SparklePixelIcon,
  TsukiMoonIcon,
} from "./PixelArt";

type IntroStage = "splash" | "confirm" | "reaction";
type ConfirmChoice = "sure" | "no_thanks";

interface IntroSequenceProps {
  onComplete: () => void;
  onQuickSignIn?: () => Promise<void>;
  authError?: string | null;
}

const TITLE_WORDS = [
  { text: "BLAME", colorClass: "text-ink", baseDelay: 120 },
  { text: "TSUKI", colorClass: "text-accent-violet dark:text-[#c8ff2e]", baseDelay: 420 },
];

export function IntroSequence({
  onComplete,
  onQuickSignIn,
  authError,
}: IntroSequenceProps) {
  const [stage, setStage] = useState<IntroStage>("splash");
  const [choice, setChoice] = useState<ConfirmChoice | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (stage !== "reaction") return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [stage, onComplete]);

  const handleContinue = () => {
    soundEngine.unlockAndResume();
    soundEngine.playMysticalClick("sparkle");
    window.setTimeout(() => {
      soundEngine.playDramaticSting();
    }, 110);
    setStage("confirm");
  };

  const handleChoice = (picked: ConfirmChoice) => {
    soundEngine.unlockAndResume();
    if (picked === "no_thanks") {
      soundEngine.playVineBoom();
    } else {
      soundEngine.playCheekyChuckle();
    }
    setChoice(picked);
    setStage("reaction");
  };

  if (stage === "splash") {
    return (
      <section
        aria-label="Blame Tsuki Intro"
        className="relative z-10 w-full max-w-2xl px-4 py-8 flex flex-col items-center text-center"
      >
        {/* Kinetic Moon Emblem + Orbiting Neon Rings */}
        <div className="relative flex items-center justify-center mb-6 sm:mb-7">
          <div
            aria-hidden="true"
            className="absolute h-32 w-32 sm:h-36 sm:w-36 rounded-full border-2 border-dashed border-[#ff4fd8]/55 animate-intro-spin"
          />
          <div
            aria-hidden="true"
            className="absolute h-44 w-44 sm:h-48 sm:w-48 rounded-full border border-[#38f9ff]/30 animate-intro-spin-reverse"
          />
          <div
            aria-hidden="true"
            className="absolute h-28 w-28 rounded-full border-2 border-[#c8ff2e]/60 animate-burst-ring"
          />
          <SparklePixelIcon
            size={18}
            color="#ffe45e"
            className="absolute -top-6 -right-7 sm:-right-8 animate-pixel-twinkle"
          />
          <SparklePixelIcon
            size={14}
            color="#38f9ff"
            className="absolute -bottom-5 -left-7 sm:-left-9 animate-pixel-twinkle"
          />

          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl glass-card border-edge-strong shadow-[0_0_48px_rgba(200,255,46,0.24),inset_0_1px_0_rgba(255,255,255,0.45)] animate-float-bouncy">
            <TsukiMoonIcon size={58} />
          </div>
        </div>

        {/* Staggered Kinetic Wordmark: BLAME TSUKI */}
        <h1
          aria-label="Blame Tsuki"
          className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-6 gap-y-1 font-arcade text-[38px] min-[390px]:text-[46px] sm:text-[68px] font-extrabold uppercase tracking-wider leading-none select-none"
        >
          {TITLE_WORDS.map((word) => (
            <span key={word.text} className="inline-flex">
              {word.text.split("").map((char, idx) => (
                <span
                  key={`${word.text}-${idx}`}
                  style={{ animationDelay: `${word.baseDelay + idx * 65}ms` }}
                  className={`inline-block animate-intro-letter ${word.colorClass} dark:drop-shadow-[0_6px_24px_rgba(255,79,216,0.48)]`}
                >
                  {char}
                </span>
              ))}
            </span>
          ))}
        </h1>

        {/* Neon Divider Bar */}
        <div
          aria-hidden="true"
          style={{ animationDelay: "780ms" }}
          className="mt-5 h-1.5 w-32 sm:w-36 rounded-full bg-gradient-to-r from-[#ff4fd8] via-[#ffe45e] to-[#38f9ff] animate-intro-fade-up"
        />

        {/* Accompanying Message */}
        <p
          style={{ animationDelay: "920ms" }}
          className="mt-5 sm:mt-6 max-w-lg font-display text-[17px] sm:text-[21px] font-bold text-ink-2 leading-snug text-balance animate-intro-fade-up"
        >
          Tsuki built this for you so that she doesnt have to keep reading your
          birth charts{" "}
          <span className="text-accent-yellow">(she is getting old)</span>
        </p>

        {/* Floating Continue Button + Returning User Sign-In */}
        <div
          style={{ animationDelay: "1250ms" }}
          className="mt-8 sm:mt-9 flex flex-col items-center gap-3.5 animate-intro-fade-up"
        >
          <button
            id="intro-continue-btn"
            type="button"
            data-sfx="custom"
            onClick={handleContinue}
            className="pixel-btn-lime animate-float-bouncy inline-flex min-h-[48px] items-center gap-2.5 rounded-2xl px-8 py-3.5 font-arcade text-sm sm:text-base font-bold uppercase tracking-wider cursor-pointer"
          >
            <span>continue</span>
            <ArrowRight className="h-4 w-4 stroke-[3]" />
          </button>

          {onQuickSignIn && (
            <button
              id="intro-signin-btn"
              type="button"
              disabled={signingIn}
              onClick={async () => {
                soundEngine.unlockAndResume();
                setSigningIn(true);
                try {
                  await onQuickSignIn();
                } finally {
                  setSigningIn(false);
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-2xl glass-sub px-5 py-2.5 text-[13px] font-bold text-ink-2 hover:border-[#0284c7]/50 dark:hover:border-[#38f9ff]/60 hover:bg-surface-chip-hover hover:text-ink transition-all cursor-pointer disabled:opacity-60"
            >
              {signingIn ? (
                <Loader2 className="h-4 w-4 animate-spin text-accent-cyan" />
              ) : (
                <GoogleLogoIcon className="h-4 w-4 shrink-0" />
              )}
              <span>
                {signingIn
                  ? "Signing in..."
                  : "Already have an account? Sign in"}
              </span>
            </button>
          )}

          {authError && (
            <p
              role="alert"
              className="max-w-sm rounded-xl bg-[#ff2a55]/14 dark:bg-[#ff2a55]/18 border border-[#be123c]/50 dark:border-[#ff2a55]/70 px-3.5 py-2 text-xs font-bold text-accent-rose"
            >
              {authError}
            </p>
          )}
        </div>
      </section>
    );
  }

  if (stage === "confirm") {
    return (
      <section
        aria-label="Cosmic Warning Confirmation"
        className="relative z-10 w-[480px] max-w-[calc(100vw-24px)] rounded-[28px] widget-card p-6 sm:p-8 text-center space-y-6 animate-pop-in"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl glass-tint-pink animate-float-bouncy">
            <FlamePixelIcon size={34} />
          </div>
          <span className="font-arcade text-xs font-bold uppercase tracking-wider text-accent-yellow">
            ⚠ LAST CHANCE
          </span>
        </div>

        <h2 className="font-display text-[22px] sm:text-[29px] font-extrabold tracking-tight text-ink leading-[1.22] text-balance">
          are you sure? you may hear things you dont want to hear.
        </h2>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 pt-1">
          <button
            id="intro-sure-btn"
            type="button"
            data-sfx="custom"
            onClick={() => handleChoice("sure")}
            className="pixel-btn-lime flex-1 min-h-[48px] rounded-2xl px-5 py-3 font-arcade text-xs sm:text-sm font-bold uppercase tracking-wide cursor-pointer"
          >
            yes im sure
          </button>

          <button
            id="intro-no-thanks-btn"
            type="button"
            data-sfx="custom"
            onClick={() => handleChoice("no_thanks")}
            className="pixel-btn-pink flex-1 min-h-[48px] rounded-2xl px-5 py-3 font-arcade text-xs sm:text-sm font-bold uppercase tracking-wide cursor-pointer"
          >
            uhm no thanks
          </button>
        </div>
      </section>
    );
  }

  const isNoThanks = choice === "no_thanks";

  return (
    <section
      aria-live="assertive"
      className="relative z-10 w-[460px] max-w-[calc(100vw-24px)] rounded-[28px] widget-card p-7 sm:p-9 text-center space-y-5 animate-pop-in"
    >
      <div className="relative mx-auto flex h-18 w-18 items-center justify-center">
        <div
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border-2 animate-burst-ring ${
            isNoThanks ? "border-[#ff4fd8]" : "border-[#c8ff2e]"
          }`}
        />
        <div
          className={`relative flex h-16 w-16 items-center justify-center rounded-2xl ${
            isNoThanks ? "glass-tint-pink" : "glass-tint-lime"
          }`}
        >
          <TsukiMoonIcon size={40} />
        </div>
      </div>

      <h2
        className={`animate-reaction-stamp font-display text-[32px] sm:text-[38px] font-extrabold tracking-tight leading-tight ${
          isNoThanks ? "text-accent-pink" : "text-accent-lime"
        }`}
      >
        {isNoThanks ? "Tsuki doesnt care" : "ok if you say so lol"}
      </h2>

      {/* Snappy transition bar leading straight into birth details */}
      <div className="mx-auto w-44 h-2 rounded-full bg-surface-chip border border-edge overflow-hidden">
        <div
          className={`h-full w-full animate-intro-bar ${
            isNoThanks
              ? "bg-gradient-to-r from-[#ff4fd8] to-[#ffe45e]"
              : "bg-gradient-to-r from-[#c8ff2e] to-[#38f9ff]"
          }`}
        />
      </div>
    </section>
  );
}
