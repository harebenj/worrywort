"use client";

import * as React from "react";
import { formatTime12h, type WorryScheduleStatus } from "@/lib/time";

const DISMISS_STORAGE_KEY = "worrywort_dismissed_prompt_date";
const NOTIFIED_STORAGE_KEY = "worrywort_notified_prompt_date";
const dismissListeners = new Set<() => void>();

function subscribeDismiss(listener: () => void) {
  dismissListeners.add(listener);
  return () => {
    dismissListeners.delete(listener);
  };
}

function getDismissSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(DISMISS_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getDismissServerSnapshot(): string | null {
  return null;
}

export function useLocalPeriodPrompt({
  enabled,
  schedule,
  worryTime,
  worryDurationMinutes,
  pendingCount,
}: {
  enabled: boolean;
  schedule: WorryScheduleStatus;
  worryTime: string;
  worryDurationMinutes: number;
  pendingCount: number;
}): { promptOpen: boolean; dismissPromptForToday: () => void } {
  const dismissedDate = React.useSyncExternalStore(
    subscribeDismiss,
    getDismissSnapshot,
    getDismissServerSnapshot
  );

  const promptOpen =
    enabled &&
    schedule.isWithinWindow &&
    dismissedDate !== schedule.todayKey;

  React.useEffect(() => {
    if (
      !promptOpen ||
      typeof window === "undefined" ||
      !("Notification" in window)
    ) {
      return;
    }
    if (Notification.permission !== "granted") {
      return;
    }

    try {
      const alreadyNotified = localStorage.getItem(NOTIFIED_STORAGE_KEY);
      if (alreadyNotified === schedule.todayKey) {
        return;
      }
      localStorage.setItem(NOTIFIED_STORAGE_KEY, schedule.todayKey);
      new Notification("Time for your Worry Period", {
        body: `Your ${worryDurationMinutes}-minute session (${formatTime12h(
          worryTime
        )}) is ready with ${pendingCount} ${
          pendingCount === 1 ? "worry" : "worries"
        }.`,
        icon: "/icon.svg",
      });
    } catch {
      // Ignore notification errors on platforms requiring ServiceWorkerRegistration
    }
  }, [
    promptOpen,
    schedule.todayKey,
    worryDurationMinutes,
    worryTime,
    pendingCount,
  ]);

  const dismissPromptForToday = React.useCallback(() => {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, schedule.todayKey);
    } catch {
      // Ignore storage failures
    }
    for (const listener of dismissListeners) {
      listener();
    }
  }, [schedule.todayKey]);

  return { promptOpen, dismissPromptForToday };
}
