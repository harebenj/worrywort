import { describe, expect, it } from "vitest";
import {
  buildPeriodSummary,
  ENCOURAGEMENT_MESSAGES_QUIET,
  ENCOURAGEMENT_MESSAGES_WITH_PROGRESS,
  pickDailyIndex,
} from "./periodSummary";

describe("periodSummary", () => {
  it("builds singular and plural headlines across progress states", () => {
    const both = buildPeriodSummary(4, 3, "2026-12-20");
    expect(both.headline).toBe(
      "You resolved 4 worries and broke down 3 into smaller steps!"
    );
    expect(ENCOURAGEMENT_MESSAGES_WITH_PROGRESS).toContain(both.encouragement);

    const singleBoth = buildPeriodSummary(1, 1, "2026-12-20");
    expect(singleBoth.headline).toBe(
      "You resolved 1 worry and broke down 1 into smaller steps!"
    );

    const resolvedOnly = buildPeriodSummary(2, 0, "2026-12-20");
    expect(resolvedOnly.headline).toBe("You resolved 2 worries today!");

    const brokenOnly = buildPeriodSummary(0, 1, "2026-12-20");
    expect(brokenOnly.headline).toBe(
      "You broke down 1 worry into smaller steps today!"
    );

    const quiet = buildPeriodSummary(0, 0, "2026-12-20");
    expect(quiet.headline).toBe("You completed today’s Worry Period!");
    expect(ENCOURAGEMENT_MESSAGES_QUIET).toContain(quiet.encouragement);
  });

  it("picks deterministic indices that rotate across consecutive days", () => {
    const len = ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length;
    const day1 = pickDailyIndex("2026-12-20", len);
    const day2 = pickDailyIndex("2026-12-21", len);

    expect(pickDailyIndex("2026-12-20", len)).toBe(day1);
    expect(day1).not.toBe(day2);
  });
});
