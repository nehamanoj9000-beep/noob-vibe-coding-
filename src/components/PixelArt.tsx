import type { EightBallVerdict } from "../types";

export function TsukiMoonIcon({
  className = "",
  size = 34,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="5" y="1" width="5" height="1" fill="#0b071c" />
      <rect x="3" y="2" width="2" height="1" fill="#0b071c" />
      <rect x="10" y="2" width="2" height="1" fill="#0b071c" />
      <rect x="2" y="3" width="1" height="2" fill="#0b071c" />
      <rect x="1" y="5" width="1" height="6" fill="#0b071c" />
      <rect x="2" y="11" width="1" height="2" fill="#0b071c" />
      <rect x="3" y="13" width="2" height="1" fill="#0b071c" />
      <rect x="5" y="14" width="6" height="1" fill="#0b071c" />
      <rect x="11" y="13" width="2" height="1" fill="#0b071c" />
      <rect x="13" y="11" width="1" height="2" fill="#0b071c" />
      <rect x="5" y="2" width="5" height="1" fill="#ffe45e" />
      <rect x="3" y="3" width="6" height="1" fill="#ffe45e" />
      <rect x="3" y="4" width="5" height="1" fill="#ffe45e" />
      <rect x="2" y="5" width="5" height="6" fill="#ffe45e" />
      <rect x="7" y="9" width="2" height="2" fill="#ffe45e" />
      <rect x="3" y="11" width="10" height="2" fill="#ffe45e" />
      <rect x="5" y="13" width="6" height="1" fill="#ffe45e" />
      <rect x="5" y="2" width="3" height="1" fill="#fff9c4" />
      <rect x="3" y="4" width="1" height="3" fill="#fff9c4" />
      <rect x="4" y="7" width="1" height="2" fill="#0b071c" />
      <rect x="7" y="10" width="2" height="1" fill="#0b071c" />
      <rect x="9" y="9" width="1" height="1" fill="#0b071c" />
      <rect x="3" y="9" width="2" height="1" fill="#ff4fd8" />
      <rect x="10" y="11" width="2" height="1" fill="#ff4fd8" />
      <rect x="12" y="3" width="1" height="3" fill="#38f9ff" />
      <rect x="11" y="4" width="3" height="1" fill="#38f9ff" />
      <rect x="12" y="4" width="1" height="1" fill="#ffffff" />
      <rect x="14" y="7" width="1" height="1" fill="#c8ff2e" />
    </svg>
  );
}

export function SunPixelIcon({
  className = "",
  size = 24,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="6" y="0" width="2" height="2" fill="#ffe45e" />
      <rect x="6" y="12" width="2" height="2" fill="#ffe45e" />
      <rect x="0" y="6" width="2" height="2" fill="#ffe45e" />
      <rect x="12" y="6" width="2" height="2" fill="#ffe45e" />
      <rect x="2" y="2" width="2" height="2" fill="#ff9f1c" />
      <rect x="10" y="2" width="2" height="2" fill="#ff9f1c" />
      <rect x="2" y="10" width="2" height="2" fill="#ff9f1c" />
      <rect x="10" y="10" width="2" height="2" fill="#ff9f1c" />
      <rect x="4" y="3" width="6" height="8" fill="#ffe45e" />
      <rect x="3" y="4" width="8" height="6" fill="#ffe45e" />
      <rect x="5" y="4" width="2" height="1" fill="#fffbeb" />
      <rect x="5" y="6" width="1" height="1" fill="#0b071c" />
      <rect x="8" y="6" width="1" height="1" fill="#0b071c" />
      <rect x="6" y="8" width="2" height="1" fill="#ff4fd8" />
    </svg>
  );
}

export function MoonPixelIcon({
  className = "",
  size = 24,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="5" y="1" width="5" height="2" fill="#38f9ff" />
      <rect x="3" y="3" width="4" height="2" fill="#38f9ff" />
      <rect x="2" y="5" width="4" height="4" fill="#38f9ff" />
      <rect x="3" y="9" width="5" height="2" fill="#38f9ff" />
      <rect x="5" y="11" width="6" height="2" fill="#38f9ff" />
      <rect x="9" y="9" width="3" height="2" fill="#38f9ff" />
      <rect x="4" y="3" width="1" height="3" fill="#cffafe" />
      <rect x="10" y="3" width="1" height="3" fill="#ffe45e" />
      <rect x="9" y="4" width="3" height="1" fill="#ffe45e" />
    </svg>
  );
}

