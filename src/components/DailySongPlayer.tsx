import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronUp,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { fetchDailySong } from "../lib/api";
import {
  getCachedDailySong,
  getChartSignature,
  getTodayFormatted,
  getTodayKey,
  loadAudioPrefs,
  saveAudioPrefs,
  saveCachedDailySong,
} from "../lib/storage";
import type { CachedDailySong, UserProfile } from "../types";
import { MusicDiscPixelIcon } from "./PixelArt";

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (
    videoId: string | { videoId: string; startSeconds?: number }
  ) => void;
  cueVideoById: (
    videoId: string | { videoId: string; startSeconds?: number }
  ) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: {
          data: number;
          target: YTPlayerInstance;
        }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YouTube API failed to initialize"));
      }
    };

    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error("Could not load YouTube player script"));
      };
      document.head.appendChild(script);
    }

    window.setTimeout(() => {
      if (window.YT?.Player) {
        resolve(window.YT);
      }
    }, 3500);
  });

  return ytApiPromise;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

interface DailySongPlayerProps {
  profile: UserProfile;
  cacheVersion: number;
  desktopDockContainer?: HTMLDivElement | null;
}

export function DailySongPlayer({
  profile,
  cacheVersion,
  desktopDockContainer = null,
}: DailySongPlayerProps) {
  const [initialAudio] = useState(() => loadAudioPrefs());
  const [entry, setEntry] = useState<CachedDailySong | null>(() =>
    getCachedDailySong(getTodayKey(), getChartSignature(profile))
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const [playError, setPlayError] = useState<string | null>(null);
  const [usingFallbackAudio, setUsingFallbackAudio] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(initialAudio.volume);
  const [muted, setMuted] = useState(initialAudio.muted);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytLoadedVideoIdRef = useRef<string | null>(null);
  const userPausedRef = useRef(false);
  const isPlayingRef = useRef(false);
  const ytAutoKickDoneRef = useRef<string | null>(null);
  const autoRetryCountRef = useRef(0);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const entryRef = useRef<CachedDailySong | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastTrackRef = useRef<string>("");

  volumeRef.current = volume;
  mutedRef.current = muted;
  entryRef.current = entry;
  isPlayingRef.current = isPlaying;

  const loadSong = useCallback(
    async (
      isReroll: boolean,
      excludeTrack: string,
      controller: AbortController
    ) => {
      const dateKey = getTodayKey();
      const chartSignature = getChartSignature(profile);

      setArtFailed(false);
      setPlayError(null);
      setUsingFallbackAudio(false);
      setCurrentTime(0);
      setDuration(0);

      if (!isReroll) {
        const cached = getCachedDailySong(dateKey, chartSignature);
        if (cached) {
          setEntry(cached);
          lastTrackRef.current = `${cached.song.trackName} ${cached.song.artistName}`;
          setIsLoading(false);
          return;
        }
      }

      setIsLoading(true);
      try {
        const song = await fetchDailySong({
          profile,
          todayFormatted: getTodayFormatted(),
          todayKey: dateKey,
          isReroll,
          excludeTrack,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const nextEntry: CachedDailySong = {
          dateKey,
          chartSignature,
          song,
          generatedAt: Date.now(),
        };
        saveCachedDailySong(nextEntry);
        lastTrackRef.current = `${song.trackName} ${song.artistName}`;
        setEntry(nextEntry);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [profile]
  );

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    autoRetryCountRef.current = 0;
    void loadSong(false, "", controller);

    return () => {
      controller.abort();
    };
  }, [loadSong, cacheVersion]);

  // Sync volume & mute to both YouTube player and fallback audio
  useEffect(() => {
    saveAudioPrefs({ volume, muted });

    const player = ytPlayerRef.current;
    if (player && ytReadyRef.current) {
      try {
        player.setVolume(Math.round(volume * 100));
        if (muted || volume === 0) {
          player.mute();
        } else {
          player.unMute();
        }
      } catch {
        // Ignore transient YT state errors
      }
    }

    const audio = audioRef.current;
    if (audio) {
      audio.volume = muted ? 0 : volume;
      audio.muted = muted;
    }
  }, [volume, muted]);

  // Initialize or cue/load YouTube full-song player whenever videoId changes
  const videoId = entry?.song.youtubeVideoId ?? null;

  useEffect(() => {
    if (!videoId) {
      if (entry?.song.previewUrl) {
        setUsingFallbackAudio(true);
      }
      return;
    }

    let cancelled = false;
    setUsingFallbackAudio(false);
    setPlayError(null);

    const applyVideoToPlayer = (player: YTPlayerInstance, id: string) => {
      if (ytLoadedVideoIdRef.current === id) return;
      ytLoadedVideoIdRef.current = id;
      ytAutoKickDoneRef.current = null;
      setCurrentTime(0);
      setDuration(0);

      try {
        player.setVolume(Math.round(volumeRef.current * 100));
        if (mutedRef.current || volumeRef.current === 0) {
          player.mute();
        } else {
          player.unMute();
        }

        if (!userPausedRef.current) {
          setIsBuffering(true);
          player.loadVideoById({ videoId: id, startSeconds: 0 });
        } else {
          player.cueVideoById({ videoId: id, startSeconds: 0 });
        }
      } catch {
        // Ignore transient player load errors
      }
    };

    if (ytPlayerRef.current && ytReadyRef.current) {
      applyVideoToPlayer(ytPlayerRef.current, videoId);
      return;
    }

    void loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled || !ytHostRef.current) return;

        if (ytPlayerRef.current && ytReadyRef.current) {
          applyVideoToPlayer(ytPlayerRef.current, videoId);
          return;
        }

        ytHostRef.current.innerHTML = "";
        const mountNode = document.createElement("div");
        ytHostRef.current.appendChild(mountNode);

        ytLoadedVideoIdRef.current = videoId;
        ytAutoKickDoneRef.current = null;
        ytPlayerRef.current = new YT.Player(mountNode, {
          height: "1",
          width: "1",
          videoId,
          playerVars: {
            autoplay: userPausedRef.current ? 0 : 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              ytReadyRef.current = true;
              const target = event.target;
              try {
                target.setVolume(Math.round(volumeRef.current * 100));
                if (mutedRef.current || volumeRef.current === 0) {
                  target.mute();
                } else {
                  target.unMute();
                }
                const d = target.getDuration();
                if (Number.isFinite(d) && d > 0) setDuration(d);
                if (!userPausedRef.current) {
                  setIsBuffering(true);
                  target.playVideo();
                }
              } catch {
                // Ignore
              }
            },
            onStateChange: (event) => {
              const state = event.data;
              if (state === 1) {
                // PLAYING
                setIsPlaying(true);
                setIsBuffering(false);
                setPlayError(null);
                const d = event.target.getDuration();
                if (Number.isFinite(d) && d > 0) setDuration(d);
              } else if (state === 2) {
                // PAUSED
                setIsPlaying(false);
                setIsBuffering(false);
              } else if (state === 3) {
                // BUFFERING
                setIsBuffering(true);
              } else if (state === 0) {
                // ENDED (full song finished — no 20s loop!)
                setIsPlaying(false);
                setIsBuffering(false);
                setCurrentTime(0);
              } else if (state === 5 || state === -1) {
                // CUED or UNSTARTED — kick off autoplay once if user has not paused
                setIsPlaying(false);
                setIsBuffering(false);
                const d = event.target.getDuration();
                if (Number.isFinite(d) && d > 0) setDuration(d);
                const currentVid = ytLoadedVideoIdRef.current;
                if (
                  !userPausedRef.current &&
                  currentVid &&
                  ytAutoKickDoneRef.current !== currentVid
                ) {
                  ytAutoKickDoneRef.current = currentVid;
                  try {
                    event.target.playVideo();
                  } catch {
                    // Wait for gesture unlock below
                  }
                }
              }
            },
            onError: () => {
              setIsPlaying(false);
              setIsBuffering(false);
              // Automatically try one fresh full song if a video blocks embedding in this region
              if (autoRetryCountRef.current < 1) {
                autoRetryCountRef.current += 1;
                abortRef.current?.abort();
                const controller = new AbortController();
                abortRef.current = controller;
                void loadSong(true, lastTrackRef.current, controller);
                return;
              }
              if (entryRef.current?.song.previewUrl) {
                setUsingFallbackAudio(true);
                setPlayError(
                  "Full stream blocked in this region—switched to audio fallback."
                );
              } else {
                setPlayError(
                  "This track's stream is region-locked. Tap Swap Track!"
                );
              }
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled && entryRef.current?.song.previewUrl) {
          setUsingFallbackAudio(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [videoId, entry?.song.previewUrl, loadSong]);

  // If browser autoplay policy stalls initial start, resume on the user's next tap/key unless paused
  useEffect(() => {
    if (!entry || isPlaying) return;
    const handleUnlockGesture = (event: Event) => {
      if (userPausedRef.current || isPlayingRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("#song-play-pause-btn")) return;

      if (usingFallbackAudio || !entry.song.youtubeVideoId) {
        const audio = audioRef.current;
        if (audio && entry.song.previewUrl) {
          audio.volume = mutedRef.current ? 0 : volumeRef.current;
          audio.muted = mutedRef.current;
          void audio.play().catch(() => {});
        }
        return;
      }

      const player = ytPlayerRef.current;
      if (player && ytReadyRef.current) {
        try {
          const state = player.getPlayerState();
          if (state !== 1 && state !== 3) {
            player.setVolume(Math.round(volumeRef.current * 100));
            if (mutedRef.current || volumeRef.current === 0) {
              player.mute();
            } else {
              player.unMute();
            }
            player.playVideo();
          }
        } catch {
          // Ignore
        }
      }
    };

    window.addEventListener("pointerdown", handleUnlockGesture, true);
    window.addEventListener("keydown", handleUnlockGesture, true);
    return () => {
      window.removeEventListener("pointerdown", handleUnlockGesture, true);
      window.removeEventListener("keydown", handleUnlockGesture, true);
    };
  }, [entry, isPlaying, usingFallbackAudio]);

  // Cleanup YouTube player on unmount
  useEffect(() => {
    return () => {
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      ytPlayerRef.current = null;
      ytReadyRef.current = false;
      ytLoadedVideoIdRef.current = null;
    };
  }, []);

  // Poll full-song playback progress smoothly
  useEffect(() => {
    if (!isPlaying || usingFallbackAudio) return;
    const id = window.setInterval(() => {
      const player = ytPlayerRef.current;
      if (!player || !ytReadyRef.current) return;
      try {
        const t = player.getCurrentTime();
        const d = player.getDuration();
        if (Number.isFinite(t) && t >= 0) setCurrentTime(t);
        if (Number.isFinite(d) && d > 0) setDuration(d);
      } catch {
        // Ignore polling errors
      }
    }, 400);
    return () => window.clearInterval(id);
  }, [isPlaying, usingFallbackAudio]);

  // Sync & auto-play fallback <audio> source if ever needed
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!usingFallbackAudio || !entry?.song.previewUrl) {
      audio.pause();
      return;
    }
    if (audio.src !== entry.song.previewUrl) {
      audio.src = entry.song.previewUrl;
      audio.volume = mutedRef.current ? 0 : volumeRef.current;
      audio.muted = mutedRef.current;
    }
    if (!userPausedRef.current) {
      void audio.play().catch(() => {
        // Will auto-resume on next pointer gesture via listener above
      });
    }
  }, [usingFallbackAudio, entry?.song.previewUrl]);

  const togglePlay = async () => {
    if (!entry) return;
    setPlayError(null);

    if (usingFallbackAudio || !entry.song.youtubeVideoId) {
      const audio = audioRef.current;
      if (!audio || !entry.song.previewUrl) return;
      if (isPlaying) {
        userPausedRef.current = true;
        audio.pause();
        setIsPlaying(false);
      } else {
        userPausedRef.current = false;
        try {
          audio.volume = muted ? 0 : volume;
          audio.muted = muted;
          await audio.play();
          setIsPlaying(true);
        } catch {
          setPlayError("Tap play again to unlock browser audio.");
          setIsPlaying(false);
        }
      }
      return;
    }

    const player = ytPlayerRef.current;
    if (!player || !ytReadyRef.current) {
      userPausedRef.current = false;
      setIsBuffering(true);
      return;
    }

    try {
      player.setVolume(Math.round(volume * 100));
      if (muted || volume === 0) {
        player.mute();
      } else {
        player.unMute();
      }

      if (isPlaying || isBuffering) {
        userPausedRef.current = true;
        player.pauseVideo();
        setIsPlaying(false);
        setIsBuffering(false);
      } else {
        userPausedRef.current = false;
        setIsBuffering(true);
        player.playVideo();
      }
    } catch {
      setPlayError("Tap play again to start the track.");
      setIsBuffering(false);
    }
  };

  const handleSeek = (nextSeconds: number) => {
    setCurrentTime(nextSeconds);
    if (usingFallbackAudio) {
      const audio = audioRef.current;
      if (audio) audio.currentTime = nextSeconds;
      return;
    }
    const player = ytPlayerRef.current;
    if (player && ytReadyRef.current) {
      try {
        player.seekTo(nextSeconds, true);
      } catch {
        // Ignore seek errors
      }
    }
  };

  const handleRerollSong = () => {
    autoRetryCountRef.current = 0;

    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // Ignore
      }
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setIsBuffering(false);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void loadSong(true, lastTrackRef.current, controller);
  };

  const handleVolumeChange = (nextPercent: number) => {
    const clamped = Math.min(100, Math.max(0, nextPercent)) / 100;
    setVolume(clamped);
    if (clamped === 0) {
      setMuted(true);
    } else if (muted) {
      setMuted(false);
    }
  };

  // Close expanded Song Details sheet on Escape key
  useEffect(() => {
    if (!isExpanded) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded]);

  const displayVolumePercent = muted ? 0 : Math.round(volume * 100);
  const canPlay = Boolean(
    entry?.song.youtubeVideoId || entry?.song.previewUrl
  );
  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const desktopMiniPlayer = (
    <div
      id="sidebar-song-dock"
      className={`group relative overflow-hidden rounded-2xl glass-sub transition-all duration-200 ${
        isExpanded
          ? "border-[#4d9900]/65 dark:border-[#c8ff2e]/70 bg-surface-chip-hover shadow-[0_0_24px_rgba(77,153,0,0.14)] dark:shadow-[0_0_24px_rgba(200,255,46,0.18)]"
          : isPlaying
            ? "border-[#0369a1]/45 dark:border-[#38f9ff]/45 hover:border-[#4d9900]/60 dark:hover:border-[#c8ff2e]/65 hover:bg-surface-chip-hover"
            : "hover:border-edge-strong hover:bg-surface-chip-hover"
      }`}
    >
      <div className="flex items-center gap-2.5 p-2.5">
        {/* Clickable Artwork + Track Info -> Opens Expandable Song Details */}
        <button
          id="open-song-player-btn"
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-label={
            isExpanded
              ? "Close Daily Song details"
              : "Expand Daily Song player to view song details"
          }
          className="flex flex-1 min-w-0 items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none"
        >
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-edge-strong bg-surface-inset shadow-sm">
            {entry?.song.artworkUrl && !artFailed ? (
              <img
                src={entry.song.artworkUrl}
                alt={`${entry.song.trackName} cover art`}
                referrerPolicy="no-referrer"
                onError={() => setArtFailed(true)}
                className="h-full w-full object-cover block"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center bg-[#ede4ff] dark:bg-[#1b1140]/80">
                <MusicDiscPixelIcon size={20} />
              </div>
            )}
            {isPlaying && (
              <span
                aria-hidden="true"
                className="absolute inset-0 flex items-end justify-center gap-[2px] pb-1.5 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
              >
                <span className="w-[2.5px] h-2.5 bg-[#c8ff2e] animate-eq-1" />
                <span className="w-[2.5px] h-3 bg-[#ff4fd8] animate-eq-2" />
                <span className="w-[2.5px] h-2 bg-[#38f9ff] animate-eq-3" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="font-arcade text-[9.5px] font-bold uppercase tracking-wider text-accent-lime truncate">
                {isLoading && !entry
                  ? "TUNING IN..."
                  : isPlaying
                    ? "NOW PLAYING"
                    : "DAILY TRACK"}
              </span>
              <ChevronUp
                className={`h-3 w-3 shrink-0 transition-transform duration-200 ${
                  isExpanded
                    ? "rotate-180 text-accent-lime"
                    : "text-ink-muted group-hover:-translate-y-0.5"
                }`}
              />
            </div>
            <p className="mt-0.5 font-display text-[13px] font-extrabold text-ink leading-tight truncate">
              {entry ? entry.song.trackName : "Curating vibe..."}
            </p>
            <p className="text-[11px] font-medium text-ink-muted leading-tight truncate">
              {entry ? entry.song.artistName : "Tap for details"}
            </p>
          </div>
        </button>

        {/* Direct Interactive Play/Pause Control */}
        <button
          id="sidebar-song-play-btn"
          type="button"
          data-sfx="silent"
          onClick={(e) => {
            e.stopPropagation();
            void togglePlay();
          }}
          disabled={!canPlay}
          aria-label={isPlaying ? "Pause daily song" : "Play daily song"}
          title={isPlaying ? "Pause" : "Play"}
          className="pixel-btn-lime shrink-0 flex h-8 w-8 items-center justify-center rounded-xl cursor-pointer disabled:opacity-40"
        >
          {isBuffering ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
          )}
        </button>
      </div>

      {/* Live Micro Progress Bar */}
      <div className="h-[2.5px] w-full bg-surface-chip-hover overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#38f9ff] via-[#ff4fd8] to-[#c8ff2e] transition-[width] duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Hidden offscreen YouTube IFrame container for full-song playback */}
      <div
        ref={ytHostRef}
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 h-px w-px opacity-0 pointer-events-none overflow-hidden"
      />

      {/* Fallback audio tag (only used if a region blocks YT embed) */}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsPlaying(false);
          setPlayError("Stream unavailable. Tap Swap Track.");
        }}
      />

      {/* Desktop: Mounted directly inside left sidebar right above Active Birth Chart */}
      {desktopDockContainer &&
        createPortal(desktopMiniPlayer, desktopDockContainer)}

      {/* Mobile: Compact interactive bottom-left glass dock (safe-area aware) */}
      {!isExpanded && (
        <div className="md:hidden fixed mobile-mini-player-pos z-40 flex items-center gap-2 rounded-2xl glass-card-strong border-[#4d9900]/45 dark:border-[#c8ff2e]/50 pl-2 pr-2 py-1.5">
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-label="Open Daily Song details"
            className="flex min-h-[40px] items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-edge-strong bg-surface-inset">
              {entry?.song.artworkUrl && !artFailed ? (
                <img
                  src={entry.song.artworkUrl}
                  alt={entry.song.trackName}
                  referrerPolicy="no-referrer"
                  onError={() => setArtFailed(true)}
                  className="h-full w-full object-cover block"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center">
                  <MusicDiscPixelIcon size={16} />
                </div>
              )}
            </div>
            <div className="min-w-0 max-w-[144px] min-[390px]:max-w-[170px]">
              <span className="block font-arcade text-[9.5px] font-bold uppercase text-accent-lime leading-none">
                {isPlaying ? "Playing Track" : "Daily Track"}
              </span>
              <span className="block mt-0.5 text-[12px] font-bold text-ink truncate">
                {entry ? entry.song.trackName : "Loading vibe..."}
              </span>
            </div>
          </button>

          <button
            type="button"
            data-sfx="silent"
            onClick={() => void togglePlay()}
            disabled={!canPlay}
            aria-label={isPlaying ? "Pause daily song" : "Play daily song"}
            className="pixel-btn-lime shrink-0 flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer disabled:opacity-40"
          >
            {isBuffering ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5" />
            )}
          </button>
        </div>
      )}

      {/* Expanded Apple Liquid Glass Song Details Panel (Left-Aligned, Safe-Area & Landscape Scrollable) */}
      {isExpanded && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setIsExpanded(false)}
            className="fixed inset-0 z-40 bg-black/25 dark:bg-black/35 backdrop-blur-[2px]"
          />

          <aside
            id="daily-song-popup"
            aria-label="Daily Curated Full Song Details"
            className="fixed mobile-song-sheet-pos left-3 right-3 sm:right-auto sm:left-4 md:left-[270px] lg:left-[294px] sm:w-[374px] max-w-[calc(100vw-24px)] z-50 rounded-[26px] glass-card-strong overflow-y-auto overscroll-contain animate-pop-in"
          >
            {/* Specular Glass Header Bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 bg-white/85 dark:bg-[#1c133a]/90 backdrop-blur-xl border-b border-edge">
              <div className="flex items-center gap-2 min-w-0">
                <MusicDiscPixelIcon size={16} className="shrink-0" />
                <span className="font-arcade text-[11px] font-bold uppercase text-accent-lime truncate">
                  Daily Track ✦ {entry?.song.vibe_label ?? "Curating"}
                </span>
                {entry?.song.youtubeVideoId && !usingFallbackAudio && (
                  <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-accent-cyan">
                    · FULL
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleRerollSong}
                  disabled={isLoading}
                  title="Swap today's curated track"
                  aria-label="Swap today's curated track"
                  className="flex h-9 w-9 items-center justify-center rounded-xl glass-sub text-accent-cyan hover:border-[#0369a1]/60 dark:hover:border-[#38f9ff]/70 hover:bg-surface-chip-hover cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  title="Close song details"
                  aria-label="Close song details"
                  className="flex h-9 w-9 items-center justify-center rounded-xl glass-sub text-ink-muted hover:border-[#be185d]/60 dark:hover:border-[#ff4fd8]/70 hover:text-ink cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Track Details Body */}
            <div className="p-4 space-y-3.5">
              {isLoading && !entry ? (
                <div className="flex items-center gap-3 py-2">
                  <div className="h-16 w-16 rounded-2xl bg-surface-chip-hover animate-pulse shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-3/4 rounded bg-surface-chip-hover animate-pulse" />
                    <div className="h-3 w-1/2 rounded bg-surface-chip animate-pulse" />
                  </div>
                </div>
              ) : entry ? (
                <>
                  <div className="flex items-start gap-3.5">
                    {/* Luminous Glass Framed Album Cover */}
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-edge-strong bg-surface-inset shadow-[0_8px_24px_rgba(32,18,74,0.16)] dark:shadow-[0_8px_24px_rgba(4,2,14,0.5)]">
                      {entry.song.artworkUrl && !artFailed ? (
                        <img
                          src={entry.song.artworkUrl}
                          alt={`${entry.song.trackName} cover art`}
                          referrerPolicy="no-referrer"
                          onError={() => setArtFailed(true)}
                          className="h-full w-full object-cover block"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-[#ede4ff] dark:bg-[#1b1140]">
                          <MusicDiscPixelIcon size={32} />
                        </div>
                      )}
                      {isPlaying && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1.5 right-1.5 flex items-end gap-[2px] h-4 px-1.5 py-0.5 rounded-lg bg-black/65 backdrop-blur-md border border-white/15"
                        >
                          <span className="w-[2.5px] h-full bg-[#c8ff2e] animate-eq-1" />
                          <span className="w-[2.5px] h-full bg-[#ff4fd8] animate-eq-2" />
                          <span className="w-[2.5px] h-full bg-[#38f9ff] animate-eq-3" />
                        </span>
                      )}
                    </div>

                    {/* Complete Song Info */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-display text-[17px] font-extrabold text-ink leading-snug break-words">
                        {entry.song.trackName}
                      </p>
                      <p className="text-[13px] font-semibold text-accent-cyan truncate">
                        {entry.song.artistName}
                      </p>
                      <p className="pt-0.5 text-[12.5px] font-medium text-ink-2 leading-relaxed">
                        {entry.song.why_this_song}
                      </p>
                    </div>
                  </div>

                  {/* Full-Song Interactive Scrubber */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <span className="w-9 font-mono text-[11px] font-bold text-ink-muted tabular-nums">
                      {formatTime(currentTime)}
                    </span>
                    <input
                      id="song-seek-slider"
                      type="range"
                      min={0}
                      max={duration > 0 ? Math.floor(duration) : 100}
                      value={Math.min(
                        Math.floor(currentTime),
                        duration > 0 ? Math.floor(duration) : 100
                      )}
                      disabled={duration <= 0}
                      onChange={(e) => handleSeek(Number(e.target.value))}
                      aria-label="Song playback position"
                      className="tsuki-slider w-full disabled:opacity-40"
                    />
                    <span className="w-9 text-right font-mono text-[11px] font-bold text-accent-cyan tabular-nums">
                      {duration > 0 ? formatTime(duration) : "--:--"}
                    </span>
                  </div>

                  {playError && (
                    <p className="text-[11.5px] font-bold text-accent-rose">
                      {playError}
                    </p>
                  )}

                  {/* Playback & Volume Controls */}
                  <div className="flex items-center gap-2.5 pt-3 border-t border-edge">
                    <button
                      id="song-play-pause-btn"
                      type="button"
                      data-sfx="silent"
                      onClick={() => void togglePlay()}
                      disabled={!canPlay}
                      aria-label={
                        isPlaying ? "Pause daily song" : "Play full daily song"
                      }
                      className="pixel-btn-lime shrink-0 flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer disabled:opacity-40"
                    >
                      {isBuffering ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 fill-current ml-0.5" />
                      )}
                    </button>

                    <button
                      id="song-mute-btn"
                      type="button"
                      data-sfx="silent"
                      onClick={() => setMuted((prev) => !prev)}
                      aria-label={
                        muted ? "Unmute daily song" : "Mute daily song"
                      }
                      title={muted ? "Unmute" : "Mute"}
                      className={`shrink-0 flex h-10 w-10 items-center justify-center rounded-xl glass-sub transition-colors cursor-pointer ${
                        muted
                          ? "bg-[#e11d48] dark:bg-[#ff2a55]/30 border-[#e11d48] dark:border-[#ff2a55]/70 text-white"
                          : "text-accent-yellow hover:border-[#a16207]/60 dark:hover:border-[#ffe45e]/60"
                      }`}
                    >
                      {muted || volume === 0 ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>

                    <div className="flex-1 flex items-center gap-2 min-w-0">
                      <input
                        id="song-volume-slider"
                        type="range"
                        min={0}
                        max={100}
                        value={displayVolumePercent}
                        onChange={(e) =>
                          handleVolumeChange(Number(e.target.value))
                        }
                        aria-label="Song volume"
                        className="tsuki-slider w-full"
                      />
                      <span className="shrink-0 w-9 text-right font-mono text-[11px] font-bold text-accent-lime tabular-nums">
                        {displayVolumePercent}%
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[13px] text-ink-muted">
                  No track loaded yet. Tap refresh to tune in.
                </p>
              )}
            </div>
          </aside>
        </>
      )}
    </>
  );
}
