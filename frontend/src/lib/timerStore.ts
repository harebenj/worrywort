export type TimerStatus = "idle" | "running" | "paused" | "completed";

export interface StoredTimerState {
  status: TimerStatus;
  durationSeconds: number;
  remainingSeconds: number;
  endAt: number | null;
  startedAt?: number;
  dateKey?: string;
  sessionId?: number | null;
  groundingActivity?: string | null;
}

export function getLocalTodayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const TIMER_STORAGE_KEY = "worrywort_period_timer_v1";
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedParsed: StoredTimerState | null = null;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeTimerStore(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === TIMER_STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function getTimerSnapshot(): StoredTimerState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    cachedParsed = raw ? (JSON.parse(raw) as StoredTimerState) : null;
    return cachedParsed;
  } catch {
    return null;
  }
}

export function getTimerServerSnapshot(): StoredTimerState | null {
  return null;
}

export function writeTimerState(next: StoredTimerState | null): void {
  if (typeof window === "undefined") return;
  try {
    if (next === null) {
      localStorage.removeItem(TIMER_STORAGE_KEY);
      cachedRaw = null;
      cachedParsed = null;
    } else {
      const serialized = JSON.stringify(next);
      localStorage.setItem(TIMER_STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedParsed = next;
    }
  } catch {
    // Ignore storage failures
  }
  notifyListeners();
}

export function startNewWorryPeriodTimer(durationMinutes: number): void {
  const durationSeconds = Math.max(1, durationMinutes) * 60;
  const now = Date.now();
  writeTimerState({
    status: "running",
    durationSeconds,
    remainingSeconds: durationSeconds,
    endAt: now + durationSeconds * 1000,
    startedAt: now,
    dateKey: getLocalTodayKey(),
  });
}
