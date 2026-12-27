export interface GroundingActivity {
  id: string;
  title: string;
  description: string;
}

export const GROUNDING_ACTIVITIES: readonly GroundingActivity[] = [
  {
    id: "walk",
    title: "Go for a short walk",
    description:
      "Step outside or move around for 5–10 minutes without checking your phone.",
  },
  {
    id: "breathe",
    title: "5-minute breathing or meditation",
    description:
      "Slow your exhale or try a short guided meditation to settle your nervous system.",
  },
  {
    id: "drink",
    title: "Make tea, water, or a snack",
    description:
      "Focus on the warmth, aroma, and taste for a simple sensory reset.",
  },
  {
    id: "media",
    title: "Put on music, a show, or a book",
    description:
      "Give your attention something enjoyable and absorbing to latch onto.",
  },
  {
    id: "connect",
    title: "Connect with someone",
    description:
      "Text or chat with a friend or family member about everyday life—unrelated to worries.",
  },
  {
    id: "stretch",
    title: "Stretch or tidy one small spot",
    description:
      "Do a gentle physical reset to mark the transition back into your day.",
  },
] as const;

export const ENCOURAGEMENT_MESSAGES_WITH_PROGRESS = [
  "Way to go! Putting boundaries around worry time takes real practice.",
  "Nice work—anything still on your list can wait safely until tomorrow.",
  "Solid effort today. Every Worry Period teaches your brain it doesn’t need to panic right now.",
  "Well done! Breaking big worries into concrete steps makes tomorrow feel much lighter.",
  "Great job showing up. You gave these thoughts their scheduled space—now go enjoy the rest of your day.",
  "Progress over perfection. Building a steady Worry Period habit is how anxiety loses its grip.",
  "You handled today’s session well—close the list and let your mind take a breather.",
] as const;

export const ENCOURAGEMENT_MESSAGES_QUIET = [
  "Way to go! Showing up—even on a quiet day—builds the habit of keeping worries in their place.",
  "Nice work checking in. Any worries left waiting can safely sit until tomorrow’s Worry Period.",
  "Great job honoring your Worry Time boundary today. You’re free to step away and focus on your day.",
  "Consistency matters more than checking boxes. Giving yourself this calm check-in is real CBT progress.",
] as const;

export function pickDailyIndex(dateKey: string, length: number): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash % length;
}

function joinClauses(clauses: string[]): string {
  if (clauses.length === 0) return "";
  if (clauses.length === 1) return clauses[0];
  if (clauses.length === 2) return `${clauses[0]} and ${clauses[1]}`;
  return `${clauses.slice(0, -1).join(", ")}, and ${clauses[clauses.length - 1]}`;
}

export function buildPeriodSummary(
  resolvedCount: number,
  brokenDownCount: number,
  dateKey: string,
  fadedCount = 0,
  deferredCount = 0
): { headline: string; encouragement: string } {
  const hasAnyProgress =
    resolvedCount > 0 ||
    fadedCount > 0 ||
    brokenDownCount > 0 ||
    deferredCount > 0;

  if (!hasAnyProgress) {
    return {
      headline: "You completed today’s Worry Period!",
      encouragement:
        ENCOURAGEMENT_MESSAGES_QUIET[
          pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_QUIET.length)
        ],
    };
  }

  const encouragement =
    ENCOURAGEMENT_MESSAGES_WITH_PROGRESS[
      pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length)
    ];

  if (
    fadedCount === 0 &&
    deferredCount === 0 &&
    resolvedCount > 0 &&
    brokenDownCount === 0
  ) {
    const label = resolvedCount === 1 ? "1 worry" : `${resolvedCount} worries`;
    return {
      headline: `You resolved ${label} today!`,
      encouragement,
    };
  }

  if (
    fadedCount === 0 &&
    deferredCount === 0 &&
    resolvedCount === 0 &&
    brokenDownCount > 0
  ) {
    const label =
      brokenDownCount === 1 ? "1 worry" : `${brokenDownCount} worries`;
    return {
      headline: `You broke down ${label} into smaller steps today!`,
      encouragement,
    };
  }

  if (
    fadedCount === 0 &&
    resolvedCount === 0 &&
    brokenDownCount === 0 &&
    deferredCount > 0
  ) {
    const label =
      deferredCount === 1
        ? "1 worry to a later Worry Period"
        : `${deferredCount} worries to later Worry Periods`;
    return {
      headline: `You scheduled ${label}!`,
      encouragement,
    };
  }

  const clauses: string[] = [];
  if (resolvedCount > 0) {
    clauses.push(
      `resolved ${resolvedCount === 1 ? "1 worry" : `${resolvedCount} worries`}`
    );
  }
  if (fadedCount > 0) {
    const fadedNoun =
      resolvedCount > 0
        ? fadedCount === 1
          ? "1"
          : `${fadedCount}`
        : fadedCount === 1
          ? "1 worry"
          : `${fadedCount} worries`;
    clauses.push(
      `noticed ${fadedNoun} faded on ${fadedCount === 1 ? "its" : "their"} own`
    );
  }
  if (brokenDownCount > 0) {
    clauses.push(
      resolvedCount > 0 || fadedCount > 0
        ? `broke down ${brokenDownCount} into smaller steps`
        : `broke down ${
            brokenDownCount === 1 ? "1 worry" : `${brokenDownCount} worries`
          } into smaller steps`
    );
  }
  if (deferredCount > 0) {
    const deferredNoun =
      resolvedCount > 0 || fadedCount > 0 || brokenDownCount > 0
        ? `${deferredCount}`
        : deferredCount === 1
          ? "1 worry"
          : `${deferredCount} worries`;
    clauses.push(`scheduled ${deferredNoun} for later`);
  }

  return {
    headline: `You ${joinClauses(clauses)}!`,
    encouragement,
  };
}
