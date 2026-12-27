import { describe, expect, it } from "vitest";
import {
  buildPeriodSummary,
  ENCOURAGEMENT_MESSAGES_QUIET,
  ENCOURAGEMENT_MESSAGES_WITH_PROGRESS,
  GROUNDING_ACTIVITIES,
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

    const withFaded = buildPeriodSummary(3, 0, "2026-12-20", 1);
    expect(withFaded.headline).toBe(
      "You resolved 3 worries and noticed 1 faded on its own!"
    );

    const fadedOnly = buildPeriodSummary(0, 0, "2026-12-20", 2);
    expect(fadedOnly.headline).toBe(
      "You noticed 2 worries faded on their own!"
    );

    const deferredOnly = buildPeriodSummary(0, 0, "2026-12-20", 0, 2);
    expect(deferredOnly.headline).toBe(
      "You scheduled 2 worries to later Worry Periods!"
    );

    const resolvedAndDeferred = buildPeriodSummary(2, 0, "2026-12-20", 0, 1);
    expect(resolvedAndDeferred.headline).toBe(
      "You resolved 2 worries and scheduled 1 for later!"
    );

    const quiet = buildPeriodSummary(0, 0, "2026-12-20");
    expect(quiet.headline).toBe("You completed today’s Worry Period!");
    expect(ENCOURAGEMENT_MESSAGES_QUIET).toContain(quiet.encouragement);
  });

  it("picks deterministic indices and exposes grounding activities", () => {
    const len = ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length;
    const day1 = pickDailyIndex("2026-12-20", len);
    const day2 = pickDailyIndex("2026-12-21", len);

    expect(pickDailyIndex("2026-12-20", len)).toBe(day1);
    expect(day1).not.toBe(day2);
    expect(GROUNDING_ACTIVITIES.length).toBeGreaterThanOrEqual(4);
  });
});