export function RisingPixelIcon({
  className = "",
  size = 24,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="6" y="1" width="2" height="10" fill="#c8ff2e" />
      <rect x="4" y="3" width="6" height="2" fill="#c8ff2e" />
      <rect x="2" y="5" width="10" height="2" fill="#c8ff2e" />
      <rect x="6" y="3" width="2" height="2" fill="#ffffff" />
      <rect x="1" y="11" width="12" height="2" fill="#ff4fd8" />
    </svg>
  );
}

export function FlamePixelIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="5" y="0" width="2" height="2" fill="#ff4fd8" />
      <rect x="4" y="2" width="4" height="2" fill="#ff4fd8" />
      <rect x="2" y="4" width="8" height="4" fill="#ff2a55" />
      <rect x="3" y="8" width="6" height="3" fill="#ff2a55" />
      <rect x="4" y="5" width="4" height="4" fill="#ffe45e" />
      <rect x="5" y="7" width="2" height="2" fill="#ffffff" />
    </svg>
  );
}

export function TarotCardPixelIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="2" y="0" width="8" height="12" fill="#ffe45e" />
      <rect x="3" y="1" width="6" height="10" fill="#181036" />
      <rect x="5" y="3" width="2" height="6" fill="#c8ff2e" />
      <rect x="4" y="5" width="4" height="2" fill="#c8ff2e" />
      <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
    </svg>
  );
}

export function HeartPixelIcon({
  className = "",
  size = 18,
  color = "#ff4fd8",
}: {
  className?: string;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 11"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="2" y="1" width="3" height="2" fill={color} />
      <rect x="7" y="1" width="3" height="2" fill={color} />
      <rect x="1" y="2" width="10" height="3" fill={color} />
      <rect x="2" y="5" width="8" height="2" fill={color} />
      <rect x="3" y="7" width="6" height="2" fill={color} />
      <rect x="5" y="9" width="2" height="1" fill={color} />
      <rect x="2" y="2" width="2" height="1" fill="#ffffff" />
    </svg>
  );
}

export function EightBallMiniIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="3" y="1" width="6" height="10" fill="#38f9ff" />
      <rect x="1" y="3" width="10" height="6" fill="#38f9ff" />
      <rect x="3" y="2" width="6" height="8" fill="#0b071c" />
      <rect x="2" y="3" width="8" height="6" fill="#0b071c" />
      <rect x="4" y="4" width="4" height="4" fill="#ffffff" />
      <rect x="5" y="5" width="2" height="2" fill="#0b071c" />
    </svg>
  );
}

export function ChartStarPixelIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="5" y="0" width="2" height="12" fill="#c084fc" />
      <rect x="0" y="5" width="12" height="2" fill="#c084fc" />
      <rect x="3" y="3" width="6" height="6" fill="#ff4fd8" />
      <rect x="5" y="5" width="2" height="2" fill="#fffdf5" />
    </svg>
  );
}

export function CrownPixelIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 12"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="1" y="3" width="2" height="6" fill="#ffe45e" />
      <rect x="6" y="1" width="2" height="8" fill="#ffe45e" />
      <rect x="11" y="3" width="2" height="6" fill="#ffe45e" />
      <rect x="3" y="5" width="8" height="4" fill="#ffe45e" />
      <rect x="1" y="9" width="12" height="2" fill="#ff9f1c" />
      <rect x="6" y="6" width="2" height="2" fill="#ff4fd8" />
      <rect x="3" y="6" width="1" height="1" fill="#38f9ff" />
      <rect x="10" y="6" width="1" height="1" fill="#38f9ff" />
    </svg>
  );
}

export function MusicDiscPixelIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="3" y="1" width="6" height="10" fill="#c8ff2e" />
      <rect x="1" y="3" width="10" height="6" fill="#c8ff2e" />
      <rect x="3" y="2" width="6" height="8" fill="#181036" />
      <rect x="2" y="3" width="8" height="6" fill="#181036" />
      <rect x="4" y="4" width="4" height="4" fill="#ff4fd8" />
      <rect x="5" y="5" width="2" height="2" fill="#0b071c" />
    </svg>
  );
}

