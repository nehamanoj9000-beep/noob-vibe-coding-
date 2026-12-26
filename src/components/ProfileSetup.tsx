import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, MapPin, Trash } from "lucide-react";
import { ZODIAC_SYMBOLS } from "../data/constants";
import {
  calculateBigThree,
  resolveBirthCity,
  searchBirthCities,
} from "../lib/astrology";
import { soundEngine } from "../lib/sound";
import type { BigThreeResult, CitySuggestion, UserProfile } from "../types";
import {
  ChartStarPixelIcon,
  MoonPixelIcon,
  RisingPixelIcon,
  SparklePixelIcon,
  SunPixelIcon,
} from "./PixelArt";

interface ProfileSetupProps {
  initialProfile: UserProfile | null;
  isOnboarding: boolean;
  onSave: (profile: UserProfile) => void;
  onClearCache?: () => void;
}

export function ProfileSetup({
  initialProfile,
  isOnboarding,
  onSave,
  onClearCache,
}: ProfileSetupProps) {
  const [step, setStep] = useState<"birth" | "identity">(
    isOnboarding ? "birth" : "identity"
  );
  const [birthDate, setBirthDate] = useState(
    initialProfile?.birthDate ?? ""
  );
  const [birthTime, setBirthTime] = useState(
    initialProfile?.birthTime ?? ""
  );
  const [birthPlace, setBirthPlace] = useState(
    initialProfile?.birthPlace ?? ""
  );
  const [selectedCity, setSelectedCity] = useState<CitySuggestion | null>(
    initialProfile?.birthPlace
      ? {
          label: initialProfile.birthPlace,
          city:
            initialProfile.birthPlace.split(",")[0] ?? initialProfile.birthPlace,
          country: "",
          latitude: initialProfile.latitude,
          longitude: initialProfile.longitude,
          timezone: initialProfile.timezone,
        }
      : null
  );
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [bigThree, setBigThree] = useState<BigThreeResult | null>(() =>
    initialProfile
      ? {
          sunSign: initialProfile.sunSign,
          moonSign: initialProfile.moonSign,
          risingSign: initialProfile.risingSign,
          sunDegree: initialProfile.sunDegree ?? 0,
          moonDegree: initialProfile.moonDegree ?? 0,
          risingDegree: initialProfile.risingDegree ?? 0,
        }
      : null
  );
  const [name, setName] = useState(initialProfile?.name ?? "");
  const [cacheCleared, setCacheCleared] = useState(false);
  const searchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (step !== "birth" || !dropdownOpen) return;
    const timer = window.setTimeout(async () => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      try {
        const results = await searchBirthCities(birthPlace, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(results);
        }
      } catch {
        // Ignore aborted lookups
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      searchAbortRef.current?.abort();
    };
  }, [birthPlace, dropdownOpen, step]);

  const handleBirthSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!birthDate) {
      soundEngine.playBonk();
      setError("Drop your birth date so Tsuki knows which sky to blame.");
      return;
    }
    if (!birthTime) {
      soundEngine.playBonk();
      setError("Enter your birth time (use 12:00 if unsure).");
      return;
    }
    if (!birthPlace.trim()) {
      soundEngine.playBonk();
      setError("Enter your birth city so we can calculate your Rising sign.");
      return;
    }

    setIsCalculating(true);
    try {
      const city = await resolveBirthCity(birthPlace, selectedCity);
      setSelectedCity(city);
      setBirthPlace(city.label);
      const calculated = calculateBigThree({
        birthDate,
        birthTime,
        latitude: city.latitude,
        longitude: city.longitude,
        timezone: city.timezone,
      });
      setBigThree(calculated);
      setDropdownOpen(false);
      soundEngine.playBigThreeReveal();
      setStep("identity");
    } catch {
      soundEngine.playBonk();
      setError(
        "Could not calculate your chart. Check your birth details and try again."
      );
    } finally {
      setIsCalculating(false);
    }
  };

  const handleIdentitySubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!bigThree) {
      setStep("birth");
      return;
    }
    onSave({
      name: name.trim(),
      birthDate,
      birthTime,
      birthPlace: selectedCity?.label || birthPlace.trim() || "Earth",
      latitude: selectedCity?.latitude ?? initialProfile?.latitude ?? 19.076,
      longitude: selectedCity?.longitude ?? initialProfile?.longitude ?? 72.8777,
      timezone: selectedCity?.timezone ?? initialProfile?.timezone ?? "UTC",
      sunSign: bigThree.sunSign,
      moonSign: bigThree.moonSign,
      risingSign: bigThree.risingSign,
      sunDegree: bigThree.sunDegree,
      moonDegree: bigThree.moonDegree,
      risingDegree: bigThree.risingDegree,
    });
    if (!isOnboarding) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2200);
    }
  };

  if (step === "birth") {
    return (
      <section
        aria-label="Enter birth details"
        className={`${isOnboarding ? "p-6" : ""} space-y-5 animate-pop-in`}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#ff4fd8] text-[#0b071c] font-arcade text-xs font-bold tracking-wider pixel-sticker -rotate-1">
              {isOnboarding
                ? "STEP 1/2 ✦ BIRTH RECEIPTS"
                : "UPDATE BIRTH RECEIPTS"}
            </span>
            {!isOnboarding && bigThree && (
              <button
                type="button"
                onClick={() => setStep("identity")}
                className="text-xs font-bold text-[#38f9ff] hover:underline cursor-pointer"
              >
                Back to chart →
              </button>
            )}
          </div>
          <h2 className="font-display text-[26px] sm:text-[28px] font-extrabold tracking-tight text-white leading-[1.15] text-balance">
            Who are we blaming today?
          </h2>
          <p className="text-[14px] text-[#d2c5fa] font-medium leading-snug">
            Drop your spawn details. Tsuki auto-calculates your Sun, Moon &amp;
            Rising.
          </p>
        </div>

        <form onSubmit={handleBirthSubmit} className="space-y-4 max-w-xl">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="birth-date-input"
                className="block mb-1.5 font-arcade text-xs font-bold uppercase tracking-wider text-[#ffe45e]"
              >
                Date of Birth
              </label>
              <input
                id="birth-date-input"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                required
                className="pixel-input w-full rounded-xl px-3 py-2.5 text-[13.5px] font-mono font-bold text-white"
              />
            </div>

            <div>
              <label
                htmlFor="birth-time-input"
                className="block mb-1.5 font-arcade text-xs font-bold uppercase tracking-wider text-[#38f9ff]"
              >
                Time of Birth
              </label>
              <input
                id="birth-time-input"
                type="time"
                value={birthTime}
                onChange={(e) => setBirthTime(e.target.value)}
                required
                className="pixel-input w-full rounded-xl px-3 py-2.5 text-[13.5px] font-mono font-bold text-white"
              />
            </div>
          </div>

          <div className="relative">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="birth-place-input"
                className="font-arcade text-xs font-bold uppercase tracking-wider text-[#c8ff2e]"
              >
                Place of Birth
              </label>
              {selectedCity && (
                <span className="text-xs font-mono text-[#38f9ff]">
                  {selectedCity.timezone}
                </span>
              )}
            </div>

            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#ff4fd8]" />
              <input
                id="birth-place-input"
                type="text"
                value={birthPlace}
                onFocus={() => setDropdownOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setDropdownOpen(false), 180);
                }}
                onChange={(e) => {
                  setBirthPlace(e.target.value);
                  setSelectedCity(null);
                  setDropdownOpen(true);
                }}
                placeholder="City, Country (e.g. Mumbai, NYC, Tokyo)"
                autoComplete="off"
                required
                className="pixel-input w-full rounded-xl pl-9 pr-3 py-2.5 text-[14px] font-semibold text-white placeholder:font-medium placeholder:text-[#8678b5]"
              />
            </div>

            {dropdownOpen && suggestions.length > 0 && (
              <ul
                role="listbox"
                aria-label="Matching birth cities"
                className="absolute z-30 mt-1.5 w-full max-h-44 overflow-y-auto rounded-2xl glass-card-strong divide-y divide-white/10"
              >
                {suggestions.map((city) => (
                  <li key={`${city.label}-${city.latitude}`}>
                    <button
                      type="button"
                      data-sfx="custom"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        soundEngine.playMysticalClick("bubble");
                        setSelectedCity(city);
                        setBirthPlace(city.label);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[#ff4fd8]/20 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="text-[13px] font-bold text-white truncate">
                        {city.label}
                      </span>
                      <span className="shrink-0 text-xs font-mono text-[#c8ff2e]">
                        {city.timezone}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-1.5 text-xs text-[#a696d6]">
              Used locally for exact latitude, longitude &amp; Rising sign math.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#ff2a55]/15 border-2 border-[#ff2a55] px-3.5 py-2.5 text-[13px] font-bold text-[#ffb4c4]"
            >
              {error}
            </p>
          )}

          <button
            id="calculate-big-three-btn"
            type="submit"
            disabled={isCalculating}
            className="pixel-btn-lime w-full flex items-center justify-center gap-2 rounded-xl py-3 px-4 font-arcade text-sm font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60"
          >
            <span>
              {isCalculating ? "READING THE SKY..." : "REVEAL MY BIG THREE"}
            </span>
            <ArrowRight className="h-4 w-4 stroke-[2.5]" />
          </button>
        </form>
      </section>
    );
  }

  return (
    <section
      aria-label={isOnboarding ? "Big Three reveal and name" : "My Chart"}
      className={`${
        isOnboarding ? "p-6 space-y-5" : "space-y-6 lg:space-y-7"
      } animate-pop-in`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ChartStarPixelIcon
              size={isOnboarding ? 20 : 22}
              className="animate-float-bouncy"
            />
            <span className="font-arcade text-xs sm:text-[13px] font-bold uppercase tracking-wider text-[#c084fc]">
              {isOnboarding
                ? "STEP 2/2 ✦ BIG THREE LOCKED"
                : "MY CHART ✦ COSMIC RECEIPTS"}
            </span>
          </div>
          <h2
            className={`font-display font-extrabold tracking-tight text-white leading-[1.1] flex items-center gap-2.5 ${
              isOnboarding
                ? "text-[26px] sm:text-[30px]"
                : "text-[28px] sm:text-[34px] lg:text-[40px]"
            }`}
          >
            <span>Your Cosmic Receipts</span>
            <SparklePixelIcon
              size={isOnboarding ? 16 : 20}
              color="#ffe45e"
              className="animate-pixel-twinkle"
            />
          </h2>
        </div>

        <button
          id="edit-birth-info-btn"
          type="button"
          onClick={() => setStep("birth")}
          className="inline-flex items-center gap-2 rounded-2xl glass-sub border-[#38f9ff]/45 px-4 py-2.5 text-xs sm:text-[13px] font-bold text-[#38f9ff] hover:bg-[#38f9ff]/18 hover:border-[#38f9ff]/80 transition-all cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
          <span>Edit Birth Info</span>
        </button>
      </div>

      {bigThree && (
        <div
          className={`grid grid-cols-3 ${
            isOnboarding ? "gap-3.5" : "gap-4 lg:gap-6"
          }`}
        >
          <div
            className={`animate-stagger-1 rounded-3xl glass-tint-yellow text-center pixel-card-hover ${
              isOnboarding ? "px-3 py-4" : "px-4 py-6 sm:py-8"
            }`}
          >
            <div className="flex justify-center mb-2.5">
              <SunPixelIcon
                size={isOnboarding ? 28 : 40}
                className="animate-float-bouncy"
              />
            </div>
            <span className="block font-arcade text-xs sm:text-[13px] font-bold text-[#ffe45e] uppercase">
              SUN {ZODIAC_SYMBOLS[bigThree.sunSign]}
            </span>
            <span
              id="calculated-sun-sign"
              className={`block mt-1 font-display font-extrabold tracking-tight text-white ${
                isOnboarding
                  ? "text-[17px] sm:text-[19px]"
                  : "text-[20px] sm:text-[26px]"
              }`}
            >
              {bigThree.sunSign}
            </span>
          </div>

          <div
            className={`animate-stagger-2 rounded-3xl glass-tint-cyan text-center pixel-card-hover ${
              isOnboarding ? "px-3 py-4" : "px-4 py-6 sm:py-8"
            }`}
          >
            <div className="flex justify-center mb-2.5">
              <MoonPixelIcon
                size={isOnboarding ? 28 : 40}
                className="animate-float-bouncy"
              />
            </div>
            <span className="block font-arcade text-xs sm:text-[13px] font-bold text-[#38f9ff] uppercase">
              MOON {ZODIAC_SYMBOLS[bigThree.moonSign]}
            </span>
            <span
              id="calculated-moon-sign"
              className={`block mt-1 font-display font-extrabold tracking-tight text-white ${
                isOnboarding
                  ? "text-[17px] sm:text-[19px]"
                  : "text-[20px] sm:text-[26px]"
              }`}
            >
              {bigThree.moonSign}
            </span>
          </div>

          <div
            className={`animate-stagger-3 rounded-3xl glass-tint-lime text-center pixel-card-hover ${
              isOnboarding ? "px-3 py-4" : "px-4 py-6 sm:py-8"
            }`}
          >
            <div className="flex justify-center mb-2.5">
              <RisingPixelIcon
                size={isOnboarding ? 28 : 40}
                className="animate-float-bouncy"
              />
            </div>
            <span className="block font-arcade text-xs sm:text-[13px] font-bold text-[#c8ff2e] uppercase">
              RISING {ZODIAC_SYMBOLS[bigThree.risingSign]}
            </span>
            <span
              id="calculated-rising-sign"
              className={`block mt-1 font-display font-extrabold tracking-tight text-white ${
                isOnboarding
                  ? "text-[17px] sm:text-[19px]"
                  : "text-[20px] sm:text-[26px]"
              }`}
            >
              {bigThree.risingSign}
            </span>
          </div>
        </div>
      )}

      <form
        onSubmit={handleIdentitySubmit}
        className={
          isOnboarding
            ? "space-y-4 max-w-xl"
            : "animate-stagger-4 rounded-[28px] glass-card p-6 sm:p-8 space-y-5 max-w-2xl"
        }
      >
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="user-name-input"
              className="font-arcade text-xs font-bold uppercase tracking-wider text-[#ff7be2]"
            >
              Your Name / Alias
            </label>
            <span className="font-mono text-[11px] font-bold text-[#c7b9f5]">
              Optional
            </span>
          </div>
          <input
            id="user-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="What should Tsuki call you? (e.g. Riya)"
            maxLength={40}
            className="pixel-input w-full rounded-2xl px-4 py-3 text-[15px] font-semibold text-white placeholder:font-medium placeholder:text-[#988ac4]"
          />
        </div>

        <div className="rounded-2xl glass-sub px-4 py-3 text-[13px] font-mono text-[#d0c3f7] flex items-center justify-between gap-2">
          <span className="truncate">
            {birthDate} · {birthTime}
          </span>
          <span className="shrink-0 text-[#38f9ff] truncate max-w-[220px]">
            {(selectedCity?.label || birthPlace).split(",")[0]}
          </span>
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-3.5">
          <button
            id="lock-in-chart-btn"
            type="submit"
            data-sfx="custom"
            className="pixel-btn-pink flex-1 min-w-[200px] flex items-center justify-center gap-2 rounded-2xl py-3.5 px-5 font-arcade text-sm font-bold uppercase tracking-wide cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4 stroke-[3]" />
                <span>Chart Updated</span>
              </>
            ) : (
              <span>
                {isOnboarding ? "Lock in my chart ✦" : "Save Chart Changes ✦"}
              </span>
            )}
          </button>

          {!isOnboarding && onClearCache && (
            <button
              id="clear-cache-btn"
              type="button"
              data-sfx="custom"
              onClick={() => {
                onClearCache();
                setCacheCleared(true);
                window.setTimeout(() => setCacheCleared(false), 2200);
              }}
              className="inline-flex items-center gap-2 rounded-2xl glass-sub px-5 py-3.5 text-xs sm:text-[13px] font-bold text-[#dcd1fc] hover:border-[#ffe45e]/60 hover:text-[#ffe45e] hover:bg-white/[0.08] transition-all cursor-pointer"
            >
              <Trash className="h-4 w-4" />
              <span>
                {cacheCleared
                  ? "All daily reads reset!"
                  : "Refresh all daily reads"}
              </span>
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
