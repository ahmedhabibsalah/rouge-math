import { AchievementId } from "./achievements";

// Saved in this browser only. Storage can be missing or blocked, so every access is guarded.

const KEY = "rogue-math:progress";

interface SavedProgress {
  achievements: AchievementId[];
  bestLevel: number;
  soundOn: boolean;
}

const DEFAULTS: SavedProgress = {
  achievements: [],
  bestLevel: 0,
  soundOn: true,
};

export class Progress {
  private data: SavedProgress;

  constructor() {
    this.data = { ...DEFAULTS };
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.data = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      // Private mode or blocked storage: play without saving.
    }
  }

  get bestLevel(): number {
    return this.data.bestLevel;
  }

  get soundOn(): boolean {
    return this.data.soundOn;
  }

  set soundOn(value: boolean) {
    this.data.soundOn = value;
    this.save();
  }

  has(id: AchievementId): boolean {
    return this.data.achievements.includes(id);
  }

  get unlockedCount(): number {
    return this.data.achievements.length;
  }

  /** Returns only the achievements that are new this time. */
  unlock(ids: AchievementId[]): AchievementId[] {
    const fresh = ids.filter((id) => !this.has(id));
    if (fresh.length) {
      this.data.achievements.push(...fresh);
      this.save();
    }
    return fresh;
  }

  recordLevel(level: number): void {
    if (level <= this.data.bestLevel) return;
    this.data.bestLevel = level;
    this.save();
  }

  private save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Ignore: progress just won't persist.
    }
  }
}
