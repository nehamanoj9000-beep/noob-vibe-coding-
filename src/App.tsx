import { useEffect, useState } from "react";
import { Music, Volume2, VolumeX } from "lucide-react";
import { CosmicEightBall } from "./components/CosmicEightBall";
import { DailyCelebrity } from "./components/DailyCelebrity";
import { DailyRoast } from "./components/DailyRoast";
import { DailySongPlayer } from "./components/DailySongPlayer";
import { DailyVibe } from "./components/DailyVibe";
import { Header, MobileBottomNav, SidebarNav } from "./components/Header";
import { IntroSequence } from "./components/IntroSequence";
import { LoveLife } from "./components/LoveLife";
import { CosmicBackdrop } from "./components/PixelArt";
import { ProfileSetup } from "./components/ProfileSetup";
import { soundEngine, type SoundState } from "./lib/sound";
import {
  clearAllDailyCaches,
  getChartSignature,
} from "./lib/storage";
import type { ActiveTab, UserProfile } from "./types";

function IntroAudioDock({ soundState }: { soundState: SoundState }) {
  const { introMusicMuted, introMusicPlaying, sfxMuted } = soundState;

  return (
    <div className="fixed top-3.5 right-3.5 sm:top-5 sm:right-5 z-50 flex items-center gap-2">
      <button
        id="intro-bgm-toggle-btn"
        type="button"
        data-sfx="silent"
        onClick={() => soundEngine.toggleIntroMusicMuted()}
        aria-label={
          introMusicMuted ? "Turn background music on" : "Turn background music off"
        }
        className={`flex items-center gap-2 rounded-2xl glass-sub px-3.5 py-2 font-arcade text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
          introMusicMuted
            ? "text-[#b7a8df] hover:border-white/35 hover:text-white"
            : "border-[#c8ff2e]/65 bg-[#c8ff2e]/12 text-[#c8ff2e] shadow-[0_0_20px_rgba(200,255,46,0.18)] hover:-translate-y-0.5"
        }`}
      >
        <Music className="h-3.5 w-3.5 shrink-0" />
        <span>{introMusicMuted ? "BGM Off" : "BGM On"}</span>
        {!introMusicMuted && introMusicPlaying && (
          <span aria-hidden="true" className="flex items-end gap-[2px] h-3">
            <span className="w-[2.5px] h-full bg-[#38f9ff] animate-eq-1" />
            <span className="w-[2.5px] h-full bg-[#ff4fd8] animate-eq-2" />
            <span className="w-[2.5px] h-full bg-[#c8ff2e] animate-eq-3" />
          </span>
        )}
      </button>

      <button
        id="intro-sfx-toggle-btn"
        type="button"
        data-sfx="silent"
        onClick={() => soundEngine.toggleSfxMuted()}
        title={sfxMuted ? "Turn sound effects on" : "Turn sound effects off"}
        aria-label={
          sfxMuted ? "Turn sound effects on" : "Turn sound effects off"
        }
        className={`flex items-center gap-1.5 rounded-2xl glass-sub px-3.5 py-2 font-arcade text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
          sfxMuted
            ? "text-[#b7a8df] hover:border-white/35 hover:text-white"
            : "border-[#38f9ff]/60 bg-[#38f9ff]/12 text-[#38f9ff] shadow-[0_0_20px_rgba(56,249,255,0.18)] hover:-translate-y-0.5"
        }`}
      >
        {sfxMuted ? (
          <VolumeX className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{sfxMuted ? "SFX Off" : "SFX On"}</span>
      </button>
    </div>
  );
}

export default function App() {
  const [introDone, setIntroDone] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("daily-roast");
  const [cacheVersion, setCacheVersion] = useState(0);
  const [musicDockEl, setMusicDockEl] = useState<HTMLDivElement | null>(null);
  const [soundState, setSoundState] = useState<SoundState>(() =>
    soundEngine.getState()
  );

  // Keep UI controls synced with the sound engine
  useEffect(() => {
    return soundEngine.subscribe(setSoundState);
  }, []);

  // Meme intro BGM plays on the Intro Sequence + Birth Details onboarding,
  // and fades out automatically once the user reaches the results dashboard.
  const isPreResults = !profile;
  useEffect(() => {
    if (isPreResults) {
      soundEngine.startIntroMemeMusic();
    } else {
      soundEngine.stopIntroMemeMusic(true);
    }
  }, [isPreResults]);

  useEffect(() => {
    return () => {
      soundEngine.stopIntroMemeMusic(false);
    };
  }, []);

  // Global mystical & cute click chime on every button across the app
  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest("button");
      if (!btn || btn.disabled) return;
      const mode = btn.dataset.sfx;
      if (mode === "silent" || mode === "custom") return;
      if (mode === "sparkle") {
        soundEngine.playMysticalClick("sparkle");
      } else {
        soundEngine.playMysticalClick("default");
      }
    };

    document.addEventListener("click", handleGlobalClick, true);
    return () => {
      document.removeEventListener("click", handleGlobalClick, true);
    };
  }, []);

  const handleSaveProfile = (nextProfile: UserProfile) => {
    const wasOnboarding = !profile;
    const prevSig = profile ? getChartSignature(profile) : "";
    const nextSig = getChartSignature(nextProfile);
    if (prevSig && prevSig !== nextSig) {
      clearAllDailyCaches();
      setCacheVersion((prev) => prev + 1);
    }
    setProfile(nextProfile);
    if (wasOnboarding) {
      soundEngine.playPortalLaunch();
      setActiveTab("daily-roast");
    } else {
      soundEngine.playMysticalClick("sparkle");
    }
  };

  const handleClearCache = () => {
    soundEngine.playCacheReset();
    clearAllDailyCaches();
    setCacheVersion((prev) => prev + 1);
  };

  if (!introDone) {
    return (
      <main className="cosmic-stage min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden">
        <CosmicBackdrop />
        <IntroAudioDock soundState={soundState} />
        <IntroSequence onComplete={() => setIntroDone(true)} />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="cosmic-stage min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
        <CosmicBackdrop />
        <IntroAudioDock soundState={soundState} />
        <div className="relative z-10 w-[460px] max-w-[calc(100vw-24px)] rounded-[28px] widget-card overflow-hidden animate-page-enter">
          <Header
            profile={null}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            sfxMuted={soundState.sfxMuted}
            onToggleSfx={() => soundEngine.toggleSfxMuted()}
          />
          <ProfileSetup
            key="onboarding"
            initialProfile={null}
            isOnboarding={true}
            onSave={handleSaveProfile}
          />
        </div>
      </main>
    );
  }

  return (
    <div className="cosmic-stage min-h-screen w-full flex flex-col">
      <CosmicBackdrop />

      <Header
        profile={profile}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        sfxMuted={soundState.sfxMuted}
        onToggleSfx={() => soundEngine.toggleSfxMuted()}
      />

      <div className="relative z-10 flex-1 w-full flex">
        <SidebarNav
          profile={profile}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onMusicDockRef={setMusicDockEl}
        />

        <main className="flex-1 min-w-0 w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-6 sm:py-8 lg:py-10 pb-36 md:pb-12">
          <div
            key={activeTab}
            className="w-full max-w-[1320px] mx-auto animate-page-enter"
          >
            {activeTab === "daily-roast" && (
              <DailyRoast profile={profile} cacheVersion={cacheVersion} />
            )}

            {activeTab === "daily-vibe" && (
              <DailyVibe profile={profile} cacheVersion={cacheVersion} />
            )}

            {activeTab === "celebrity" && (
              <DailyCelebrity profile={profile} cacheVersion={cacheVersion} />
            )}

            {activeTab === "love-life" && (
              <LoveLife profile={profile} cacheVersion={cacheVersion} />
            )}

            {activeTab === "cosmic-8ball" && (
              <CosmicEightBall profile={profile} />
            )}

            {activeTab === "chart" && (
              <ProfileSetup
                key="chart-page"
                initialProfile={profile}
                isOnboarding={false}
                onSave={handleSaveProfile}
                onClearCache={handleClearCache}
              />
            )}
          </div>
        </main>
      </div>

      <DailySongPlayer
        profile={profile}
        cacheVersion={cacheVersion}
        desktopDockContainer={musicDockEl}
      />
      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}
