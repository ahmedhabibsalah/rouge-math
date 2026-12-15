import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  TOTAL_LEVELS,
  displayText,
  isCorrect,
  parseAnswer,
  questionFor,
  timeFor,
} from "./questions";

describe("questions", () => {
  it("has 100 levels across 10 categories", () => {
    expect(CATEGORIES).toHaveLength(10);
    expect(TOTAL_LEVELS).toBe(100);
  });

  it("generates sane questions for every level", () => {
    for (let level = 1; level <= TOTAL_LEVELS; level++) {
      for (let i = 0; i < 300; i++) {
        const q = questionFor(level);
        expect(Number.isFinite(q.answer)).toBe(true);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(displayText(q).length).toBeLessThanOrEqual(36);
        expect(
          displayText(q).split("=").length,
          displayText(q),
        ).toBeLessThanOrEqual(2);
        // Every answer must be typeable: an integer, a short decimal, or a small fraction.
        const typeable =
          Number.isInteger(q.answer) ||
          Number.isInteger(q.answer * 100) ||
          Array.from({ length: 36 }, (_, i) => i + 1).some((d) =>
            Number.isInteger(Math.round(q.answer * d * 1e9) / 1e9),
          );
        expect(typeable, `${q.text} -> ${q.answer}`).toBe(true);
      }
      expect(timeFor(level)).toBeGreaterThanOrEqual(9);
    }
  });

  it("parses answers", () => {
    expect(parseAnswer("3/4")).toBe(0.75);
    expect(parseAnswer("x = 5")).toBe(5);
    expect(parseAnswer("25%")).toBe(25);
    expect(parseAnswer("-3")).toBe(-3);
    expect(parseAnswer("abc")).toBeNull();
    expect(parseAnswer("1/0")).toBeNull();
    expect(isCorrect("0.33", 1 / 3)).toBe(true);
    expect(isCorrect("2/6", 1 / 3)).toBe(true);
    expect(isCorrect("0.3", 1 / 3)).toBe(false);
  });
});
