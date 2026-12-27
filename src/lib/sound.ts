// Synthesized Web Audio engine for BLAME TSUKI:
// - Bouncy meme BGM loop (intro + birth-details onboarding until results appear)
// - Mystical & cute celestial sparkle button clicks
// - Comedic contextual SFX across readings, reveals, 8-ball verdicts & reactions

const SFX_PREF_KEY = "blame_tsuki_sfx_muted_v1";

type SoundListener = (state: SoundState) => void;

export interface SoundState {
  sfxMuted: boolean;
  introMusicPlaying: boolean;
  introMusicMuted: boolean;
  needsGestureUnlock: boolean;
}

class TsukiSoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private introMusicMuted = false;
  private introMusicDesired = false;
  private introMusicPlaying = false;
  private needsGestureUnlock = false;

  private introMasterGain: GainNode | null = null;
  private introTimer: number | null = null;
  private introStep = 0;
  private clickNoteIdx = 0;
  private listeners = new Set<SoundListener>();
  private unlockBound = false;

  constructor() {
    if (typeof window !== "undefined") {
      try {
        this.sfxMuted = window.localStorage.getItem(SFX_PREF_KEY) === "1";
      } catch {
        this.sfxMuted = false;
      }
    }
  }

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): SoundState {
    return {
      sfxMuted: this.sfxMuted,
      introMusicPlaying: this.introMusicPlaying,
      introMusicMuted: this.introMusicMuted,
      needsGestureUnlock: this.needsGestureUnlock,
    };
  }

  private emit() {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public unlockAndResume(): boolean {
    const ctx = this.getAudioContext();
    if (!ctx) return false;

    if (ctx.state === "suspended") {
      void ctx
        .resume()
        .then(() => {
          this.needsGestureUnlock = false;
          if (
            this.introMusicDesired &&
            !this.introMusicMuted &&
            !this.introMusicPlaying
          ) {
            this.startIntroScheduler();
          }
          this.emit();
        })
        .catch(() => {
          this.needsGestureUnlock = true;
          this.emit();
        });
    } else {
      this.needsGestureUnlock = false;
      if (
        this.introMusicDesired &&
        !this.introMusicMuted &&
        !this.introMusicPlaying
      ) {
        this.startIntroScheduler();
      }
    }

    return ctx.state === "running";
  }

  private bindAutoUnlock() {
    if (typeof window === "undefined" || this.unlockBound) return;
    this.unlockBound = true;

    const handleGesture = () => {
      this.unlockAndResume();
      const ctx = this.ctx;
      if (ctx && ctx.state === "running") {
        window.removeEventListener("pointerdown", handleGesture, true);
        window.removeEventListener("keydown", handleGesture, true);
        this.unlockBound = false;
      }
    };

    window.addEventListener("pointerdown", handleGesture, true);
    window.addEventListener("keydown", handleGesture, true);
  }

  public setSfxMuted(muted: boolean) {
    this.sfxMuted = muted;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SFX_PREF_KEY, muted ? "1" : "0");
      } catch {
        // Ignore storage restrictions
      }
    }
    this.emit();
  }

  public toggleSfxMuted() {
    this.setSfxMuted(!this.sfxMuted);
    if (!this.sfxMuted) {
      this.playMysticalClick("sparkle");
    }
  }

  public toggleIntroMusicMuted() {
    this.introMusicMuted = !this.introMusicMuted;
    if (this.introMusicMuted) {
      this.stopIntroScheduler(true);
    } else if (this.introMusicDesired) {
      this.unlockAndResume();
      this.startIntroScheduler();
    }
    this.emit();
  }

  // =========================================================================
  // INTRO & ONBOARDING MEME BGM (Quirky Mii-Shop / Cosmic Elevator Bossa Bop)
  // Plays from splash intro through birth-details form, stops at results page
  // =========================================================================
  public startIntroMemeMusic() {
    this.introMusicDesired = true;
    this.bindAutoUnlock();

    if (this.introMusicMuted) {
      this.emit();
      return;
    }

    const ctx = this.getAudioContext();
    if (!ctx) return;

    if (ctx.state === "running") {
      this.needsGestureUnlock = false;
      this.startIntroScheduler();
      this.emit();
    } else {
      // Try resuming immediately; if browser blocks autoplay until click, flag it
      void ctx
        .resume()
        .then(() => {
          if (
            this.introMusicDesired &&
            !this.introMusicMuted &&
            ctx.state === "running"
          ) {
            this.needsGestureUnlock = false;
            this.startIntroScheduler();
          } else {
            this.needsGestureUnlock = true;
          }
          this.emit();
        })
        .catch(() => {
          this.needsGestureUnlock = true;
          this.emit();
        });
    }
  }

  public stopIntroMemeMusic(fade = true) {
    this.introMusicDesired = false;
    this.stopIntroScheduler(fade);
    this.emit();
  }

  private stopIntroScheduler(fade: boolean) {
    if (this.introTimer !== null) {
      window.clearInterval(this.introTimer);
      this.introTimer = null;
    }
    this.introMusicPlaying = false;

    const ctx = this.ctx;
    const gain = this.introMasterGain;
    if (ctx && gain) {
      const now = ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        if (fade) {
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
          window.setTimeout(() => {
            try {
              gain.disconnect();
            } catch {
              // Ignore
            }
          }, 420);
        } else {
          gain.gain.setValueAtTime(0.0001, now);
          gain.disconnect();
        }
      } catch {
        // Ignore
      }
      this.introMasterGain = null;
    }
  }

  private startIntroScheduler() {
    if (this.introMusicPlaying || this.introMusicMuted) return;
    const ctx = this.getAudioContext();
    if (!ctx || ctx.state !== "running") {
      this.needsGestureUnlock = true;
      return;
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.17, ctx.currentTime + 0.3);
    master.connect(ctx.destination);
    this.introMasterGain = master;
    this.introMusicPlaying = true;
    this.introStep = 0;

    // 116 BPM quirky meme bossa / Mii-plaza-meets-cosmic-arcade loop (32 eighth-note steps)
    // Frequencies in Hz (0 = rest)
    const melody: Array<number | null> = [
      // Bar 1 (Fmaj7 playful meme bounce)
      587.33, null, 659.25, 783.99, null, 659.25, 587.33, null,
      // Bar 2 (quirky syncopated hop + goofy pause)
      523.25, 523.25, 523.25, null, null, 440.0, 523.25, 587.33,
      // Bar 3 (Gm7 -> C9 cheeky elevator climb)
      698.46, null, 783.99, 880.0, null, 783.99, 659.25, 587.33,
      // Bar 4 (comic turnaround + sparkly tag)
      659.25, null, 587.33, null, 523.25, null, 783.99, null,
    ];

    const bass: Array<number | null> = [
      // Bossa-nova bouncy root-fifth pattern
      174.61, null, null, 261.63, 174.61, null, 220.0, null,
      196.0, null, null, 293.66, 130.81, null, 196.0, null,
      196.0, null, null, 293.66, 196.0, null, 246.94, null,
      130.81, null, 196.0, null, 130.81, 146.83, 164.81, null,
    ];

    const chords: Record<number, number[]> = {
      0: [349.23, 440.0, 523.25, 659.25], // Fmaj7
      8: [293.66, 349.23, 440.0, 523.25], // Dm7
      16: [392.0, 466.16, 587.33, 698.46], // Gm7
      24: [261.63, 329.63, 466.16, 587.33], // C9
    };

    const stepMs = 245; // snappy, cheerful meme groove

    const playStep = () => {
      if (!this.introMusicPlaying || !this.ctx || !this.introMasterGain) return;
      if (this.ctx.state !== "running") return;

      const now = this.ctx.currentTime + 0.015;
      const step = this.introStep % 32;
      const dest = this.introMasterGain;

      // 1. Quirky marimba / chiptune plucky lead
      const melFreq = melody[step];
      if (melFreq) {
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc2.type = "sine";

        // Tiny cheeky pitch-scoop on the iconic triple-note meme phrase (steps 8, 9, 10)
        if (step === 8 || step === 9 || step === 10) {
          osc.frequency.setValueAtTime(melFreq * 0.96, now);
          osc.frequency.exponentialRampToValueAtTime(melFreq, now + 0.03);
        } else {
          osc.frequency.setValueAtTime(melFreq, now);
        }
        osc2.frequency.setValueAtTime(melFreq * 2, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(0.08, now);

        osc.connect(g);
        osc2.connect(g2);
        g2.connect(g);
        g.connect(dest);

        osc.start(now);
        osc2.start(now);
        osc.stop(now + 0.23);
        osc2.stop(now + 0.23);
      }

      // 2. Bouncy pizzicato synth bass
      const bassFreq = bass[step];
      if (bassFreq) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = "sine";
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.45, now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        bOsc.connect(bGain);
        bGain.connect(dest);
        bOsc.start(now);
        bOsc.stop(now + 0.24);
      }

      // 3. Soft cosmic Rhodes/celesta chords on bar downbeats & bossa syncopation
      const chordNotes = chords[step];
      if (chordNotes) {
        chordNotes.forEach((freq, idx) => {
          if (!this.ctx) return;
          const cOsc = this.ctx.createOscillator();
          const cGain = this.ctx.createGain();
          cOsc.type = "sine";
          cOsc.frequency.setValueAtTime(freq, now + idx * 0.014);
          cGain.gain.setValueAtTime(0.0001, now + idx * 0.014);
          cGain.gain.linearRampToValueAtTime(0.085, now + idx * 0.014 + 0.02);
          cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          cOsc.connect(cGain);
          cGain.connect(dest);
          cOsc.start(now + idx * 0.014);
          cOsc.stop(now + 0.58);
        });
      }

      // 4. Crisp lo-fi shaker / rimclick percussion for elevator-bossa groove
      if (step % 2 === 0 || step % 8 === 3 || step % 8 === 6) {
        const isAccent = step % 8 === 3 || step % 8 === 6;
        this.scheduleNoiseBurst(
          now,
          isAccent ? 0.045 : 0.022,
          isAccent ? 4200 : 6500,
          isAccent ? 0.09 : 0.045,
          dest
        );
      }

      // 5. Cheeky comic boing-sparkle fill on step 31 every other loop
      if (step === 31 && Math.floor(this.introStep / 32) % 2 === 1) {
        const boing = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        boing.type = "sine";
        boing.frequency.setValueAtTime(360, now);
        boing.frequency.exponentialRampToValueAtTime(980, now + 0.14);
        bg.gain.setValueAtTime(0.001, now);
        bg.gain.linearRampToValueAtTime(0.18, now + 0.02);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        boing.connect(bg);
        bg.connect(dest);
        boing.start(now);
        boing.stop(now + 0.2);
      }

      this.introStep += 1;
    };

    playStep();
    this.introTimer = window.setInterval(playStep, stepMs);
    this.emit();
  }

  // =========================================================================
  // LOW-LEVEL SYNTH HELPERS
  // =========================================================================
  private prepareSfx(): AudioContext | null {
    if (this.sfxMuted) return null;
    const ctx = this.getAudioContext();
    if (!ctx) return null;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private scheduleTone(
    ctx: AudioContext,
    opts: {
      freq: number;
      endFreq?: number;
      start: number;
      duration: number;
      type?: OscillatorType;
      gain?: number;
      attack?: number;
      dest?: AudioNode;
    }
  ) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(opts.freq, opts.start);
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, opts.endFreq),
        opts.start + opts.duration
      );
    }

    const peak = opts.gain ?? 0.16;
    const attack = opts.attack ?? 0.008;
    g.gain.setValueAtTime(0.0001, opts.start);
    g.gain.linearRampToValueAtTime(peak, opts.start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.duration);

    osc.connect(g);
    g.connect(opts.dest ?? ctx.destination);
    osc.start(opts.start);
    osc.stop(opts.start + opts.duration + 0.02);
  }

  private scheduleNoiseBurst(
    start: number,
    duration: number,
    filterFreq: number,
    gainLevel: number,
    dest?: AudioNode
  ) {
    const ctx = this.ctx;
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.setValueAtTime(1.4, start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest ?? ctx.destination);
    src.start(start);
    src.stop(start + duration + 0.01);
  }

  // =========================================================================
  // 1. MYSTICAL & CUTE BUTTON CLICK SOUNDS
  // =========================================================================
  public playMysticalClick(
    style: "default" | "sparkle" | "bubble" | "tab" = "default",
    tabIndex = 0
  ) {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (style === "bubble") {
      // Cute bubbly pop for dropdowns/selectors
      this.scheduleTone(ctx, {
        freq: 520,
        endFreq: 980,
        start: now,
        duration: 0.085,
        type: "sine",
        gain: 0.14,
      });
      this.scheduleTone(ctx, {
        freq: 1318.5,
        start: now + 0.03,
        duration: 0.11,
        type: "triangle",
        gain: 0.07,
      });
      return;
    }

    if (style === "tab") {
      // Ascending celestial music-box harp chime per tab
      const scale = [783.99, 880.0, 987.77, 1174.66, 1318.51, 1567.98];
      const base = scale[Math.abs(tabIndex) % scale.length];
      this.scheduleTone(ctx, {
        freq: base,
        start: now,
        duration: 0.16,
        type: "sine",
        gain: 0.13,
      });
      this.scheduleTone(ctx, {
        freq: base * 1.5,
        start: now + 0.035,
        duration: 0.2,
        type: "triangle",
        gain: 0.08,
      });
      this.scheduleTone(ctx, {
        freq: base * 2,
        start: now + 0.06,
        duration: 0.16,
        type: "sine",
        gain: 0.045,
      });
      return;
    }

    // Mystical fairy-celesta double chime (rotates softly through dreamy C-major pentatonic)
    const pentatonic = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    const root = pentatonic[this.clickNoteIdx % pentatonic.length];
    this.clickNoteIdx += 1;

    // Tiny cute pop attack
    this.scheduleTone(ctx, {
      freq: root * 0.5,
      endFreq: root,
      start: now,
      duration: 0.045,
      type: "sine",
      gain: 0.09,
      attack: 0.004,
    });
    // Glassy music-box bell
    this.scheduleTone(ctx, {
      freq: root,
      start: now + 0.006,
      duration: style === "sparkle" ? 0.22 : 0.15,
      type: "sine",
      gain: 0.13,
      attack: 0.005,
    });
    // Fairy shimmer overtone (perfect fifth above)
    this.scheduleTone(ctx, {
      freq: root * 1.5,
      start: now + 0.032,
      duration: style === "sparkle" ? 0.26 : 0.16,
      type: "triangle",
      gain: 0.065,
      attack: 0.006,
    });
    if (style === "sparkle") {
      this.scheduleTone(ctx, {
        freq: root * 2,
        start: now + 0.065,
        duration: 0.22,
        type: "sine",
        gain: 0.045,
      });
    }
  }

  // =========================================================================
  // 2. FUNNY CONTEXTUAL SOUND EFFECTS
  // =========================================================================

  /** Dramatic meme "DUN-DUN-DUUUN!" when "are you sure?" warning pops up */
  public playDramaticSting() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const hits = [
      { f: 196.0, t: 0.0, d: 0.16 },
      { f: 196.0, t: 0.17, d: 0.16 },
      { f: 185.0, t: 0.34, d: 0.55 },
    ];
    hits.forEach((h) => {
      this.scheduleTone(ctx, {
        freq: h.f,
        start: now + h.t,
        duration: h.d,
        type: "sawtooth",
        gain: 0.11,
      });
      this.scheduleTone(ctx, {
        freq: h.f * 0.5,
        start: now + h.t,
        duration: h.d,
        type: "triangle",
        gain: 0.18,
      });
    });
  }

  /** Iconic Meme Vine Boom + Record Scratch ("Tsuki doesnt care") */
  public playVineBoom() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Quick record scratch zip before the boom
    this.scheduleTone(ctx, {
      freq: 920,
      endFreq: 210,
      start: now,
      duration: 0.09,
      type: "sawtooth",
      gain: 0.12,
    });

    // Deep sub-bass Vine Boom drop
    const boomTime = now + 0.08;
    this.scheduleTone(ctx, {
      freq: 135,
      endFreq: 34,
      start: boomTime,
      duration: 0.65,
      type: "sine",
      gain: 0.45,
      attack: 0.005,
    });
    this.scheduleTone(ctx, {
      freq: 95,
      endFreq: 28,
      start: boomTime,
      duration: 0.42,
      type: "triangle",
      gain: 0.28,
      attack: 0.004,
    });
    this.scheduleNoiseBurst(boomTime, 0.14, 320, 0.24);
  }

  /** Cheeky mischievous bounce + sparkle ("ok if you say so lol") */
  public playCheekyChuckle() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 587.33, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.scheduleTone(ctx, {
        freq: freq * 0.94,
        endFreq: freq,
        start: now + i * 0.075,
        duration: 0.14,
        type: i % 2 === 0 ? "triangle" : "sine",
        gain: 0.15,
      });
    });
  }

  /** Magical RPG Big-Three reveal fanfare */
  public playBigThreeReveal() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    arp.forEach((freq, idx) => {
      this.scheduleTone(ctx, {
        freq,
        start: now + idx * 0.055,
        duration: 0.38,
        type: "triangle",
        gain: 0.13,
      });
      this.scheduleTone(ctx, {
        freq: freq * 2,
        start: now + idx * 0.055 + 0.015,
        duration: 0.25,
        type: "sine",
        gain: 0.045,
      });
    });
  }

  /** Cosmic portal whoosh when locking in chart into results */
  public playPortalLaunch() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      freq: 260,
      endFreq: 1180,
      start: now,
      duration: 0.34,
      type: "sine",
      gain: 0.16,
    });
    const sparkles = [1046.5, 1318.51, 1567.98, 2093.0];
    sparkles.forEach((f, i) => {
      this.scheduleTone(ctx, {
        freq: f,
        start: now + 0.14 + i * 0.05,
        duration: 0.26,
        type: "triangle",
        gain: 0.09,
      });
    });
  }

  /** Funny roast reveal drop based on alignment weather */
  public playRoastDrop(mood: "spicy" | "mixed" | "good") {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (mood === "spicy") {
      // Dramatic mini Vine-boom + sizzle
      this.scheduleTone(ctx, {
        freq: 120,
        endFreq: 38,
        start: now,
        duration: 0.48,
        type: "sine",
        gain: 0.36,
      });
      this.scheduleNoiseBurst(now + 0.04, 0.22, 3400, 0.1);
      return;
    }

    if (mood === "good") {
      // Sparkling angel ding-ding jackpot
      [880, 1108.73, 1318.51, 1760].forEach((f, i) => {
        this.scheduleTone(ctx, {
          freq: f,
          start: now + i * 0.055,
          duration: 0.32,
          type: "sine",
          gain: 0.12,
        });
      });
      return;
    }

    // Mixed: cheeky cartoon slide-whistle up + pop
    this.scheduleTone(ctx, {
      freq: 420,
      endFreq: 960,
      start: now,
      duration: 0.2,
      type: "sine",
      gain: 0.14,
    });
    this.scheduleTone(ctx, {
      freq: 1280,
      start: now + 0.2,
      duration: 0.12,
      type: "triangle",
      gain: 0.12,
    });
  }

  /** Slot-machine / dice-rattle reroll click */
  public playSlotReroll() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const ticks = [660, 784, 880, 1046.5, 1318.5];
    ticks.forEach((f, i) => {
      this.scheduleTone(ctx, {
        freq: f,
        start: now + i * 0.04,
        duration: 0.06,
        type: "triangle",
        gain: 0.11,
      });
    });
  }

  /** Mystical Tarot Day-Card flip + harp sparkle */
  public playCardFlipReveal() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp paper flip swish
    this.scheduleNoiseBurst(now, 0.09, 2600, 0.12);
    // Shimmering fairy harp flourish
    const notes = [659.25, 783.99, 987.77, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this.scheduleTone(ctx, {
        freq: f,
        start: now + 0.05 + i * 0.048,
        duration: 0.3,
        type: "sine",
        gain: 0.11,
      });
    });
  }

  /** Comedic Ta-Da! fanfare for Celeb Twin reveal */
  public playTaDaFanfare() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // "Ta-" pickup
    this.scheduleTone(ctx, {
      freq: 523.25,
      start: now,
      duration: 0.11,
      type: "triangle",
      gain: 0.16,
    });
    // "-DAAA!" brassy major chord + sparkle
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
      this.scheduleTone(ctx, {
        freq: f,
        start: now + 0.12,
        duration: 0.45,
        type: "triangle",
        gain: 0.1,
      });
    });
    this.scheduleTone(ctx, {
      freq: 1567.98,
      start: now + 0.18,
      duration: 0.32,
      type: "sine",
      gain: 0.07,
    });
  }

  /** Dreamy Cupid harp + cute cartoon heart boing for Love Life reveal */
  public playCupidReveal() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const harp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    harp.forEach((f, i) => {
      this.scheduleTone(ctx, {
        freq: f,
        start: now + i * 0.042,
        duration: 0.32,
        type: "sine",
        gain: 0.1,
      });
    });
    // Cute springy heart boing at the end
    this.scheduleTone(ctx, {
      freq: 460,
      endFreq: 920,
      start: now + 0.25,
      duration: 0.16,
      type: "sine",
      gain: 0.13,
    });
  }

  /** Cosmic 8-ball liquid slosh / maraca shake */
  public playEightBallShake() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.095, 0.19, 0.285].forEach((offset, i) => {
      this.scheduleNoiseBurst(now + offset, 0.065, 1900 + i * 350, 0.11);
      this.scheduleTone(ctx, {
        freq: 280 + i * 75,
        endFreq: 420 + i * 75,
        start: now + offset,
        duration: 0.07,
        type: "sine",
        gain: 0.08,
      });
    });
  }

  /** Hilarious 8-ball verdict sting: YES (jackpot), NO (sad trombone), CHAOTIC_MAYBE (boing+wobble) */
  public playVerdictSound(verdict: "YES" | "NO" | "CHAOTIC_MAYBE") {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (verdict === "YES") {
      // Bright coin/sparkle victory ding-ding!
      [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        this.scheduleTone(ctx, {
          freq: f,
          start: now + i * 0.06,
          duration: 0.32,
          type: "triangle",
          gain: 0.14,
        });
      });
      return;
    }

    if (verdict === "NO") {
      // Classic comedic Sad Trombone: "wah - wah - wah - waaaaaah"
      const notes = [
        { f: 311.13, end: 302, t: 0.0, d: 0.2 },
        { f: 293.66, end: 285, t: 0.22, d: 0.2 },
        { f: 277.18, end: 268, t: 0.44, d: 0.2 },
        { f: 261.63, end: 215, t: 0.66, d: 0.55 },
      ];
      notes.forEach((n) => {
        this.scheduleTone(ctx, {
          freq: n.f,
          endFreq: n.end,
          start: now + n.t,
          duration: n.d,
          type: "sawtooth",
          gain: 0.09,
        });
        this.scheduleTone(ctx, {
          freq: n.f * 0.5,
          endFreq: n.end * 0.5,
          start: now + n.t,
          duration: n.d,
          type: "triangle",
          gain: 0.14,
        });
      });
      return;
    }

    // CHAOTIC_MAYBE: Goofy cartoon boing + spooky UFO wobble
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.52);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(16, now);
    lfoGain.gain.setValueAtTime(48, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.58);
    lfo.stop(now + 0.58);
  }

  /** Comedic cartoon bonk for validation errors */
  public playBonk() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      freq: 260,
      endFreq: 110,
      start: now,
      duration: 0.18,
      type: "triangle",
      gain: 0.25,
      attack: 0.004,
    });
    this.scheduleTone(ctx, {
      freq: 190,
      endFreq: 95,
      start: now + 0.1,
      duration: 0.18,
      type: "sine",
      gain: 0.2,
    });
  }

  /** Vacuum/zip whoosh-pop for clearing daily cache */
  public playCacheReset() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      freq: 880,
      endFreq: 180,
      start: now,
      duration: 0.24,
      type: "sine",
      gain: 0.16,
    });
    this.scheduleTone(ctx, {
      freq: 520,
      endFreq: 1040,
      start: now + 0.24,
      duration: 0.12,
      type: "triangle",
      gain: 0.13,
    });
  }

  /** Crisp magical chime when a daily streak part drops or a goofy icon is picked */
  public playStreakSparkle() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1046.5, 1318.51, 1760];
    notes.forEach((freq, i) => {
      this.scheduleTone(ctx, {
        freq,
        start: now + i * 0.045,
        duration: 0.24,
        type: i % 2 === 0 ? "triangle" : "sine",
        gain: 0.11,
      });
    });
  }

  /** Celebratory RPG level-up chord when a weekly object is completed */
  public playObjectBuiltFanfare() {
    const ctx = this.prepareSfx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    seq.forEach((freq, i) => {
      this.scheduleTone(ctx, {
        freq,
        start: now + i * 0.055,
        duration: 0.36,
        type: "triangle",
        gain: 0.12,
      });
    });
  }
}

export const soundEngine = new TsukiSoundEngine();
