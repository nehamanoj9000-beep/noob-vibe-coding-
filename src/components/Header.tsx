import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { TAGLINES, ZODIAC_SYMBOLS } from "../data/constants";
import { soundEngine } from "../lib/sound";
import type { ActiveTab, UserProfile } from "../types";
import {
  ChartStarPixelIcon,
  CrownPixelIcon,
  EightBallMiniIcon,
  FlamePixelIcon,
  HeartPixelIcon,
  SparklePixelIcon,
  TarotCardPixelIcon,
  TsukiMoonIcon,
} from "./PixelArt";

export const DESKTOP_NAV_ITEMS: Array<{
  id: ActiveTab;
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
      "bg-gradient-to-r from-[#c8ff2e]/26 to-[#c8ff2e]/12 text-white border-[#c8ff2e]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(200,255,46,0.18)]",
    hoverClass: "hover:border-[#c8ff2e]/45 hover:bg-white/[0.08] hover:text-white",
  },
  {
    id: "daily-vibe",
    label: "Day Card",
    mobileLabel: "Vibe",
    subtitle: "Quote + daily art",
    activeClass:
      "bg-gradient-to-r from-[#ffe45e]/26 to-[#ffe45e]/12 text-white border-[#ffe45e]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(255,228,94,0.18)]",
    hoverClass: "hover:border-[#ffe45e]/45 hover:bg-white/[0.08] hover:text-white",
  },
  {
    id: "celebrity",
    label: "Celeb Twin",
    mobileLabel: "Celeb",
    subtitle: "Unhinged daily icon",
    activeClass:
      "bg-gradient-to-r from-[#ff9f1c]/28 to-[#ff9f1c]/12 text-white border-[#ff9f1c]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(255,159,28,0.18)]",
    hoverClass: "hover:border-[#ff9f1c]/45 hover:bg-white/[0.08] hover:text-white",
  },
  {
    id: "love-life",
    label: "Love Life",
    mobileLabel: "Love",
    subtitle: "Daily romance read",
    activeClass:
      "bg-gradient-to-r from-[#ff4fd8]/28 to-[#ff4fd8]/12 text-white border-[#ff4fd8]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(255,79,216,0.2)]",
    hoverClass: "hover:border-[#ff4fd8]/45 hover:bg-white/[0.08] hover:text-white",
  },
  {
    id: "cosmic-8ball",
    label: "Cosmic 8-Ball",
    mobileLabel: "8-Ball",
    subtitle: "Instant void verdict",
    activeClass:
      "bg-gradient-to-r from-[#38f9ff]/26 to-[#38f9ff]/12 text-white border-[#38f9ff]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(56,249,255,0.2)]",
    hoverClass: "hover:border-[#38f9ff]/45 hover:bg-white/[0.08] hover:text-white",
  },
  {
    id: "chart",
    label: "My Chart",
    mobileLabel: "Chart",
    subtitle: "Big Three receipts",
    activeClass:
      "bg-gradient-to-r from-[#c084fc]/28 to-[#c084fc]/12 text-white border-[#c084fc]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_rgba(192,132,252,0.2)]",
    hoverClass: "hover:border-[#c084fc]/45 hover:bg-white/[0.08] hover:text-white",
  },
];

const MOBILE_NAV_ITEMS = DESKTOP_NAV_ITEMS.filter(
  (item) => item.id !== "chart"
);

export function NavIcon({ tab, size = 18 }: { tab: ActiveTab; size?: number }) {
  switch (tab) {
    case "daily-roast":
      return <FlamePixelIcon size={size} />;
    case "daily-vibe":
      return <TarotCardPixelIcon size={size} />;
    case "celebrity":
      return <CrownPixelIcon size={size} />;
    case "love-life":
      return <HeartPixelIcon size={size} />;
    case "cosmic-8ball":
      return <EightBallMiniIcon size={size} />;
    case "chart":
      return <ChartStarPixelIcon size={size} />;
  }
}

interface HeaderProps {
  profile: UserProfile | null;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  sfxMuted?: boolean;
  onToggleSfx?: () => void;
}

