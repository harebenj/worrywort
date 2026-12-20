import { GROUNDING_ACTIVITIES } from "@/lib/periodSummary";
import type { Worry, WorryPeriodSession } from "@/lib/types";

export interface TopGroundingActivity {
  id: string;
  title: string;
  count: number;
}

export interface ArchiveInsights {
  totalClosed: number;
  fadedCount: number;
  fadedPercent: number | null;
  intensityPairsCount: number;
  avgInitialIntensity: number | null;
  avgReviewIntensity: number | null;
  sessionCount: number;
  topGroundingActivity: TopGroundingActivity | null;
}

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeArchiveInsights(
  worries: Worry[],
  sessions: WorryPeriodSession[]
): ArchiveInsights {
  const closed = worries.filter((w) => w.status === "completed");
  const totalClosed = closed.length;
  const fadedCount = closed.filter((w) => w.resolution_type === "faded").length;
  const fadedPercent =
    totalClosed > 0 ? Math.round((fadedCount / totalClosed) * 100) : null;

  let initialSum = 0;
  let reviewSum = 0;
  let intensityPairsCount = 0;
  for (const worry of closed) {
    if (
      worry.initial_intensity !== null &&
      worry.review_intensity !== null
    ) {
      initialSum += worry.initial_intensity;
      reviewSum += worry.review_intensity;
      intensityPairsCount += 1;
    }
  }

  const avgInitialIntensity =
    intensityPairsCount > 0 ? roundToTenth(initialSum / intensityPairsCount) : null;
  const avgReviewIntensity =
    intensityPairsCount > 0 ? roundToTenth(reviewSum / intensityPairsCount) : null;

  const activityCounts = new Map<string, number>();
  for (const session of sessions) {
    if (!session.grounding_activity) continue;
    activityCounts.set(
      session.grounding_activity,
      (activityCounts.get(session.grounding_activity) ?? 0) + 1
    );
  }

  let topId: string | null = null;
  let topCount = 0;
  for (const [id, count] of activityCounts.entries()) {
    if (count > topCount) {
      topId = id;
      topCount = count;
    }
  }

  const topGroundingActivity = topId
    ? {
        id: topId,
        title:
          GROUNDING_ACTIVITIES.find((a) => a.id === topId)?.title ?? topId,
        count: topCount,
      }
    : null;

  return {
    totalClosed,
    fadedCount,
    fadedPercent,
    intensityPairsCount,
    avgInitialIntensity,
    avgReviewIntensity,
    sessionCount: sessions.length,
    topGroundingActivity,
  };
}
