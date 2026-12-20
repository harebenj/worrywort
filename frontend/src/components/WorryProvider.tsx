"use client";

import * as React from "react";
import {
  createWorry,
  deletePushSubscription,
  deleteWorry,
  fetchSession,
  fetchSettings,
  fetchWorries,
  getAuthToken,
  loginSession,
  logoutSession,
  setAuthToken,
  setUnauthorizedHandler,
  updateSettings,
  updateWorry,
} from "@/lib/api";
import {
  getExistingPushSubscription,
  registerServiceWorker,
  syncExistingPushSubscription,
} from "@/lib/push";
import {
  formatTime12h,
  getWorryScheduleStatus,
  isOnOrAfterLocalDayStart,
  isScheduledForFuture,
  type WorryScheduleStatus,
} from "@/lib/time";
import type {
  User,
  Worry,
  WorryCategory,
  WorryResolutionType,
  WorrySettings,
  WorryStatus,
} from "@/lib/types";

interface CreateWorryInput {
  content: string;
  category?: WorryCategory;
  parent_id?: number | null;
  scheduled_for?: string | null;
  notes?: string | null;
  initial_intensity?: number | null;
  review_intensity?: number | null;
}

interface UpdateWorryInput {
  content?: string;
  status?: WorryStatus;
  resolution_type?: WorryResolutionType;
  category?: WorryCategory;
  scheduled_for?: string | null;
  notes?: string | null;
  initial_intensity?: number | null;
  review_intensity?: number | null;
}

interface WorryContextValue {
  user: User | null;
  authChecking: boolean;
  worries: Worry[];
  pendingWorries: Worry[];
  upcomingWorries: Worry[];
  completedTodayWorries: Worry[];
  archivedWorries: Worry[];
  pendingCount: number;
  upcomingCount: number;
  completedTodayCount: number;
  archivedCount: number;
  settings: WorrySettings;
  loading: boolean;
  error: string | null;
  now: Date | null;
  schedule: WorryScheduleStatus;
  promptOpen: boolean;
  dismissPromptForToday: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  addWorry: (input: string | CreateWorryInput) => Promise<Worry>;
  toggleWorry: (
    worry: Worry,
    resolutionType?: Exclude<WorryResolutionType, null>
  ) => Promise<Worry>;
  editWorry: (id: number, content: string) => Promise<Worry>;
  patchWorry: (id: number, updates: UpdateWorryInput) => Promise<Worry>;
  removeWorry: (id: number) => Promise<void>;
  saveSettings: (updates: {
    worry_time: string;
    worry_duration_minutes: number;
    timezone?: string;
    push_enabled?: boolean;
  }) => Promise<WorrySettings>;
}

