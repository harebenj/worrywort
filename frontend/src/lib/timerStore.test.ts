import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getLocalTodayKey,
  getTimerSnapshot,
  startNewWorryPeriodTimer,
  subscribeTimerStore,
  writeTimerState,
} from "./timerStore";

function createStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe("timerStore", () => {
  const originalWindow = globalThis.window;
  const originalStorage = globalThis.localStorage;

  beforeEach(() => {
    const windowMock = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as Window & typeof globalThis;

    vi.stubGlobal("window", windowMock);
    vi.stubGlobal("localStorage", createStorageMock());
    writeTimerState(null);
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalWindow === undefined) {
      vi.unstubAllGlobals();
    } else {
      vi.stubGlobal("window", originalWindow);
      vi.stubGlobal("localStorage", originalStorage);
    }
  });

  it("starts a running session with startedAt, endAt, and today's dateKey", () => {
    vi.useFakeTimers();
    const fixedNow = new Date(2026, 11, 20, 18, 0, 0).getTime();
    vi.setSystemTime(fixedNow);

    startNewWorryPeriodTimer(25);

    const snapshot = getTimerSnapshot();
    expect(snapshot).toEqual({
      status: "running",
      durationSeconds: 1500,
      remainingSeconds: 1500,
      endAt: fixedNow + 1500 * 1000,
      startedAt: fixedNow,
      dateKey: getLocalTodayKey(new Date(fixedNow)),
    });
  });

  it("clears timer state and notifies subscribers on writeTimerState", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeTimerStore(listener);

    startNewWorryPeriodTimer(10);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getTimerSnapshot()?.status).toBe("running");

    writeTimerState(null);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getTimerSnapshot()).toBeNull();

    unsubscribe();
    startNewWorryPeriodTimer(5);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
