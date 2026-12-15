import { TOTAL_LEVELS } from "./questions";
import { POWER_UPS } from "./store";

export type AchievementId = "survivor" | "noSkip" | "hoarder";

export interface Achievement {
  id: AchievementId;
  name: string;
  description: string;
}

/**
 * The most coins a run can end with: play every level and buy x2 coins at the
 * best moment (or never). Simulated so it stays right if prices change.
 */
export function maxCoins(levels = TOTAL_LEVELS): number {
  const price = POWER_UPS.find((p) => p.id === "double")!.price;
  let best = levels; // never buying x2
  for (let buyAfter = 1; buyAfter <= levels; buyAfter++) {
    let coins = 0;
    let perLevel = 1;
    for (let level = 1; level <= levels; level++) {
      coins += perLevel;
      if (level === buyAfter) {
        if (coins < price) break;
        coins -= price;
        perLevel = 2;
      }
      if (level === levels) best = Math.max(best, coins);
    }
  }
  return best;
}

export const MAX_COINS = maxCoins();

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "survivor",
    name: "SURVIVOR",
    description: "WIN WITH ONLY 1 LIFE LEFT",
  },
  {
    id: "noSkip",
    name: "NO SHORTCUTS",
    description: "WIN WITHOUT BUYING SKIP",
  },
  {
    id: "hoarder",
    name: "HOARDER",
    description: `WIN HOLDING ${MAX_COINS} COINS`,
  },
];

export interface RunResult {
  won: boolean;
  lives: number;
  coins: number;
  boughtSkip: boolean;
}

export function earnedAchievements(run: RunResult): AchievementId[] {
  if (!run.won) return [];
  const earned: AchievementId[] = [];
  if (run.lives === 1) earned.push("survivor");
  if (!run.boughtSkip) earned.push("noSkip");
  if (run.coins >= MAX_COINS) earned.push("hoarder");
  return earned;
}
