import { describe, expect, it } from "vitest";
import { POWER_UPS, PowerUpId, anyAffordable, canBuy } from "./store";

const byId = (id: PowerUpId) => POWER_UPS.find((p) => p.id === id)!;

describe("store rules", () => {
  it("needs enough coins", () => {
    expect(canBuy(byId("life"), byId("life").price - 1, new Set())).toBe(false);
    expect(canBuy(byId("life"), byId("life").price, new Set())).toBe(true);
  });

  it("lets lives be bought again but one-time items only once", () => {
    const owned = new Set<PowerUpId>(["life", "double"]);
    expect(canBuy(byId("life"), 999, owned)).toBe(true);
    expect(canBuy(byId("double"), 999, owned)).toBe(false);
  });

  it("is disabled when nothing is affordable", () => {
    expect(anyAffordable(0, new Set())).toBe(false);
    expect(anyAffordable(byId("life").price, new Set())).toBe(true);
  });
});