export function SparklePixelIcon({
  className = "",
  size = 16,
  color = "#ffe45e",
}: {
  className?: string;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 9 9"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="4" y="0" width="1" height="9" fill={color} />
      <rect x="0" y="4" width="9" height="1" fill={color} />
      <rect x="3" y="3" width="3" height="3" fill={color} />
      <rect x="4" y="4" width="1" height="1" fill="#ffffff" />
    </svg>
  );
}

export function GearPixelIcon({
  className = "",
  size = 16,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="5" y="0" width="2" height="2" fill="currentColor" />
      <rect x="5" y="10" width="2" height="2" fill="currentColor" />
      <rect x="0" y="5" width="2" height="2" fill="currentColor" />
      <rect x="10" y="5" width="2" height="2" fill="currentColor" />
      <rect x="2" y="2" width="2" height="2" fill="currentColor" />
      <rect x="8" y="2" width="2" height="2" fill="currentColor" />
      <rect x="2" y="8" width="2" height="2" fill="currentColor" />
      <rect x="8" y="8" width="2" height="2" fill="currentColor" />
      <rect x="3" y="3" width="6" height="6" fill="currentColor" />
      <rect x="5" y="5" width="2" height="2" fill="#0b071c" />
    </svg>
  );
}

export function EightBallPixelArt({
  verdict,
  isShaking,
  size = 168,
}: {
  verdict: EightBallVerdict | null;
  isShaking: boolean;
  size?: number;
}) {
  const accent =
    verdict === "YES"
      ? "#39ff14"
      : verdict === "NO"
        ? "#ff2a55"
        : verdict === "CHAOTIC_MAYBE"
          ? "#c084fc"
          : "#38f9ff";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="pixel-art block"
    >
      <rect x="2" y="4" width="1" height="3" fill="#ffe45e" />
      <rect x="1" y="5" width="3" height="1" fill="#ffe45e" />
      <rect x="29" y="6" width="1" height="3" fill="#ff4fd8" />
      <rect x="28" y="7" width="3" height="1" fill="#ff4fd8" />
      <rect x="27" y="25" width="2" height="2" fill="#c8ff2e" />
      <rect x="3" y="24" width="2" height="2" fill="#38f9ff" />

      <rect x="10" y="3" width="12" height="1" fill={accent} />
      <rect x="8" y="4" width="16" height="1" fill={accent} />
      <rect x="6" y="5" width="20" height="2" fill={accent} />
      <rect x="5" y="7" width="22" height="3" fill={accent} />
      <rect x="4" y="10" width="24" height="12" fill={accent} />
      <rect x="5" y="22" width="22" height="3" fill={accent} />
      <rect x="6" y="25" width="20" height="2" fill={accent} />
      <rect x="8" y="27" width="16" height="1" fill={accent} />
      <rect x="10" y="28" width="12" height="1" fill={accent} />

      <rect x="10" y="4" width="12" height="1" fill="#0d0821" />
      <rect x="8" y="5" width="16" height="2" fill="#140d30" />
      <rect x="6" y="7" width="20" height="3" fill="#140d30" />
      <rect x="5" y="10" width="22" height="12" fill="#0d0821" />
      <rect x="6" y="22" width="20" height="3" fill="#090517" />
      <rect x="8" y="25" width="16" height="2" fill="#090517" />
      <rect x="10" y="27" width="12" height="1" fill="#090517" />

      <rect x="8" y="7" width="4" height="2" fill="#3b2c6e" />
      <rect x="7" y="9" width="2" height="3" fill="#3b2c6e" />
      <rect x="9" y="7" width="2" height="1" fill="#f4f0ff" />
      <rect x="8" y="8" width="1" height="2" fill="#f4f0ff" />

      <rect x="12" y="10" width="8" height="12" fill="#05030e" />
      <rect x="10" y="12" width="12" height="8" fill="#05030e" />
      <rect x="11" y="11" width="10" height="10" fill="#171036" />
      <rect x="12" y="12" width="8" height="8" fill="#09051a" />

      {isShaking ? (
        <>
          <rect x="13" y="15" width="2" height="2" fill="#c8ff2e" />
          <rect x="16" y="14" width="2" height="2" fill="#ff4fd8" />
          <rect x="18" y="16" width="1" height="2" fill="#38f9ff" />
        </>
      ) : verdict ? (
        <>
          <rect x="15" y="12" width="2" height="1" fill={accent} />
          <rect x="14" y="13" width="4" height="2" fill={accent} />
          <rect x="13" y="15" width="6" height="2" fill={accent} />
          <rect x="12" y="17" width="8" height="2" fill={accent} />
          <rect x="15" y="14" width="2" height="2" fill="#09051a" />
          <rect x="15" y="17" width="2" height="1" fill="#09051a" />
        </>
      ) : (
        <>
          <rect x="14" y="12" width="4" height="1" fill="#fffdf5" />
          <rect x="13" y="13" width="1" height="2" fill="#fffdf5" />
          <rect x="18" y="13" width="1" height="2" fill="#fffdf5" />
          <rect x="14" y="15" width="4" height="1" fill="#fffdf5" />
          <rect x="13" y="16" width="1" height="3" fill="#fffdf5" />
          <rect x="18" y="16" width="1" height="3" fill="#fffdf5" />
          <rect x="14" y="19" width="4" height="1" fill="#fffdf5" />
        </>
      )}
    </svg>
  );
}

