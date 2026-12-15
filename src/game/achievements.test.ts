import { describe, expect, it } from "vitest";
import { MAX_COINS, earnedAchievements, maxCoins } from "./achievements";

describe("achievements", () => {
  it("finds the best coin total: buy x2 at 20 coins, then 2 per level", () => {
    // 20 levels at 1 coin, spend 20, then 80 levels at 2 coins.
    expect(MAX_COINS).toBe(160);
    expect(maxCoins(10)).toBe(10); // too short to ever afford x2
  });

  it("awards nothing without a win", () => {
    expect(
      earnedAchievements({
        won: false,
        lives: 1,
        coins: 999,
        boughtSkip: false,
      }),
    ).toEqual([]);
  });

  it("awards each achievement on its own condition", () => {
    expect(
      earnedAchievements({
        won: true,
        lives: 1,
        coins: 160,
        boughtSkip: false,
      }),
    ).toEqual(["survivor", "noSkip", "hoarder"]);
    expect(
      earnedAchievements({ won: true, lives: 3, coins: 40, boughtSkip: true }),
    ).toEqual([]);
  });
});
