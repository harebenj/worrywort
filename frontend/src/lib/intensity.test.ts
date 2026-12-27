import { describe, expect, it } from "vitest";
import {
  formatIntensitySummary,
  shouldSuggestEvidenceAndCoping,
} from "./intensity";

describe("intensity helpers", () => {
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

  it("detects when reappraisal intensity stalled and still feels high", () => {
    expect(shouldSuggestEvidenceAndCoping(8, 7)).toBe(true);
    expect(shouldSuggestEvidenceAndCoping(8, 6)).toBe(true);
    expect(shouldSuggestEvidenceAndCoping(8, 5)).toBe(false);
    expect(shouldSuggestEvidenceAndCoping(4, 3)).toBe(false);
    expect(shouldSuggestEvidenceAndCoping(null, 6)).toBe(true);
    expect(shouldSuggestEvidenceAndCoping(null, 4)).toBe(false);
    expect(shouldSuggestEvidenceAndCoping(8, null)).toBe(false);
  });
});
