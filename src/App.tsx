import { useCallback, useEffect, useState } from "react";
import { Music, Volume2, VolumeX, X } from "lucide-react";
import { CosmicEightBall } from "./components/CosmicEightBall";
import { DailyCelebrity } from "./components/DailyCelebrity";
import { DailyRoast } from "./components/DailyRoast";
import { DailySongPlayer } from "./components/DailySongPlayer";
import { DailyVibe } from "./components/DailyVibe";
import { FriendsTab } from "./components/FriendsTab";
import { Header, MobileBottomNav, SidebarNav, ThemeToggleSwitch } from "./components/Header";
import { IntroSequence } from "./components/IntroSequence";
import { LoveLife } from "./components/LoveLife";
import { CosmicBackdrop, TsukiMoonIcon } from "./components/PixelArt";
import { ProfileSetup } from "./components/ProfileSetup";
import { StreaksTab } from "./components/StreaksTab";
import { useAuth } from "./context/AuthContext";
import { soundEngine, type SoundState } from "./lib/sound";
import {
  clearAllDailyCaches,
  getChartSignature,
  pruneStaleCaches,
} from "./lib/storage";
import { getPartForDay } from "./lib/streaks";
import { applyThemeMode, loadThemeMode, type ThemeMode } from "./lib/theme";
import type { ActiveTab, UserProfile } from "./types";