export function CosmicOrbitLoader({
  message,
  accentColor = "#c8ff2e",
  subtext = "Reading today's live planetary positions...",
}: {
  message: string;
  accentColor?: string;
  subtext?: string;
}) {
  return (
    <div
      aria-live="polite"
      className="min-h-[420px] sm:min-h-[480px] w-full rounded-[28px] glass-card px-6 py-16 flex flex-col items-center justify-center text-center space-y-6 animate-pop-in"
    >
      <div className="relative flex h-32 w-32 items-center justify-center">
        {/* Outer rotating dashed orbit */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-dashed animate-intro-spin"
          style={{ borderColor: `${accentColor}85` }}
        />
        {/* Inner counter-rotating ring */}
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full border border-[#38f9ff]/50 animate-intro-spin-reverse"
        />
        {/* Pulsing halo */}
        <div
          aria-hidden="true"
          className="absolute inset-5 rounded-full animate-pulse-halo"
          style={{
            boxShadow: `0 0 42px ${accentColor}66`,
          }}
        />
        {/* Orbiting mini planets */}
        <span
          aria-hidden="true"
          className="absolute h-3 w-3 rounded-full bg-[#ff4fd8] shadow-[0_0_12px_#ff4fd8] animate-orbit-dot"
        />
        <span
          aria-hidden="true"
          className="absolute h-2.5 w-2.5 rounded-full bg-[#38f9ff] shadow-[0_0_12px_#38f9ff] animate-orbit-dot-reverse"
        />
        {/* Core frosted glass emblem */}
        <div
          className="relative flex h-18 w-18 items-center justify-center rounded-2xl glass-sub animate-float-bouncy"
          style={{
            borderColor: `${accentColor}90`,
            boxShadow: `0 0 28px ${accentColor}35, inset 0 1px 0 rgba(255,255,255,0.4)`,
          }}
        >
          <TsukiMoonIcon size={44} />
        </div>
      </div>

      <div className="space-y-1.5 max-w-md">
        <p
          key={message}
          className="font-display text-[20px] sm:text-[22px] font-extrabold text-white tracking-tight animate-pop-in"
        >
          {message}
        </p>
        <p className="text-xs sm:text-[13px] font-mono text-[#c5b6f0]">
          {subtext}
        </p>
      </div>
    </div>
  );
}

export function CosmicBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Drifting Cosmic Aurora Glows (Refracted through Liquid Glass panes) */}
      <div className="absolute -top-24 -left-24 h-[480px] w-[480px] rounded-full bg-[#ff4fd8]/20 blur-[105px] animate-nebula-a" />
      <div className="absolute -bottom-28 -right-20 h-[520px] w-[520px] rounded-full bg-[#38f9ff]/20 blur-[110px] animate-nebula-b" />
      <div className="absolute top-[36%] left-[42%] h-[360px] w-[360px] rounded-full bg-[#a855f7]/16 blur-[115px] animate-nebula-a" />
      <div className="absolute top-[14%] right-[24%] h-[280px] w-[280px] rounded-full bg-[#c8ff2e]/10 blur-[105px] animate-nebula-b" />

      {/* Rotating Celestial Astrolabe Rings (Large Subtle Motion Graphic) */}
      <svg
        viewBox="0 0 600 600"
        fill="none"
        className="absolute -right-44 -top-44 w-[540px] h-[540px] lg:w-[680px] lg:h-[680px] opacity-[0.14] animate-astrolabe-slow"
      >
        <circle
          cx="300"
          cy="300"
          r="260"
          stroke="#38f9ff"
          strokeWidth="1.5"
          strokeDasharray="6 10"
        />
        <circle
          cx="300"
          cy="300"
          r="205"
          stroke="#ff4fd8"
          strokeWidth="1"
          strokeDasharray="2 8"
        />
        <circle cx="300" cy="300" r="140" stroke="#c8ff2e" strokeWidth="1" />
        <line x1="40" y1="300" x2="560" y2="300" stroke="#f4f0ff" strokeWidth="0.7" />
        <line x1="300" y1="40" x2="300" y2="560" stroke="#f4f0ff" strokeWidth="0.7" />
        <circle cx="300" cy="40" r="6" fill="#ffe45e" />
        <circle cx="505" cy="300" r="5" fill="#ff4fd8" />
        <circle cx="160" cy="300" r="4" fill="#c8ff2e" />
      </svg>

      <svg
        viewBox="0 0 440 440"
        fill="none"
        className="absolute -left-36 -bottom-36 w-[380px] h-[380px] lg:w-[500px] lg:h-[500px] opacity-[0.12] animate-astrolabe-reverse hidden sm:block"
      >
        <circle
          cx="220"
          cy="220"
          r="190"
          stroke="#c084fc"
          strokeWidth="1.5"
          strokeDasharray="10 12"
        />
        <circle
          cx="220"
          cy="220"
          r="125"
          stroke="#ffe45e"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle cx="220" cy="30" r="5" fill="#38f9ff" />
        <circle cx="345" cy="220" r="4" fill="#ffe45e" />
      </svg>

      {/* Animated Shooting Pixel Comets */}
      <div className="absolute top-[12%] left-[10%] h-[3px] w-24 bg-gradient-to-r from-transparent via-[#38f9ff] to-[#ffffff] animate-meteor" />
      <div className="absolute top-[28%] left-[55%] h-[3px] w-28 bg-gradient-to-r from-transparent via-[#ff4fd8] to-[#ffe45e] animate-meteor-delayed" />
      <div className="absolute top-[18%] right-[12%] h-[3px] w-24 bg-gradient-to-r from-transparent via-[#c8ff2e] to-[#ffffff] animate-meteor-alt" />

      {/* Orbiting Pixel Saturn */}
      <svg
        width="74"
        height="48"
        viewBox="0 0 24 16"
        fill="none"
        className="pixel-art absolute top-[10%] left-[4%] opacity-70 animate-orbit-drift hidden sm:block"
      >
        <rect x="8" y="3" width="8" height="10" fill="#ff4fd8" />
        <rect x="7" y="5" width="10" height="6" fill="#ff4fd8" />
        <rect x="9" y="4" width="3" height="2" fill="#ffb8f0" />
        <rect x="1" y="9" width="22" height="2" fill="#c8ff2e" />
        <rect x="3" y="8" width="4" height="1" fill="#c8ff2e" />
        <rect x="17" y="11" width="4" height="1" fill="#c8ff2e" />
      </svg>

      {/* Orbiting Pixel UFO */}
      <svg
        width="68"
        height="44"
        viewBox="0 0 24 16"
        fill="none"
        className="pixel-art absolute top-[14%] right-[4%] opacity-65 animate-float-bouncy hidden lg:block"
        style={{ animationDelay: "0.7s" }}
      >
        <rect x="9" y="2" width="6" height="3" fill="#38f9ff" />
        <rect x="7" y="5" width="10" height="2" fill="#38f9ff" />
        <rect x="4" y="7" width="16" height="3" fill="#c084fc" />
        <rect x="6" y="10" width="12" height="2" fill="#ff4fd8" />
        <rect x="7" y="8" width="2" height="1" fill="#ffe45e" />
        <rect x="11" y="8" width="2" height="1" fill="#c8ff2e" />
        <rect x="15" y="8" width="2" height="1" fill="#ffe45e" />
      </svg>

      {/* Floating Pixel Cloud */}
      <svg
        width="78"
        height="50"
        viewBox="0 0 24 16"
        fill="none"
        className="pixel-art absolute bottom-[12%] right-[5%] opacity-60 animate-orbit-drift hidden sm:block"
        style={{ animationDelay: "1.4s" }}
      >
        <rect x="6" y="7" width="12" height="6" fill="#38f9ff" />
        <rect x="4" y="9" width="16" height="4" fill="#38f9ff" />
        <rect x="8" y="5" width="6" height="2" fill="#38f9ff" />
        <rect x="8" y="6" width="4" height="1" fill="#e0feff" />
        <rect x="19" y="2" width="1" height="3" fill="#ffe45e" />
        <rect x="18" y="3" width="3" height="1" fill="#ffe45e" />
      </svg>

      {/* Floating Pixel Crescent */}
      <svg
        width="44"
        height="44"
        viewBox="0 0 14 14"
        fill="none"
        className="pixel-art absolute bottom-[18%] left-[5%] opacity-60 animate-float-bouncy hidden lg:block"
        style={{ animationDelay: "1.9s" }}
      >
        <rect x="5" y="1" width="5" height="2" fill="#ffe45e" />
        <rect x="3" y="3" width="4" height="2" fill="#ffe45e" />
        <rect x="2" y="5" width="4" height="4" fill="#ffe45e" />
        <rect x="3" y="9" width="5" height="2" fill="#ffe45e" />
        <rect x="5" y="11" width="6" height="2" fill="#ffe45e" />
      </svg>

      {/* Twinkling Pixel Stars */}
      <SparklePixelIcon
        size={18}
        color="#ffe45e"
        className="absolute top-[22%] right-[16%] animate-pixel-twinkle"
      />
      <SparklePixelIcon
        size={14}
        color="#c8ff2e"
        className="absolute bottom-[24%] left-[14%] animate-pixel-twinkle"
      />
      <SparklePixelIcon
        size={12}
        color="#ff4fd8"
        className="absolute top-[64%] right-[16%] animate-pixel-twinkle hidden md:block"
      />
      <SparklePixelIcon
        size={16}
        color="#38f9ff"
        className="absolute top-[14%] left-[32%] animate-pixel-twinkle hidden md:block"
      />
      <SparklePixelIcon
        size={11}
        color="#c084fc"
        className="absolute bottom-[12%] left-[44%] animate-pixel-twinkle hidden md:block"
      />
    </div>
  );
}

