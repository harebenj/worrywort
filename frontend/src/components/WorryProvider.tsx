"use client";

import * as React from "react";
import {
  createWorry,
  deleteWorry,
  fetchSettings,
  fetchWorries,
  updateSettings,
  updateWorry,
} from "@/lib/api";
import {
  formatTime12h,
  getWorryScheduleStatus,
  type WorryScheduleStatus,
} from "@/lib/time";
import type { Worry, WorrySettings } from "@/lib/types";

interface WorryContextValue {
  worries: Worry[];
  pendingCount: number;
  completedCount: number;
  settings: WorrySettings;
  loading: boolean;
  error: string | null;
  schedule: WorryScheduleStatus;
  promptOpen: boolean;
  dismissPromptForToday: () => void;
  refresh: () => Promise<void>;
  addWorry: (content: string) => Promise<Worry>;
  toggleWorry: (worry: Worry) => Promise<Worry>;
  editWorry: (id: number, content: string) => Promise<Worry>;
  removeWorry: (id: number) => Promise<void>;
  saveSettings: (
    worryTime: string,
    durationMinutes: number
  ) => Promise<WorrySettings>;
}

const DEFAULT_SETTINGS: WorrySettings = {
  id: 0,
  worry_time: "18:00",
  worry_duration_minutes: 30,
  updated_at: "",
};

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

const WorryContext = React.createContext<WorryContextValue | undefined>(
  undefined
);

export function WorryProvider({ children }: { children: React.ReactNode }) {
  const [worries, setWorries] = React.useState<Worry[]>([]);
  const [settings, setSettings] =
    React.useState<WorrySettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [now, setNow] = React.useState<Date | null>(null);

  const dismissedDate = React.useSyncExternalStore(
    subscribeDismiss,
    getDismissSnapshot,
    getDismissServerSnapshot
  );

  const loadData = React.useCallback(async () => {
    const [loadedWorries, loadedSettings] = await Promise.all([
      fetchWorries(),
      fetchSettings(),
    ]);
    return { loadedWorries, loadedSettings };
  }, []);

  const refresh = React.useCallback(async () => {
    try {
      const { loadedWorries, loadedSettings } = await loadData();
      setError(null);
      setWorries(loadedWorries);
      setSettings(loadedSettings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Worrywort backend."
      );
    } finally {
      setLoading(false);
    }
  }, [loadData]);

  React.useEffect(() => {
    let active = true;
    loadData()
      .then(({ loadedWorries, loadedSettings }) => {
        if (!active) return;
        setError(null);
        setNow(new Date());
        setWorries(loadedWorries);
        setSettings(loadedSettings);
      })
      .catch((err) => {
        if (!active) return;
        setNow(new Date());
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to Worrywort backend."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadData]);

  // Keep schedule clock fresh every 15 seconds for Worry Period prompts
  React.useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const schedule = React.useMemo(
    () =>
      getWorryScheduleStatus(
        settings.worry_time,
        settings.worry_duration_minutes,
        now
      ),
    [settings.worry_time, settings.worry_duration_minutes, now]
  );

  const pendingCount = React.useMemo(
    () => worries.filter((w) => w.status === "pending").length,
    [worries]
  );

  const completedCount = worries.length - pendingCount;

  const promptOpen =
    !loading &&
    schedule.isWithinWindow &&
    dismissedDate !== schedule.todayKey;

  // Fire a browser notification once per day when Worry Time opens (if permission granted)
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
        body: `Your ${settings.worry_duration_minutes}-minute session (${formatTime12h(settings.worry_time)}) is ready with ${pendingCount} ${pendingCount === 1 ? "worry" : "worries"}.`,
        icon: "/icon.svg",
      });
    } catch {
      // Ignore notification errors on platforms requiring ServiceWorkerRegistration
    }
  }, [
    promptOpen,
    schedule.todayKey,
    settings.worry_duration_minutes,
    settings.worry_time,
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

  const addWorry = React.useCallback(async (content: string) => {
    const created = await createWorry(content);
    setWorries((prev) => [created, ...prev]);
    return created;
  }, []);

  const toggleWorry = React.useCallback(async (worry: Worry) => {
    const nextStatus = worry.status === "pending" ? "completed" : "pending";
    const updated = await updateWorry(worry.id, { status: nextStatus });
    setWorries((prev) => {
      const next = prev.map((item) => (item.id === worry.id ? updated : item));
      return next.sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === "pending" ? -1 : 1;
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
    });
    return updated;
  }, []);

  const editWorry = React.useCallback(async (id: number, content: string) => {
    const updated = await updateWorry(id, { content });
    setWorries((prev) =>
      prev.map((item) => (item.id === id ? updated : item))
    );
    return updated;
  }, []);

  const removeWorry = React.useCallback(async (id: number) => {
    await deleteWorry(id);
    setWorries((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const saveSettings = React.useCallback(
    async (worryTime: string, durationMinutes: number) => {
      const updated = await updateSettings({
        worry_time: worryTime,
        worry_duration_minutes: durationMinutes,
      });
      setSettings(updated);
      return updated;
    },
    []
  );

  const value = React.useMemo<WorryContextValue>(
    () => ({
      worries,
      pendingCount,
      completedCount,
      settings,
      loading,
      error,
      schedule,
      promptOpen,
      dismissPromptForToday,
      refresh,
      addWorry,
      toggleWorry,
      editWorry,
      removeWorry,
      saveSettings,
    }),
    [
      worries,
      pendingCount,
      completedCount,
      settings,
      loading,
      error,
      schedule,
      promptOpen,
      dismissPromptForToday,
      refresh,
      addWorry,
      toggleWorry,
      editWorry,
      removeWorry,
      saveSettings,
    ]
  );

  return (
    <WorryContext.Provider value={value}>{children}</WorryContext.Provider>
  );
}

export function useWorryApp(): WorryContextValue {
  const ctx = React.useContext(WorryContext);
  if (!ctx) {
    throw new Error("useWorryApp must be used inside WorryProvider");
  }
  return ctx;
}