const DEFAULT_SETTINGS: WorrySettings = {
  id: 0,
  worry_time: "18:00",
  worry_duration_minutes: 30,
  timezone: "America/New_York",
  push_enabled: true,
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
  const [user, setUser] = React.useState<User | null>(null);
  const [authChecking, setAuthChecking] = React.useState(true);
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

  React.useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setWorries([]);
      setSettings(DEFAULT_SETTINGS);
      setError(null);
      setLoading(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const loadData = React.useCallback(async () => {
    const [loadedWorries, loadedSettings] = await Promise.all([
      fetchWorries(),
      fetchSettings(),
    ]);
    return { loadedWorries, loadedSettings };
  }, []);

  const refresh = React.useCallback(async () => {
    if (!getAuthToken()) return;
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
    const token = getAuthToken();

    if (!token) {
      Promise.resolve().then(() => {
        if (!active) return;
        setNow(new Date());
        setAuthChecking(false);
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    Promise.all([fetchSession(), loadData()])
      .then(([loadedUser, { loadedWorries, loadedSettings }]) => {
        if (!active) return;
        setUser(loadedUser);
        setError(null);
        setNow(new Date());
        setWorries(loadedWorries);
        setSettings(loadedSettings);
      })
      .catch((err) => {
        if (!active) return;
        setNow(new Date());
        if (!getAuthToken()) {
          setUser(null);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to connect to Worrywort backend."
          );
        }
      })
      .finally(() => {
        if (active) {
          setAuthChecking(false);
          setLoading(false);
        }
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

  // Register PWA service worker and sync existing push subscription when signed in
  React.useEffect(() => {
    if (!user) return;
    registerServiceWorker()
      .then(() => syncExistingPushSubscription())
      .catch(() => {
        // Ignore service worker registration errors in unsupported contexts
      });
  }, [user]);

  const login = React.useCallback(
    async (email: string, password: string) => {
      const result = await loginSession(email, password);
      setUser(result.user);
      setLoading(true);
      try {
        const { loadedWorries, loadedSettings } = await loadData();
        setError(null);
        setNow(new Date());
        setWorries(loadedWorries);
        setSettings(loadedSettings);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Signed in, but could not load worries."
        );
      } finally {
        setLoading(false);
      }
    },
    [loadData]
  );

  const logout = React.useCallback(async () => {
    try {
      const existingSub = await getExistingPushSubscription();
      if (existingSub) {
        await deletePushSubscription(existingSub.endpoint);
      }
    } catch {
      // Proceed with logout even if push cleanup fails
    }
    await logoutSession();
    setAuthToken(null);
    setUser(null);
    setWorries([]);
    setSettings(DEFAULT_SETTINGS);
    setError(null);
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

  const { pendingWorries, upcomingWorries } = React.useMemo(() => {
    const due: Worry[] = [];
    const upcoming: Worry[] = [];
    for (const worry of worries) {
      if (worry.status !== "pending") continue;
      if (isScheduledForFuture(worry.scheduled_for, schedule.todayKey)) {
        upcoming.push(worry);
      } else {
        due.push(worry);
      }
    }
    upcoming.sort((a, b) => {
      const da = a.scheduled_for ?? "";
      const db = b.scheduled_for ?? "";
      if (da !== db) return da.localeCompare(db);
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
    return { pendingWorries: due, upcomingWorries: upcoming };
  }, [worries, schedule.todayKey]);

  const { completedTodayWorries, archivedWorries } = React.useMemo(() => {
    const completed = worries
      .filter((w) => w.status === "completed")
      .sort((a, b) => {
        const timeA = new Date(a.completed_at ?? a.updated_at).getTime();
        const timeB = new Date(b.completed_at ?? b.updated_at).getTime();
        return timeB - timeA;
      });

    if (!now) {
      return {
        completedTodayWorries: [] as Worry[],
        archivedWorries: [] as Worry[],
      };
    }

    const today: Worry[] = [];
    const archived: Worry[] = [];
    for (const worry of completed) {
      const completedStamp = worry.completed_at ?? worry.updated_at;
      if (isOnOrAfterLocalDayStart(completedStamp, now)) {
        today.push(worry);
      } else {
        archived.push(worry);
      }
    }

    return {
      completedTodayWorries: today,
      archivedWorries: archived,
    };
  }, [worries, now]);

  const pendingCount = pendingWorries.length;
  const upcomingCount = upcomingWorries.length;
  const completedTodayCount = completedTodayWorries.length;
  const archivedCount = archivedWorries.length;

  const promptOpen =
    Boolean(user) &&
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

  const addWorry = React.useCallback(
    async (input: string | CreateWorryInput) => {
      const payload = typeof input === "string" ? { content: input } : input;
      const created = await createWorry(payload);
      await refresh();
      return created;
    },
    [refresh]
  );

  const patchWorry = React.useCallback(
    async (id: number, updates: UpdateWorryInput) => {
      const updated = await updateWorry(id, updates);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const toggleWorry = React.useCallback(
    async (
      worry: Worry,
      resolutionType?: Exclude<WorryResolutionType, null>
    ) => {
      const nextStatus: WorryStatus =
        worry.status === "pending" ? "completed" : "pending";
      return patchWorry(
        worry.id,
        nextStatus === "completed"
          ? {
              status: nextStatus,
              resolution_type: resolutionType ?? "resolved",
            }
          : { status: nextStatus }
      );
    },
    [patchWorry]
  );

  const editWorry = React.useCallback(
    async (id: number, content: string) => {
      return patchWorry(id, { content });
    },
    [patchWorry]
  );

  const removeWorry = React.useCallback(
    async (id: number) => {
      await deleteWorry(id);
      await refresh();
    },
    [refresh]
  );

  const saveSettings = React.useCallback(
    async (updates: {
      worry_time: string;
      worry_duration_minutes: number;
      timezone?: string;
      push_enabled?: boolean;
    }) => {
      const updated = await updateSettings(updates);
      setSettings(updated);
      return updated;
    },
    []
  );

  const value = React.useMemo<WorryContextValue>(
    () => ({
      user,
      authChecking,
      worries,
      pendingWorries,
      upcomingWorries,
      completedTodayWorries,
      archivedWorries,
      pendingCount,
      upcomingCount,
      completedTodayCount,
      archivedCount,
      settings,
      loading,
      error,
      now,
      schedule,
      promptOpen,
      dismissPromptForToday,
      login,
      logout,
      refresh,
      addWorry,
      toggleWorry,
      editWorry,
      patchWorry,
      removeWorry,
      saveSettings,
    }),
    [
      user,
      authChecking,
      worries,
      pendingWorries,
      upcomingWorries,
      completedTodayWorries,
      archivedWorries,
      pendingCount,
      upcomingCount,
      completedTodayCount,
      archivedCount,
      settings,
      loading,
      error,
      now,
      schedule,
      promptOpen,
      dismissPromptForToday,
      login,
      logout,
      refresh,
      addWorry,
      toggleWorry,
      editWorry,
      patchWorry,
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
