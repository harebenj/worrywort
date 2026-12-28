import type {
  AdminUser,
  Appraisal,
  AppraisalClassification,
  AppraisalFactResponse,
  AppraisalProofResult,
  AppraisalStatus,
  InvitePreview,
  SimilarWorriesResult,
  SubWorrySuggestion,
  User,
  Worry,
  WorryCategory,
  WorryPeriodSession,
  WorryResolutionType,
  WorrySettings,
  WorryStatus,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_ORIGIN
  ? `${process.env.NEXT_PUBLIC_API_ORIGIN.replace(/\/$/, "")}/api`
  : "/api";

const TOKEN_STORAGE_KEY = "worrywort_auth_token";

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  options?: { skipAuthHandling?: boolean }
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !options?.skipAuthHandling) {
      setAuthToken(null);
      unauthorizedHandler?.();
    }
    const message =
      Array.isArray(data?.errors) && data.errors.length > 0
        ? data.errors.join(", ")
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export async function fetchSession(): Promise<User> {
  const data = await requestJson<{ user: User }>("/session");
  return data.user;
}

export async function loginSession(
  email: string,
  password: string
): Promise<{ token: string; user: User }> {
  const data = await requestJson<{ token: string; user: User }>(
    "/session",
    {
      method: "POST",
      body: JSON.stringify({ session: { email, password } }),
    },
    { skipAuthHandling: true }
  );
  setAuthToken(data.token);
  return data;
}

export async function logoutSession(): Promise<void> {
  try {
    await requestJson<void>(
      "/session",
      { method: "DELETE" },
      { skipAuthHandling: true }
    );
  } finally {
    setAuthToken(null);
  }
}

export async function updatePassword(
  currentPassword: string,
  password: string,
  passwordConfirmation: string
): Promise<void> {
  await requestJson<{ message: string }>("/password", {
    method: "PATCH",
    body: JSON.stringify({
      password: {
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      },
    }),
  });
}

export async function fetchWorries(): Promise<Worry[]> {
  const data = await requestJson<{ worries: Worry[] }>("/worries");
  return data.worries;
}

export async function fetchWorry(id: number): Promise<Worry> {
  const data = await requestJson<{ worry: Worry }>(`/worries/${id}`);
  return data.worry;
}

export async function createWorry(payload: {
  content: string;
  category?: WorryCategory;
  parent_id?: number | null;
  scheduled_for?: string | null;
  notes?: string | null;
  initial_intensity?: number | null;
  review_intensity?: number | null;
}): Promise<Worry> {
  const data = await requestJson<{ worry: Worry }>("/worries", {
    method: "POST",
    body: JSON.stringify({ worry: payload }),
  });
  return data.worry;
}

export async function updateWorry(
  id: number,
  updates: {
    content?: string;
    status?: WorryStatus;
    resolution_type?: WorryResolutionType;
    category?: WorryCategory;
    scheduled_for?: string | null;
    notes?: string | null;
    parent_id?: number | null;
    initial_intensity?: number | null;
    review_intensity?: number | null;
  }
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
  timezone?: string;
  push_enabled?: boolean;
}): Promise<WorrySettings> {
  const data = await requestJson<{ settings: WorrySettings }>("/settings", {
    method: "PATCH",
    body: JSON.stringify({ settings: updates }),
  });
  return data.settings;
}

export async function fetchPushConfig(): Promise<{
  vapid_public_key: string | null;
  subscription_count: number;
}> {
  return requestJson<{
    vapid_public_key: string | null;
    subscription_count: number;
  }>("/push_subscriptions");
}

