export function formatTime12h(time24: string): string {
  const [hoursRaw, minutesRaw] = time24.split(":").map(Number);
  if (Number.isNaN(hoursRaw) || Number.isNaN(minutesRaw)) {
    return time24;
  }
  const period = hoursRaw >= 12 ? "PM" : "AM";
  const hours12 = hoursRaw % 12 === 0 ? 12 : hoursRaw % 12;
  return `${hours12}:${String(minutesRaw).padStart(2, "0")} ${period}`;
}

export function formatCountdownMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export interface WorryScheduleStatus {
  isWithinWindow: boolean;
  hasPassedToday: boolean;
  nextStart: Date;
  windowEnd: Date;
  minutesUntilNext: number;
  todayKey: string;
}

export function getWorryScheduleStatus(
  worryTime: string,
  durationMinutes: number,
  now: Date | null
): WorryScheduleStatus {
  if (!now) {
    return {
      isWithinWindow: false,
      hasPassedToday: false,
      nextStart: new Date(0),
      windowEnd: new Date(0),
      minutesUntilNext: 0,
      todayKey: "",
    };
  }

  const [hours, minutes] = worryTime.split(":").map(Number);
  const startToday = new Date(now);
  startToday.setHours(Number.isNaN(hours) ? 18 : hours, Number.isNaN(minutes) ? 0 : minutes, 0, 0);

  const windowEnd = new Date(startToday.getTime() + durationMinutes * 60 * 1000);
  const isWithinWindow = now >= startToday && now < windowEnd;
  const hasPassedToday = now >= windowEnd;

  const nextStart = new Date(startToday);
  if (now >= startToday) {
    nextStart.setDate(nextStart.getDate() + 1);
  }

  const targetForCountdown = isWithinWindow ? startToday : now < startToday ? startToday : nextStart;
  const minutesUntilNext = Math.max(
    0,
    Math.ceil((targetForCountdown.getTime() - now.getTime()) / 60000)
  );

  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return {
    isWithinWindow,
    hasPassedToday,
    nextStart,
    windowEnd,
    minutesUntilNext,
    todayKey,
  };
}

export function formatTimeUntil(minutes: number): string {
  if (minutes <= 0) return "Now";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `in ${mins}m`;
  if (mins === 0) return `in ${hrs}h`;
  return `in ${hrs}h ${mins}m`;
}

export function isOnOrAfterLocalDayStart(
  isoTimestamp: string,
  referenceDate: Date
): boolean {
  const target = new Date(isoTimestamp);
  if (Number.isNaN(target.getTime())) return false;
  const dayStart = new Date(referenceDate);
  dayStart.setHours(0, 0, 0, 0);
  return target.getTime() >= dayStart.getTime();
}

export function getLocalDayKey(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "unknown";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function formatArchiveDayHeading(
  isoTimestamp: string,
  referenceDate: Date | null
): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "Earlier";

  return date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year:
      referenceDate && date.getFullYear() === referenceDate.getFullYear()
        ? undefined
        : "numeric",
  });
}

export function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseDateKey(dateKey: string): Date | null {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function getNextWorryPeriodDateKey(
  worryTime: string,
  now: Date | null
): string {
  const ref = now ?? new Date();
  const [hours, minutes] = worryTime.split(":").map(Number);
  const startToday = new Date(ref);
  startToday.setHours(
    Number.isNaN(hours) ? 18 : hours,
    Number.isNaN(minutes) ? 0 : minutes,
    0,
    0
  );

  const target = new Date(ref);
  if (ref >= startToday) {
    target.setDate(target.getDate() + 1);
  }
  return toLocalDateKey(target);
}

export function isScheduledForFuture(
  scheduledFor: string | null | undefined,
  todayKey: string
): boolean {
  if (!scheduledFor || !todayKey) return false;
  return scheduledFor > todayKey;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  if (!dateKey) return "";
  const parsed = parseDateKey(dateKey);
  if (!parsed) return "";
  const next = new Date(parsed);
  next.setDate(next.getDate() + days);
  return toLocalDateKey(next);
}

export function formatScheduledDateLabel(
  scheduledFor: string | null | undefined,
  todayKey: string
): string {
  if (!scheduledFor) return "Current Worry Period";
  if (todayKey && scheduledFor <= todayKey) return "Today’s Worry Period";

  if (todayKey) {
    const tomorrowKey = addDaysToDateKey(todayKey, 1);
    const parsed = parseDateKey(scheduledFor);
    if (tomorrowKey && parsed) {
      const shortDate = parsed.toLocaleDateString([], {
        month: "short",
        day: "numeric",
      });
      if (scheduledFor === tomorrowKey) {
        return `Tomorrow · ${shortDate}`;
      }
      return parsed.toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    }
  }

  return scheduledFor;
}

export function formatElapsedDuration(
  startIso: string | null | undefined,
  endIso: string | null | undefined
): string | null {
  if (!startIso || !endIso) return null;
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return null;
  }

  const diffMinutes = Math.round((endMs - startMs) / 60000);
  if (diffMinutes < 1) return "under a minute later";
  if (diffMinutes < 60) return `${diffMinutes} min later`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} later`;
  }

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays} ${diffDays === 1 ? "day" : "days"} later`;
}