export function FriendsPixelIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      {/* Left buddy */}
      <rect x="2" y="2" width="4" height="4" fill="#38f9ff" />
      <rect x="3" y="3" width="1" height="1" fill="#0b071c" />
      <rect x="5" y="3" width="1" height="1" fill="#0b071c" />
      <rect x="1" y="7" width="6" height="5" fill="#38f9ff" />
      {/* Right buddy */}
      <rect x="8" y="3" width="4" height="4" fill="#ff4fd8" />
      <rect x="9" y="4" width="1" height="1" fill="#0b071c" />
      <rect x="11" y="4" width="1" height="1" fill="#0b071c" />
      <rect x="7" y="8" width="6" height="4" fill="#ff4fd8" />
      {/* Sparkle between */}
      <rect x="6" y="1" width="2" height="1" fill="#ffe45e" />
      <rect x="6" y="0" width="1" height="2" fill="#ffe45e" />
    </svg>
  );
}

export function StreakCalPixelIcon({
  className = "",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      <rect x="3" y="0" width="2" height="2" fill="#ffe45e" />
      <rect x="9" y="0" width="2" height="2" fill="#ffe45e" />
      <rect x="1" y="2" width="12" height="3" fill="#ff9f1c" />
      <rect x="1" y="5" width="12" height="8" fill="#1b1140" />
      <rect x="1" y="12" width="12" height="1" fill="#ff9f1c" />
      <rect x="1" y="5" width="1" height="8" fill="#ff9f1c" />
      <rect x="12" y="5" width="1" height="8" fill="#ff9f1c" />
      {/* Mini flame inside calendar */}
      <rect x="6" y="6" width="2" height="2" fill="#ff4fd8" />
      <rect x="5" y="8" width="4" height="3" fill="#ffe45e" />
      <rect x="6" y="9" width="2" height="2" fill="#ffffff" />
    </svg>
  );
}

