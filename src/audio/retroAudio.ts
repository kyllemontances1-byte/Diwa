// 100% offline Web Audio API retro sound synthesizer for Diwa `tunog` / `play_sound`

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = "square",
  gainPeak = 0.08,
  endFreq?: number
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, Math.min(4000, freq)), now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, Math.min(4000, endFreq)),
      now + durationSec
    );
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playRetroSound(presetOrFreq: string | number, durationMs?: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (typeof presetOrFreq === "number" && Number.isFinite(presetOrFreq)) {
      const dur = Math.max(0.02, Math.min(3, (durationMs ?? 150) / 1000));
      scheduleTone(ctx, presetOrFreq, 0, dur, "square", 0.07);
      return;
    }

    const key = String(presetOrFreq ?? "").trim().toLowerCase();
    const numeric = Number(key);
    if (key.length > 0 && Number.isFinite(numeric)) {
      const dur = Math.max(0.02, Math.min(3, (durationMs ?? 150) / 1000));
      scheduleTone(ctx, numeric, 0, dur, "square", 0.07);
      return;
    }

    switch (key) {
      case "atake":
      case "attack":
      case "hit":
      case "damage":
      case "hurt":
      case "slash":
        scheduleTone(ctx, 260, 0, 0.12, "sawtooth", 0.09, 85);
        break;
      case "heal":
      case "lunas":
      case "potion":
      case "buff":
        scheduleTone(ctx, 523.25, 0, 0.09, "triangle", 0.09);
        scheduleTone(ctx, 659.25, 0.08, 0.09, "triangle", 0.09);
        scheduleTone(ctx, 783.99, 0.16, 0.15, "triangle", 0.09);
        break;
      case "coin":
      case "ginto":
      case "gold":
      case "pickup":
        scheduleTone(ctx, 987.77, 0, 0.07, "square", 0.07);
        scheduleTone(ctx, 1318.51, 0.065, 0.18, "square", 0.07);
        break;
      case "panalo":
      case "win":
      case "victory":
      case "level_up":
        scheduleTone(ctx, 523.25, 0, 0.1, "square", 0.07);
        scheduleTone(ctx, 659.25, 0.1, 0.1, "square", 0.07);
        scheduleTone(ctx, 783.99, 0.2, 0.1, "square", 0.07);
        scheduleTone(ctx, 1046.5, 0.3, 0.24, "square", 0.08);
        break;
      case "error":
      case "mali":
      case "fail":
        scheduleTone(ctx, 190, 0, 0.13, "sawtooth", 0.08, 130);
        scheduleTone(ctx, 140, 0.14, 0.16, "sawtooth", 0.08, 100);
        break;
      case "talo":
      case "lose":
      case "game_over":
        scheduleTone(ctx, 392, 0, 0.14, "sawtooth", 0.07);
        scheduleTone(ctx, 349.23, 0.15, 0.14, "sawtooth", 0.07);
        scheduleTone(ctx, 311.13, 0.3, 0.16, "sawtooth", 0.07);
        scheduleTone(ctx, 261.63, 0.47, 0.32, "sawtooth", 0.07);
        break;
      case "click":
      case "pindot":
      case "menu":
      default:
        scheduleTone(ctx, 660, 0, 0.05, "square", 0.06);
        break;
    }
  } catch {
    // Ignore audio context errors cleanly
  }
}

const NOTE_FREQS: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5,
};

const MUSIC_PRESETS: Record<string, { wave: OscillatorType; notes: (number | null)[] }> = {
  adventure: {
    wave: "triangle",
    notes: [261.63, 329.63, 392.0, 523.25, 392.0, 440.0, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0, 329.63, 293.66, 261.63, null],
  },
  pakikipagsapalaran: {
    wave: "triangle",
    notes: [261.63, 329.63, 392.0, 523.25, 392.0, 440.0, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0, 329.63, 293.66, 261.63, null],
  },
  calm: {
    wave: "sine",
    notes: [329.63, 392.0, 493.88, 392.0, 293.66, 349.23, 440.0, 349.23, 261.63, 329.63, 392.0, null],
  },
  tahimik: {
    wave: "sine",
    notes: [329.63, 392.0, 493.88, 392.0, 293.66, 349.23, 440.0, 349.23, 261.63, 329.63, 392.0, null],
  },
  battle: {
    wave: "sawtooth",
    notes: [196.0, 233.08, 261.63, 233.08, 196.0, 293.66, 261.63, 233.08, 174.61, 196.0, 233.08, 261.63, 311.13, 293.66, 261.63, 233.08],
  },
  laban: {
    wave: "sawtooth",
    notes: [196.0, 233.08, 261.63, 233.08, 196.0, 293.66, 261.63, 233.08, 174.61, 196.0, 233.08, 261.63, 311.13, 293.66, 261.63, 233.08],
  },
  happy: {
    wave: "square",
    notes: [523.25, 587.33, 659.25, 523.25, 659.25, 783.99, 659.25, 523.25],
  },
  masaya: {
    wave: "square",
    notes: [523.25, 587.33, 659.25, 523.25, 659.25, 783.99, 659.25, 523.25],
  },
  retro: {
    wave: "square",
    notes: [329.63, 329.63, null, 329.63, null, 261.63, 329.63, 392.0, null, 196.0, null],
  },
};

let musicLoopTimer: number | null = null;

function parseMusicSequence(presetOrNotes: string): { wave: OscillatorType; notes: (number | null)[] } {
  const key = presetOrNotes.trim().toLowerCase();
  if (MUSIC_PRESETS[key]) return MUSIC_PRESETS[key];
  const tokens = presetOrNotes
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const parsed: (number | null)[] = [];
  for (const tok of tokens) {
    if (tok === "-" || tok === "_" || tok.toLowerCase() === "rest") {
      parsed.push(null);
      continue;
    }
    const upper = tok.toUpperCase();
    if (NOTE_FREQS[upper]) {
      parsed.push(NOTE_FREQS[upper]);
      continue;
    }
    const hz = Number(tok);
    if (Number.isFinite(hz) && hz >= 40 && hz <= 4000) {
      parsed.push(hz);
    }
  }
  return parsed.length > 0 ? { wave: "triangle", notes: parsed } : MUSIC_PRESETS.adventure;
}

export function stopBackgroundMusic(): void {
  if (musicLoopTimer !== null && typeof window !== "undefined") {
    window.clearInterval(musicLoopTimer);
    musicLoopTimer = null;
  }
}

export function startBackgroundMusic(
  presetOrNotes = "adventure",
  tempoBpm = 120,
  loop = true
): void {
  stopBackgroundMusic();
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const { wave, notes } = parseMusicSequence(presetOrNotes);
  const safeBpm = Math.max(40, Math.min(300, Number(tempoBpm) || 120));
  const stepMs = Math.round((60 / safeBpm) * 500); // 8th notes
  let stepIdx = 0;

  const tick = () => {
    const activeCtx = getAudioContext();
    if (!activeCtx) return;
    const freq = notes[stepIdx];
    if (freq !== null) {
      scheduleTone(activeCtx, freq, 0, Math.max(0.06, (stepMs * 0.85) / 1000), wave, 0.045);
    }
    stepIdx += 1;
    if (stepIdx >= notes.length) {
      if (loop) stepIdx = 0;
      else stopBackgroundMusic();
    }
  };

  tick();
  if (loop || notes.length > 1) {
    musicLoopTimer = window.setInterval(tick, stepMs);
  }
}