export async function savePushSubscription(subscription: {
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<{ subscribed: boolean; subscription_count: number }> {
  return requestJson<{ subscribed: boolean; subscription_count: number }>(
    "/push_subscriptions",
    {
      method: "POST",
      body: JSON.stringify({ subscription }),
    }
  );
}

export async function deletePushSubscription(endpoint?: string): Promise<void> {
  const query = endpoint ? `?endpoint=${encodeURIComponent(endpoint)}` : "";
  await requestJson<void>(`/push_subscriptions${query}`, {
    method: "DELETE",
  });
}

export async function sendTestPush(): Promise<{ sent: number }> {
  return requestJson<{ sent: number }>("/push_subscriptions/test", {
    method: "POST",
  });
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const data = await requestJson<{ users: AdminUser[] }>("/admin/users");
  return data.users;
}

export async function createAdminUser(payload: {
  name: string;
  email: string;
  password?: string;
  admin?: boolean;
}): Promise<{ user: AdminUser; invite_token: string | null }> {
  return requestJson<{ user: AdminUser; invite_token: string | null }>(
    "/admin/users",
    {
      method: "POST",
      body: JSON.stringify({ user: payload }),
    }
  );
}

export async function reissueAdminUserInvite(
  id: number
): Promise<{ user: AdminUser; invite_token: string }> {
  return requestJson<{ user: AdminUser; invite_token: string }>(
    `/admin/users/${id}/reinvite`,
    {
      method: "POST",
    }
  );
}

export async function fetchInvite(token: string): Promise<InvitePreview> {
  const data = await requestJson<{ invite: InvitePreview }>(
    `/invites/${encodeURIComponent(token)}`,
    undefined,
    { skipAuthHandling: true }
  );
  return data.invite;
}

export async function acceptInvite(
  token: string,
  password: string,
  passwordConfirmation: string
): Promise<{ token: string; user: User }> {
  const data = await requestJson<{ token: string; user: User }>(
    `/invites/${encodeURIComponent(token)}/accept`,
    {
      method: "POST",
      body: JSON.stringify({
        invite: {
          password,
          password_confirmation: passwordConfirmation,
        },
      }),
    },
    { skipAuthHandling: true }
  );
  setAuthToken(data.token);
  return data;
}

export async function deleteAdminUser(id: number): Promise<void> {
  await requestJson<void>(`/admin/users/${id}`, {
    method: "DELETE",
  });
}

export async function suggestSubWorries(
  id: number
): Promise<SubWorrySuggestion[]> {
  const data = await requestJson<{ suggestions: SubWorrySuggestion[] }>(
    `/worries/${id}/suggest_sub_worries`,
    {
      method: "POST",
    }
  );
  return data.suggestions;
}

export async function findSimilarWorries(
  id: number
): Promise<SimilarWorriesResult> {
  return requestJson<SimilarWorriesResult>(
    `/worries/${id}/similar_worries`,
    {
      method: "POST",
    }
  );
}

export async function fetchWorryPeriodSessions(): Promise<
  WorryPeriodSession[]
> {
  const data = await requestJson<{ sessions: WorryPeriodSession[] }>(
    "/worry_period_sessions"
  );
  return data.sessions;
}

export async function createWorryPeriodSession(payload: {
  session_date?: string;
  duration_minutes: number;
  resolved_count: number;
  faded_count: number;
  broken_down_count: number;
  grounding_activity?: string | null;
  completed_at?: string;
}): Promise<WorryPeriodSession> {
  const data = await requestJson<{ session: WorryPeriodSession }>(
    "/worry_period_sessions",
    {
      method: "POST",
      body: JSON.stringify({ worry_period_session: payload }),
    }
  );
  return data.session;
}

export async function updateWorryPeriodSession(
  id: number,
  updates: {
    duration_minutes?: number;
    resolved_count?: number;
    faded_count?: number;
    broken_down_count?: number;
    grounding_activity?: string | null;
    completed_at?: string;
  }
): Promise<WorryPeriodSession> {
  const data = await requestJson<{ session: WorryPeriodSession }>(
    `/worry_period_sessions/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify({ worry_period_session: updates }),
    }
  );
  return data.session;
}

export async function fetchAppraisals(
  status?: AppraisalStatus
): Promise<Appraisal[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await requestJson<{ appraisals: Appraisal[] }>(
    `/appraisals${query}`
  );
  return data.appraisals;
}

export async function createAppraisal(payload: {
  situation: string;
  automatic_appraisal: string;
  emotion: string;
  initial_intensity?: number | null;
}): Promise<Appraisal> {
  const data = await requestJson<{ appraisal: Appraisal }>("/appraisals", {
    method: "POST",
    body: JSON.stringify({ appraisal: payload }),
  });
  return data.appraisal;
}

export async function updateAppraisal(
  id: number,
  updates: {
    situation?: string;
    automatic_appraisal?: string;
    emotion?: string;
    initial_intensity?: number | null;
    review_intensity?: number | null;
    status?: AppraisalStatus;
    classification?: AppraisalClassification;
    fact_response?: AppraisalFactResponse;
    reappraisal?: string | null;
    additional_evidence?: string | null;
    coping_statement?: string | null;
    reappraisal_prompt_used?: string | null;
    linked_worry_id?: number | null;
  }
): Promise<Appraisal> {
  const data = await requestJson<{ appraisal: Appraisal }>(
    `/appraisals/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify({ appraisal: updates }),
    }
  );
  return data.appraisal;
}

export async function deleteAppraisal(id: number): Promise<void> {
  await requestJson<void>(`/appraisals/${id}`, {
    method: "DELETE",
  });
}

export async function findAppraisalProof(
  id: number
): Promise<AppraisalProofResult> {
  return requestJson<AppraisalProofResult>(`/appraisals/${id}/similar_proof`, {
    method: "POST",
  });
}