function IntroAudioDock({
  soundState,
  theme,
  onToggleTheme,
}: {
  soundState: SoundState;
  theme: ThemeMode;
  onToggleTheme: () => void;
}) {
  const { introMusicMuted, introMusicPlaying, sfxMuted } = soundState;

  return (
    <div className="fixed safe-audio-dock z-50 flex items-center gap-1.5 sm:gap-2">
      <ThemeToggleSwitch theme={theme} onToggle={onToggleTheme} compact />

      <button
        id="intro-bgm-toggle-btn"
        type="button"
        data-sfx="silent"
        onClick={() => soundEngine.toggleIntroMusicMuted()}
        aria-label={
          introMusicMuted
            ? "Turn background music on"
            : "Turn background music off"
        }
        className={`flex min-h-[40px] items-center gap-1.5 sm:gap-2 rounded-2xl glass-sub px-3 sm:px-3.5 py-2 font-arcade text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap ${
          introMusicMuted
            ? "text-ink-faint hover:border-edge-strong hover:text-ink"
            : "border-[#4d7c0f]/50 dark:border-[#c8ff2e]/65 bg-[#84cc16]/12 dark:bg-[#c8ff2e]/12 text-accent-lime shadow-[0_0_20px_rgba(200,255,46,0.18)] hover:-translate-y-0.5"
        }`}
      >
        <Music className="h-3.5 w-3.5 shrink-0" />
        <span>{introMusicMuted ? "BGM Off" : "BGM On"}</span>
        {!introMusicMuted && introMusicPlaying && (
          <span aria-hidden="true" className="flex items-end gap-[2px] h-3">
            <span className="w-[2.5px] h-full bg-[#0284c7] dark:bg-[#38f9ff] animate-eq-1" />
            <span className="w-[2.5px] h-full bg-[#db2777] dark:bg-[#ff4fd8] animate-eq-2" />
            <span className="w-[2.5px] h-full bg-[#4d7c0f] dark:bg-[#c8ff2e] animate-eq-3" />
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
        className={`flex min-h-[40px] items-center gap-1.5 rounded-2xl glass-sub px-3 sm:px-3.5 py-2 font-arcade text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap ${
          sfxMuted
            ? "text-ink-faint hover:border-edge-strong hover:text-ink"
            : "border-[#0284c7]/45 dark:border-[#38f9ff]/60 bg-[#0ea5e9]/10 dark:bg-[#38f9ff]/12 text-accent-cyan shadow-[0_0_20px_rgba(56,249,255,0.18)] hover:-translate-y-0.5"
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
  const {
    authReady,
    user,
    savedProfile,
    authError,
    friends,
    streakData,
    streakCheckedInThisSession,
    incomingFriendRequests,
    incomingRescueRequests,
    outgoingRescueRequests,
    dismissStreakBanner,
    signInWithGoogle,
    signOutAccount,
    ensureDailyStreakCheckIn,
    claimApprovedRescue,
  } = useAuth();

  const [introDone, setIntroDone] = useState(false);
  const [onboardingSession, setOnboardingSession] = useState(0);
  const [guestProfile, setGuestProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("daily-roast");
  const [friendsInitialSubTab, setFriendsInitialSubTab] = useState<
    "list" | "add" | "requests" | "rescues" | undefined
  >(undefined);
  const [friendsInitialFriendId, setFriendsInitialFriendId] = useState<
    string | null
  >(null);
  const [claimingGlobalRescueId, setClaimingGlobalRescueId] = useState<
    string | null
  >(null);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [musicDockEl, setMusicDockEl] = useState<HTMLDivElement | null>(null);
  const [soundState, setSoundState] = useState<SoundState>(() =>
    soundEngine.getState()
  );
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());

  useEffect(() => {
    applyThemeMode(theme);
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const profile = savedProfile ?? guestProfile;
  const pendingIncomingFriendsAlertsCount =
    incomingFriendRequests.filter((r) => {
      if (r.status !== "pending") return false;
      return !friends.some(
        (f) =>
          (r.senderUid && f.friendUid === r.senderUid) ||
          (r.senderFriendCode && f.friendCode === r.senderFriendCode)
      );
    }).length +
    incomingRescueRequests.filter((r) => r.status === "pending").length;
  const firstApprovedRescue =
    outgoingRescueRequests.find((r) => r.status === "approved") ?? null;

  // Sweep legacy / expired localStorage caches once on startup
  useEffect(() => {
    pruneStaleCaches();
  }, []);

  // Keep UI controls synced with the sound engine
  useEffect(() => {
    return soundEngine.subscribe(setSoundState);
  }, []);

  // Automatically record today's daily streak check-in whenever the user enters the app
  useEffect(() => {
    if (authReady && profile) {
      void ensureDailyStreakCheckIn();
    }
  }, [authReady, profile, ensureDailyStreakCheckIn]);

  // Reset scroll cleanly to top when switching tabs
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [activeTab]);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    if (tab === "friends") {
      setFriendsInitialSubTab(undefined);
      setFriendsInitialFriendId(null);
    }
    setActiveTab(tab);
  }, []);

  // Meme intro BGM plays on the Intro Sequence + Birth Details onboarding,
  // and fades out automatically once the user reaches the results dashboard.
  const isAuthChecking = !authReady;
  const isPreResults = !isAuthChecking && !profile;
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
    if (!user) {
      setGuestProfile(nextProfile);
    } else {
      setGuestProfile(null);
    }
    if (wasOnboarding) {
      soundEngine.playPortalLaunch();
      setActiveTab("daily-roast");
    } else {
      soundEngine.playMysticalClick("sparkle");
    }
  };

  const handleQuickIntroSignIn = async () => {
    const outcome = await signInWithGoogle();
    if (!outcome) return;
    if (outcome.profile) {
      soundEngine.playPortalLaunch();
      setActiveTab("daily-roast");
    } else {
      soundEngine.playMysticalClick("sparkle");
      setIntroDone(true);
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setGuestProfile(null);
    setActiveTab("daily-roast");
    setCacheVersion((prev) => prev + 1);
    setOnboardingSession((prev) => prev + 1);
    setIntroDone(true);
  };

  const handleClearCache = () => {
    soundEngine.playCacheReset();
    clearAllDailyCaches();
    setCacheVersion((prev) => prev + 1);
  };

  const now = new Date();
  const todayDrop = getPartForDay(now.getMonth(), now.getDate());

  if (isAuthChecking) {
    return (
      <main className="cosmic-stage min-h-dvh-safe w-full flex flex-col items-center justify-center p-6 text-center gap-4">
        <CosmicBackdrop />
        <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-3xl glass-card border-edge-strong animate-float-bouncy">
          <TsukiMoonIcon size={46} />
        </div>
        <p className="relative z-10 font-arcade text-xs sm:text-sm font-bold uppercase tracking-widest text-ink-2">
          Checking your cosmic account...
        </p>
      </main>
    );
  }

  if (!profile && !user && !introDone) {
    return (
      <main className="cosmic-stage min-h-dvh-safe w-full flex items-center justify-center px-4 pt-16 pb-8 sm:p-6 overflow-x-hidden">
        <CosmicBackdrop />
        <IntroAudioDock
          soundState={soundState}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
        <IntroSequence
          onComplete={() => setIntroDone(true)}
          onQuickSignIn={handleQuickIntroSignIn}
          authError={authError}
        />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="cosmic-stage min-h-dvh-safe w-full flex items-center justify-center px-3 pt-16 pb-8 sm:p-6">
        <CosmicBackdrop />
        <IntroAudioDock
          soundState={soundState}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
        <div className="relative z-10 w-[560px] max-w-[calc(100vw-24px)] rounded-[28px] widget-card overflow-hidden animate-page-enter">
          <Header
            profile={null}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            sfxMuted={soundState.sfxMuted}
            onToggleSfx={() => soundEngine.toggleSfxMuted()}
          />
          <ProfileSetup
            key={`onboarding-${onboardingSession}`}
            initialProfile={null}
            isOnboarding={true}
            onSave={handleSaveProfile}
          />
        </div>
      </main>
    );
  }

  return (
    <div className="cosmic-stage min-h-dvh-safe w-full flex flex-col">
      <CosmicBackdrop />

      <Header
        profile={profile}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        sfxMuted={soundState.sfxMuted}
        onToggleSfx={() => soundEngine.toggleSfxMuted()}
        currentStreak={streakData.currentStreak}
        onOpenFriendVibe={(friendId) => {
          setFriendsInitialSubTab("list");
          setFriendsInitialFriendId(friendId);
          setActiveTab("friends");
        }}
        onOpenFriendsRequests={() => {
          setFriendsInitialFriendId(null);
          setFriendsInitialSubTab("requests");
          setActiveTab("friends");
        }}
        onOpenStreaks={() => setActiveTab("streaks")}
      />

      <div className="relative z-10 flex-1 w-full flex">
        <SidebarNav
          profile={profile}
          accountEmail={user?.email ?? null}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onMusicDockRef={setMusicDockEl}
          friendsCount={friends.length}
          currentStreak={streakData.currentStreak}
          pendingRescuesCount={pendingIncomingFriendsAlertsCount}
        />

        <main className="flex-1 min-w-0 w-full px-3.5 sm:px-6 lg:px-10 xl:px-14 pt-5 sm:pt-8 lg:pt-10 mobile-workspace-pb">
          {/* Approved Friend Streak Rescue Ready to Claim Banner */}
          {firstApprovedRescue && activeTab !== "streaks" && (
            <div className="w-full max-w-[1320px] mx-auto mb-5 rounded-2xl glass-tint-lime border-[#4d7c0f]/45 dark:border-[#c8ff2e]/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pop-in">
              <div className="min-w-0">
                <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-accent-lime">
                  FRIEND STREAK RESCUE APPROVED ✦
                </span>
                <p className="text-xs sm:text-sm font-bold text-ink">
                  {firstApprovedRescue.helperName} restored your{" "}
                  {firstApprovedRescue.buildWeekLabel} streak (
                  {firstApprovedRescue.missedDates.length} missed{" "}
                  {firstApprovedRescue.missedDates.length === 1
                    ? "day"
                    : "days"}
                  )!
                </p>
              </div>
              <button
                type="button"
                data-sfx="custom"
                disabled={claimingGlobalRescueId === firstApprovedRescue.id}
                onClick={async () => {
                  setClaimingGlobalRescueId(firstApprovedRescue.id);
                  try {
                    await claimApprovedRescue(firstApprovedRescue);
                    soundEngine.playObjectBuiltFanfare();
                    setActiveTab("streaks");
                  } catch {
                    soundEngine.playBonk();
                  } finally {
                    setClaimingGlobalRescueId(null);
                  }
                }}
                className="shrink-0 min-h-[40px] rounded-xl pixel-btn-lime px-4 py-2 font-arcade text-xs font-bold uppercase cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {claimingGlobalRescueId === firstApprovedRescue.id
                  ? "Restoring..."
                  : "Claim Restored Streak"}
              </button>
            </div>
          )}

          {/* Daily Streak Check-In Reward Drop Banner */}
          {streakCheckedInThisSession && activeTab !== "streaks" && (
            <div className="w-full max-w-[1320px] mx-auto mb-5 rounded-2xl glass-tint-yellow border-[#ca8a04]/45 dark:border-[#ffe45e]/55 px-4 py-3 flex items-center justify-between gap-3 animate-pop-in">
              <button
                type="button"
                data-sfx="custom"
                onClick={() => {
                  soundEngine.playStreakSparkle();
                  dismissStreakBanner();
                  setActiveTab("streaks");
                }}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span className="text-xl shrink-0" aria-hidden="true">
                  🔥
                </span>
                <span className="min-w-0">
                  <span className="block font-arcade text-[10.5px] font-bold uppercase tracking-wider text-accent-yellow">
                    {streakData.currentStreak}-DAY STREAK ACTIVE · PART DROPPED
                  </span>
                  <span className="block text-xs sm:text-sm font-bold text-ink truncate">
                    Unlocked{" "}
                    <span className="text-accent-lime">{todayDrop.partName}</span>{" "}
                    for {todayDrop.weekSpec.name} — tap to view workshop →
                  </span>
                </span>
              </button>
              <button
                type="button"
                aria-label="Dismiss streak notice"
                onClick={dismissStreakBanner}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-accent-yellow hover:bg-surface-chip-hover cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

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

            {activeTab === "friends" && (
              <FriendsTab
                profile={profile}
                initialSubTab={friendsInitialSubTab}
                initialFriendId={friendsInitialFriendId}
                onConsumeInitialTarget={() => {
                  setFriendsInitialSubTab(undefined);
                  setFriendsInitialFriendId(null);
                }}
                onOpenStreaksTab={() => setActiveTab("streaks")}
              />
            )}

            {activeTab === "streaks" && (
              <StreaksTab
                onOpenFriendsTab={(sub) => {
                  setFriendsInitialFriendId(null);
                  setFriendsInitialSubTab(sub ?? "list");
                  setActiveTab("friends");
                }}
              />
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
                key={`chart-page-${user?.uid ?? "guest"}`}
                initialProfile={profile}
                isOnboarding={false}
                onSave={handleSaveProfile}
                onClearCache={handleClearCache}
                onSignOut={handleSignOut}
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
      <MobileBottomNav
        profile={profile}
        accountEmail={user?.email ?? null}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        currentStreak={streakData.currentStreak}
        pendingRescuesCount={pendingIncomingFriendsAlertsCount}
      />
    </div>
  );
}
