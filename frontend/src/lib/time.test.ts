import { describe, expect, it } from "vitest";
import {
  addDaysToDateKey,
  formatCountdownMMSS,
  formatElapsedDuration,
  formatScheduledDateLabel,
  formatTime12h,
  getWorryScheduleStatus,
  isOnOrAfterLocalDayStart,
  isScheduledForFuture,
} from "./time";

describe("time helpers", () => {
  it("formats 24-hour times into 12-hour strings", () => {
    expect(formatTime12h("00:00")).toBe("12:00 AM");
    expect(formatTime12h("09:05")).toBe("9:05 AM");
    expect(formatTime12h("12:30")).toBe("12:30 PM");
    expect(formatTime12h("18:00")).toBe("6:00 PM");
  });

  it("formats countdown seconds as MM:SS and clamps negatives", () => {
    expect(formatCountdownMMSS(1800)).toBe("30:00");
    expect(formatCountdownMMSS(65)).toBe("01:05");
    expect(formatCountdownMMSS(-4)).toBe("00:00");
  });

  it("adds days across month and year boundaries", () => {
    expect(addDaysToDateKey("2026-12-20", 1)).toBe("2026-12-21");
    expect(addDaysToDateKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToDateKey("", 1)).toBe("");
    expect(addDaysToDateKey("invalid", 1)).toBe("");
  });

  it("computes Worry Period schedule status before, during, and after the window", () => {
    const before = new Date(2026, 11, 20, 17, 45, 0);
    const statusBefore = getWorryScheduleStatus("18:00", 30, before);
    expect(statusBefore.todayKey).toBe("2026-12-20");
    expect(statusBefore.isWithinWindow).toBe(false);
    expect(statusBefore.hasPassedToday).toBe(false);
    expect(statusBefore.minutesUntilNext).toBe(15);

    const during = new Date(2026, 11, 20, 18, 10, 0);
    const statusDuring = getWorryScheduleStatus("18:00", 30, during);
    expect(statusDuring.isWithinWindow).toBe(true);
    expect(statusDuring.hasPassedToday).toBe(false);
    expect(statusDuring.nextStart.getDate()).toBe(21);

    const after = new Date(2026, 11, 20, 18, 35, 0);
    const statusAfter = getWorryScheduleStatus("18:00", 30, after);
    expect(statusAfter.isWithinWindow).toBe(false);
    expect(statusAfter.hasPassedToday).toBe(true);
    expect(statusAfter.nextStart.getDate()).toBe(21);

    const unhydrated = getWorryScheduleStatus("18:00", 30, null);
    expect(unhydrated.todayKey).toBe("");
    expect(unhydrated.isWithinWindow).toBe(false);
  });

  it("identifies future scheduled dates and formats schedule labels", () => {
    const todayKey = "2026-12-20";
    expect(isScheduledForFuture(null, todayKey)).toBe(false);
    expect(isScheduledForFuture("2026-12-20", todayKey)).toBe(false);
    expect(isScheduledForFuture("2026-12-21", todayKey)).toBe(true);

    expect(formatScheduledDateLabel(null, todayKey)).toBe(
      "Current Worry Period"
    );
    expect(formatScheduledDateLabel("2026-12-20", todayKey)).toBe(
      "Today’s Worry Period"
    );
    expect(formatScheduledDateLabel("2026-12-21", todayKey)).toContain(
      "Tomorrow ·"
    );
    expect(formatScheduledDateLabel("2026-12-24", todayKey)).toContain("24");
  });

  it("checks whether timestamps fall on or after local day start", () => {
    const ref = new Date(2026, 11, 20, 14, 0, 0);
    const earlierToday = new Date(2026, 11, 20, 0, 5, 0).toISOString();
    const yesterday = new Date(2026, 11, 19, 23, 55, 0).toISOString();

    expect(isOnOrAfterLocalDayStart(earlierToday, ref)).toBe(true);
    expect(isOnOrAfterLocalDayStart(yesterday, ref)).toBe(false);
    expect(isOnOrAfterLocalDayStart("not-a-date", ref)).toBe(false);
  });

  it("formats elapsed durations between capture and completion", () => {
    expect(
      formatElapsedDuration(
        "2026-12-20T18:00:00Z",
        "2026-12-20T18:15:00Z"
      )
    ).toBe("15 min later");
    expect(
      formatElapsedDuration(
        "2026-12-20T10:00:00Z",
        "2026-12-20T15:00:00Z"
      )
    ).toBe("5 hours later");
    expect(
      formatElapsedDuration(
        "2026-12-17T18:00:00Z",
        "2026-12-20T18:00:00Z"
      )
    ).toBe("3 days later");
    expect(formatElapsedDuration(null, "2026-12-20T18:00:00Z")).toBeNull();
  });
});
