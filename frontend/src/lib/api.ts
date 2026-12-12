import type { Worry, WorrySettings, WorryStatus } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_ORIGIN
  ? `${process.env.NEXT_PUBLIC_API_ORIGIN.replace(/\/$/, "")}/api`
  : "/api";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      Array.isArray(data?.errors) && data.errors.length > 0
        ? data.errors.join(", ")
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data as T;
}

export async function fetchWorries(): Promise<Worry[]> {
  const data = await requestJson<{ worries: Worry[] }>("/worries");
  return data.worries;
}

export async function createWorry(content: string): Promise<Worry> {
  const data = await requestJson<{ worry: Worry }>("/worries", {
    method: "POST",
    body: JSON.stringify({ worry: { content } }),
  });
  return data.worry;
}

export async function updateWorry(
  id: number,
  updates: { content?: string; status?: WorryStatus }
): Promise<Worry> {
  const data = await requestJson<{ worry: Worry }>(`/worries/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ worry: updates }),
  });
  return data.worry;
}

export async function deleteWorry(id: number): Promise<void> {
  await requestJson<void>(`/worries/${id}`, {
    method: "DELETE",
  });
}

export async function fetchSettings(): Promise<WorrySettings> {
  const data = await requestJson<{ settings: WorrySettings }>("/settings");
  return data.settings;
}

export async function updateSettings(updates: {
  worry_time: string;
  worry_duration_minutes: number;
}): Promise<WorrySettings> {
  const data = await requestJson<{ settings: WorrySettings }>("/settings", {
    method: "PATCH",
    body: JSON.stringify({ settings: updates }),
  });
  return data.settings;
}
