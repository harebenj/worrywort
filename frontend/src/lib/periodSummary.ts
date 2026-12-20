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

export function buildPeriodSummary(
  resolvedCount: number,
  brokenDownCount: number,
  dateKey: string
): { headline: string; encouragement: string } {
  const resolvedLabel =
    resolvedCount === 1 ? "1 worry" : `${resolvedCount} worries`;
  const brokenLabel =
    brokenDownCount === 1 ? "1 worry" : `${brokenDownCount} worries`;

  if (resolvedCount > 0 && brokenDownCount > 0) {
    return {
      headline: `You resolved ${resolvedLabel} and broke down ${brokenDownCount} into smaller steps!`,
      encouragement:
        ENCOURAGEMENT_MESSAGES_WITH_PROGRESS[
          pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length)
        ],
    };
  }

  if (resolvedCount > 0) {
    return {
      headline: `You resolved ${resolvedLabel} today!`,
      encouragement:
        ENCOURAGEMENT_MESSAGES_WITH_PROGRESS[
          pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length)
        ],
    };
  }

  if (brokenDownCount > 0) {
    return {
      headline: `You broke down ${brokenLabel} into smaller steps today!`,
      encouragement:
        ENCOURAGEMENT_MESSAGES_WITH_PROGRESS[
          pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_WITH_PROGRESS.length)
        ],
    };
  }

  return {
    headline: "You completed today’s Worry Period!",
    encouragement:
      ENCOURAGEMENT_MESSAGES_QUIET[
        pickDailyIndex(dateKey, ENCOURAGEMENT_MESSAGES_QUIET.length)
      ],
  };
}
