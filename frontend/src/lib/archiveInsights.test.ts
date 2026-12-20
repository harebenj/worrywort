import { describe, expect, it } from "vitest";
import { computeArchiveInsights } from "./archiveInsights";
import type { Worry, WorryPeriodSession } from "./types";

function makeWorry(overrides: Partial<Worry>): Worry {
  return {
    id: 1,
    content: "Sample worry",
    status: "completed",
    resolution_type: "resolved",
    category: null,
    parent_id: null,
    scheduled_for: null,
    notes: null,
    action_type: "checkbox",
    initial_intensity: null,
    review_intensity: null,
    completed_at: "2026-12-19T18:10:00Z",
    created_at: "2026-12-19T10:00:00Z",
    updated_at: "2026-12-19T18:10:00Z",
    parent: null,
    sub_worry_counts: { total: 0, completed: 0, pending: 0 },
    ...overrides,
  };
}

function makeSession(
  overrides: Partial<WorryPeriodSession>
): WorryPeriodSession {
  return {
    id: 1,
    session_date: "2026-12-19",
    duration_minutes: 15,
    resolved_count: 1,
    faded_count: 1,
    broken_down_count: 0,
    grounding_activity: null,
    completed_at: "2026-12-19T18:15:00Z",
    created_at: "2026-12-19T18:15:00Z",
    updated_at: "2026-12-19T18:15:00Z",
    ...overrides,
  };
}

describe("computeArchiveInsights", () => {
  it("computes faded share, intensity drop averages, and top grounding activity", () => {
    const worries = [
      makeWorry({
        id: 1,
        resolution_type: "faded",
        initial_intensity: 8,
        review_intensity: 3,
      }),
      makeWorry({
        id: 2,
        resolution_type: "faded",
        initial_intensity: 6,
        review_intensity: 2,
      }),
      makeWorry({
        id: 3,
        resolution_type: "resolved",
        initial_intensity: 5,
        review_intensity: null,
      }),
      makeWorry({
        id: 4,
        status: "pending",
        resolution_type: null,
        initial_intensity: 9,
      }),
    ];

    const sessions = [
      makeSession({ id: 10, grounding_activity: "walk" }),
      makeSession({ id: 11, grounding_activity: "breathe" }),
      makeSession({ id: 12, grounding_activity: "walk" }),
    ];

    const result = computeArchiveInsights(worries, sessions);

    expect(result.totalClosed).toBe(3);
    expect(result.fadedCount).toBe(2);
    expect(result.fadedPercent).toBe(67);
    expect(result.intensityPairsCount).toBe(2);
    expect(result.avgInitialIntensity).toBe(7);
    expect(result.avgReviewIntensity).toBe(2.5);
    expect(result.sessionCount).toBe(3);
    expect(result.topGroundingActivity).toEqual({
      id: "walk",
      title: "Go for a short walk",
      count: 2,
    });
  });

  it("handles empty worries and sessions cleanly", () => {
    const result = computeArchiveInsights([], []);
    expect(result).toEqual({
      totalClosed: 0,
      fadedCount: 0,
      fadedPercent: null,
      intensityPairsCount: 0,
      avgInitialIntensity: null,
      avgReviewIntensity: null,
      sessionCount: 0,
      topGroundingActivity: null,
    });
  });
});
