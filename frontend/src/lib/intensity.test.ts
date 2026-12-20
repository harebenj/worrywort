import { describe, expect, it } from "vitest";
import { formatIntensitySummary } from "./intensity";

describe("formatIntensitySummary", () => {
  it("formats shift when both initial and review intensity exist", () => {
    expect(formatIntensitySummary(8, 3)).toBe("Intensity 8/10 → 3/10");
  });

  it("formats single intensity when only one rating exists", () => {
    expect(formatIntensitySummary(null, 4)).toBe("Intensity 4/10");
    expect(formatIntensitySummary(7, null)).toBe("Captured at 7/10");
  });

  it("returns null when neither rating was recorded", () => {
    expect(formatIntensitySummary(null, null)).toBeNull();
  });
});