export function Header({
  profile,
  activeTab,
  onSelectTab,
  sfxMuted = false,
  onToggleSfx,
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
          ? "sticky top-0 z-30 w-full px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 glass-bar"
          : "px-5 sm:px-6 py-4 border-b border-white/15 bg-white/[0.04]"
      }
    >
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => profile && onSelectTab("daily-roast")}
          className={`flex items-center gap-2.5 sm:gap-3 min-w-0 text-left ${
            profile ? "cursor-pointer group" : "cursor-default"
          }`}
        >
          <div className="shrink-0 h-10 w-10 sm:h-11 sm:w-11 rounded-2xl glass-sub border-[#ffe45e]/55 shadow-[0_0_20px_rgba(255,228,94,0.18),inset_0_1px_0_rgba(255,255,255,0.4)] flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:rotate-[-4deg]">
            <TsukiMoonIcon size={28} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h1 className="font-arcade text-[17px] sm:text-[21px] font-bold tracking-wider text-white uppercase leading-none whitespace-nowrap">
                BLAME TSUKI
              </h1>
              <SparklePixelIcon
                size={12}
                color="#c8ff2e"
                className="shrink-0 animate-pixel-twinkle"
              />
            </div>
            <p
              key={taglineIndex}
              className="hidden sm:block mt-1 text-[13px] font-medium text-[#d8ccf8]/90 leading-tight truncate animate-pop-in"
            >
              {TAGLINES[taglineIndex]}
            </p>
          </div>
        </button>

        {profile && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab("chart")}
              title="View or edit your Big Three chart"
              className={`rounded-2xl glass-sub px-3 sm:px-4 py-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "chart"
                  ? "border-[#c084fc]/70 bg-[#c084fc]/15 shadow-[0_0_18px_rgba(192,132,252,0.22)]"
                  : "hover:border-white/35 hover:bg-white/[0.11]"
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-2.5 text-[12px] sm:text-[13px] font-mono font-bold">
                {profile.name.trim() && (
                  <span className="hidden lg:inline font-arcade text-xs text-[#ff73e1] uppercase max-w-[120px] truncate">
                    {profile.name.trim()}
                  </span>
                )}
                <span className="text-[#ffe45e]" title={`Sun: ${profile.sunSign}`}>
                  ☉ {ZODIAC_SYMBOLS[profile.sunSign]}
                  <span className="hidden sm:inline"> {profile.sunSign}</span>
                </span>
                <span className="text-white/25">·</span>
                <span className="text-[#38f9ff]" title={`Moon: ${profile.moonSign}`}>
                  ☽ {ZODIAC_SYMBOLS[profile.moonSign]}
                  <span className="hidden sm:inline"> {profile.moonSign}</span>
                </span>
                <span className="text-white/25">·</span>
                <span className="text-[#c8ff2e]" title={`Rising: ${profile.risingSign}`}>
                  ↑ {ZODIAC_SYMBOLS[profile.risingSign]}
                  <span className="hidden sm:inline"> {profile.risingSign}</span>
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
                className={`flex shrink-0 items-center gap-1.5 rounded-2xl glass-sub px-3 sm:px-3.5 py-2 font-arcade text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                  sfxMuted
                    ? "text-[#9c8ec8] hover:border-white/35 hover:text-white"
                    : "border-[#38f9ff]/55 text-[#38f9ff] bg-[#38f9ff]/10 hover:bg-[#38f9ff]/20"
                }`}
              >
                {sfxMuted ? (
                  <VolumeX className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{sfxMuted ? "SFX Off" : "SFX On"}</span>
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
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onMusicDockRef?: (node: HTMLDivElement | null) => void;
}

export function SidebarNav({
  profile,
  activeTab,
  onSelectTab,
  onMusicDockRef,
}: SidebarNavProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className="hidden md:flex md:flex-col justify-between w-[258px] lg:w-[282px] shrink-0 sticky top-[72px] h-[calc(100vh-72px)] overflow-y-auto glass-rail p-4 lg:p-5 gap-4"
    >
      <div className="space-y-2">
        <p className="px-2.5 pt-1 pb-1 font-arcade text-[11px] font-bold uppercase tracking-widest text-[#b5a7df]">
          ✦ EXPLORE YOUR SKY
        </p>
        {DESKTOP_NAV_ITEMS.map((item, idx) => {
          const isActive = activeTab === item.id;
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
              className={`group w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left border transition-all duration-150 cursor-pointer ${
                isActive
                  ? `${item.activeClass}`
                  : `bg-white/[0.03] text-[#e6defc] border-white/[0.08] ${item.hoverClass}`
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${
                  isActive
                    ? "bg-[#0b071c]/65 border-white/25 shadow-inner"
                    : "bg-[#0b071c]/45 border-white/12"
                }`}
              >
                <NavIcon tab={item.id} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-arcade text-[13.5px] font-bold uppercase leading-tight truncate">
                  {item.label}
                </span>
                <span
                  className={`block mt-0.5 text-[11.5px] font-medium leading-tight truncate ${
                    isActive ? "text-white/85" : "text-[#a99ad6]"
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
            type="button"
            onClick={() => onSelectTab("chart")}
            className="group relative w-full overflow-hidden rounded-2xl glass-sub hover:border-[#c084fc]/60 hover:bg-white/[0.09] p-3.5 text-left transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border border-dashed border-[#ff4fd8]/65 animate-intro-spin"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-1.5 rounded-full border border-[#38f9ff]/45 animate-intro-spin-reverse"
                />
                <TsukiMoonIcon size={22} className="relative" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block font-arcade text-[10px] font-bold uppercase tracking-wider text-[#d4a5ff]">
                  ACTIVE BIRTH CHART
                </span>
                <span className="block mt-0.5 font-display text-[14px] font-extrabold text-white truncate">
                  {profile.name.trim() || `${profile.sunSign} Main`}
                </span>
                <span className="block mt-0.5 font-mono text-[11px] font-bold text-[#cfc3f7] truncate">
                  {ZODIAC_SYMBOLS[profile.sunSign]} {profile.sunSign} ·{" "}
                  {ZODIAC_SYMBOLS[profile.moonSign]} {profile.moonSign}
                </span>
              </div>
            </div>
          </button>
        )}
      </div>
    </aside>
  );
}

export function MobileBottomNav({ activeTab, onSelectTab }: SidebarNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-dock px-2 py-1.5"
    >
      <div className="mx-auto max-w-lg grid grid-cols-5 gap-1">
        {MOBILE_NAV_ITEMS.map((item, idx) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`mobile-nav-${item.id}`}
              type="button"
              data-sfx="custom"
              onClick={() => {
                soundEngine.playMysticalClick("tab", idx);
                onSelectTab(item.id);
              }}
              aria-current={isActive ? "page" : undefined}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-1 transition-all duration-150 cursor-pointer ${
                isActive
                  ? item.activeClass
                  : "border-transparent text-[#c2b3ef] hover:text-white"
              }`}
            >
              <NavIcon tab={item.id} size={18} />
              <span className="font-arcade text-[10.5px] font-bold uppercase leading-none whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
