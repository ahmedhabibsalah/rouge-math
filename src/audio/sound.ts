// Chiptune sound effects and music, synthesized with the Web Audio API (no audio files).

export type Sfx =
  | "correct"
  | "wrong"
  | "coin"
  | "explode"
  | "buy"
  | "tick"
  | "select"
  | "achievement"
  | "win";

interface Note {
  /** Hz; 0 = noise. */
  freq: number;
  /** Start offset in seconds. */
  at: number;
  length: number;
  wave?: OscillatorType;
  volume?: number;
  slideTo?: number;
}

const SFX: Record<Sfx, Note[]> = {
  correct: [
    { freq: 523, at: 0, length: 0.07 },
    { freq: 659, at: 0.07, length: 0.07 },
    { freq: 784, at: 0.14, length: 0.12 },
  ],
  wrong: [{ freq: 220, at: 0, length: 0.25, wave: "sawtooth", slideTo: 110 }],
  coin: [
    { freq: 988, at: 0, length: 0.06 },
    { freq: 1319, at: 0.06, length: 0.14 },
  ],
  explode: [
    { freq: 0, at: 0, length: 0.6, volume: 0.5 },
    {
      freq: 120,
      at: 0,
      length: 0.5,
      wave: "triangle",
      slideTo: 30,
      volume: 0.6,
    },
  ],
  buy: [
    { freq: 659, at: 0, length: 0.06 },
    { freq: 880, at: 0.06, length: 0.06 },
    { freq: 1175, at: 0.12, length: 0.12 },
  ],
  tick: [{ freq: 1500, at: 0, length: 0.03, volume: 0.25 }],
  select: [{ freq: 660, at: 0, length: 0.05, volume: 0.4 }],
  achievement: [
    { freq: 784, at: 0, length: 0.1 },
    { freq: 988, at: 0.1, length: 0.1 },
    { freq: 1175, at: 0.2, length: 0.1 },
    { freq: 1568, at: 0.3, length: 0.3 },
  ],
  win: [
    { freq: 523, at: 0, length: 0.15 },
    { freq: 659, at: 0.15, length: 0.15 },
    { freq: 784, at: 0.3, length: 0.15 },
    { freq: 1047, at: 0.45, length: 0.5 },
  ],
};

// A short looping tune: 16 steps of lead + bass (0 = rest).
const STEP = 0.2;
const LEAD = [
  440, 0, 523, 0, 659, 587, 523, 0, 392, 0, 494, 0, 587, 523, 494, 0,
];
const BASS = [110, 110, 0, 110, 131, 0, 131, 0, 98, 98, 0, 98, 123, 0, 123, 0];

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  enabled: boolean;

  constructor(enabled: boolean) {
    this.enabled = enabled;
  }

  /** Browsers only allow audio after a user gesture: call this from key/click handlers. */
  unlock(): void {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.25;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      this.ctx = null; // No Web Audio: play silently.
    }
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) this.stopMusic();
  }

  play(name: Sfx): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const note of SFX[name]) this.note(note, now);
  }

  startMusic(): void {
    if (!this.enabled || !this.ctx || this.musicTimer !== null) return;
    this.nextStepTime = this.ctx.currentTime + 0.05;
    this.step = 0;
    // Schedule a little ahead so timing stays steady even if a frame is slow.
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 50);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private scheduleMusic(): void {
    if (!this.ctx) return;
    while (this.nextStepTime < this.ctx.currentTime + 0.2) {
      const lead = LEAD[this.step];
      const bass = BASS[this.step];
      if (lead)
        this.note(
          { freq: lead, at: 0, length: STEP * 0.8, volume: 0.12 },
          this.nextStepTime,
        );
      if (bass)
        this.note(
          {
            freq: bass,
            at: 0,
            length: STEP * 0.9,
            wave: "triangle",
            volume: 0.35,
          },
          this.nextStepTime,
        );
      this.step = (this.step + 1) % LEAD.length;
      this.nextStepTime += STEP;
    }
  }

  private note(note: Note, base: number): void {
    const ctx = this.ctx!;
    const start = base + note.at;
    const end = start + note.length;
    const gain = ctx.createGain();
    const volume = note.volume ?? 0.3;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    gain.connect(this.master!);

    if (note.freq === 0) {
      const buffer = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * note.length),
        ctx.sampleRate,
      );
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      source.start(start);
      return;
    }

    const osc = ctx.createOscillator();
    osc.type = note.wave ?? "square";
    osc.frequency.setValueAtTime(note.freq, start);
    if (note.slideTo)
      osc.frequency.exponentialRampToValueAtTime(note.slideTo, end);
    osc.connect(gain);
    osc.start(start);
    osc.stop(end);
  }
}
