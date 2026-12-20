"use client";

import * as React from "react";
import {
  getLocalTodayKey,
  getTimerServerSnapshot,
  getTimerSnapshot,
  startNewWorryPeriodTimer,
  subscribeTimerStore,
  writeTimerState,
  type TimerStatus,
} from "@/lib/timerStore";

export interface WorryPeriodTimerState {
  timerStatus: TimerStatus;
  remainingSeconds: number;
  progressPercent: number;
  sessionStartedAt: number | null;
  sessionId: number | null;
  groundingActivity: string | null;
  setSessionMetadata: (meta: {
    sessionId?: number | null;
    groundingActivity?: string | null;
  }) => void;
  startOrResumeTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  finishPeriod: () => void;
  extendFiveMinutes: () => void;
}

export function useWorryPeriodTimer(
  worryDurationMinutes: number,
  todayKey: string
): WorryPeriodTimerState {
  const configuredSeconds = worryDurationMinutes * 60;

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") {
      startNewWorryPeriodTimer(worryDurationMinutes);
      window.history.replaceState({}, "", "/worry-period");
    }
  }, [worryDurationMinutes]);

  const rawStoredTimer = React.useSyncExternalStore(
    subscribeTimerStore,
    getTimerSnapshot,
    getTimerServerSnapshot
  );

  // Reset yesterday's timer automatically when the local day changes
  const isStaleDayTimer = Boolean(
    rawStoredTimer && todayKey && rawStoredTimer.dateKey !== todayKey
  );

  React.useEffect(() => {
    if (isStaleDayTimer) {
      writeTimerState(null);
    }
  }, [isStaleDayTimer]);

  const storedTimer = isStaleDayTimer ? null : rawStoredTimer;
  const [nowMs, setNowMs] = React.useState<number | null>(null);

  const isStoredRunning = storedTimer?.status === "running";
  React.useEffect(() => {
    if (!isStoredRunning) return;
    const immediate = setTimeout(() => setNowMs(Date.now()), 0);
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => {
      clearTimeout(immediate);
      clearInterval(interval);
    };
  }, [isStoredRunning]);

  const sessionTotalSeconds =
    storedTimer && storedTimer.status !== "idle"
      ? storedTimer.durationSeconds
      : configuredSeconds;

  const remainingSeconds = React.useMemo(() => {
    if (!storedTimer || storedTimer.status === "idle") {
      return configuredSeconds;
    }
    if (storedTimer.status === "running" && storedTimer.endAt) {
      if (nowMs === null) {
        return storedTimer.remainingSeconds;
      }
      return Math.max(0, Math.ceil((storedTimer.endAt - nowMs) / 1000));
    }
    if (storedTimer.status === "completed") {
      return 0;
    }
    return storedTimer.remainingSeconds;
  }, [storedTimer, configuredSeconds, nowMs]);

  const timerStatus: TimerStatus = React.useMemo(() => {
    if (!storedTimer) return "idle";
    if (storedTimer.status === "running" && remainingSeconds <= 0) {
      return "completed";
    }
    return storedTimer.status;
  }, [storedTimer, remainingSeconds]);

  const startOrResumeTimer = React.useCallback(() => {
    const isFreshSession =
      timerStatus === "idle" || timerStatus === "completed";
    const baseSeconds = isFreshSession ? configuredSeconds : remainingSeconds;
    const total = isFreshSession ? configuredSeconds : sessionTotalSeconds;
    const now = Date.now();
    const startedAt = isFreshSession ? now : storedTimer?.startedAt ?? now;
    setNowMs(now);
    writeTimerState({
      status: "running",
      durationSeconds: total,
      remainingSeconds: baseSeconds,
      endAt: now + baseSeconds * 1000,
      startedAt,
      dateKey: todayKey || getLocalTodayKey(),
    });
  }, [
    timerStatus,
    configuredSeconds,
    remainingSeconds,
    sessionTotalSeconds,
    storedTimer,
    todayKey,
  ]);

  const pauseTimer = React.useCallback(() => {
    writeTimerState({
      status: "paused",
      durationSeconds: sessionTotalSeconds,
      remainingSeconds,
      endAt: null,
      startedAt: storedTimer?.startedAt ?? Date.now(),
      dateKey: todayKey || getLocalTodayKey(),
      sessionId: storedTimer?.sessionId ?? null,
      groundingActivity: storedTimer?.groundingActivity ?? null,
    });
  }, [sessionTotalSeconds, remainingSeconds, storedTimer, todayKey]);

  const resetTimer = React.useCallback(() => {
    writeTimerState(null);
  }, []);

  const finishPeriod = React.useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    writeTimerState({
      status: "completed",
      durationSeconds: sessionTotalSeconds,
      remainingSeconds: 0,
      endAt: null,
      startedAt: storedTimer?.startedAt ?? now,
      dateKey: todayKey || getLocalTodayKey(),
      sessionId: storedTimer?.sessionId ?? null,
      groundingActivity: storedTimer?.groundingActivity ?? null,
    });
  }, [sessionTotalSeconds, storedTimer, todayKey]);

  const extendFiveMinutes = React.useCallback(() => {
    const extra = 5 * 60;
    const now = Date.now();
    setNowMs(now);
    writeTimerState({
      status: "running",
      durationSeconds: sessionTotalSeconds + extra,
      remainingSeconds: extra,
      endAt: now + extra * 1000,
      startedAt: storedTimer?.startedAt ?? now,
      dateKey: todayKey || getLocalTodayKey(),
      sessionId: storedTimer?.sessionId ?? null,
      groundingActivity: storedTimer?.groundingActivity ?? null,
    });
  }, [sessionTotalSeconds, storedTimer, todayKey]);

  const setSessionMetadata = React.useCallback(
    (meta: { sessionId?: number | null; groundingActivity?: string | null }) => {
      const latest = getTimerSnapshot();
      if (!latest) return;
      writeTimerState({
        ...latest,
        ...(meta.sessionId !== undefined ? { sessionId: meta.sessionId } : {}),
        ...(meta.groundingActivity !== undefined
          ? { groundingActivity: meta.groundingActivity }
          : {}),
      });
    },
    []
  );

  const progressPercent =
    sessionTotalSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((sessionTotalSeconds - remainingSeconds) / sessionTotalSeconds) *
              100
          )
        )
      : 0;

  return {
    timerStatus,
    remainingSeconds,
    progressPercent,
    sessionStartedAt: storedTimer?.startedAt ?? null,
    sessionId: storedTimer?.sessionId ?? null,
    groundingActivity: storedTimer?.groundingActivity ?? null,
    setSessionMetadata,
    startOrResumeTimer,
    pauseTimer,
    resetTimer,
    finishPeriod,
    extendFiveMinutes,
  };
}
