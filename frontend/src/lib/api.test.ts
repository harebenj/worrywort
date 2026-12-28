import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  acceptInvite,
  ApiError,
  createAppraisal,
  deleteWorry,
  fetchInvite,
  fetchWorries,
  fetchWorryPeriodSessions,
  findAppraisalProof,
  findSimilarWorries,
  getAuthToken,
  getErrorMessage,
  loginSession,
  setAuthToken,
  setUnauthorizedHandler,
} from "./api";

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

describe("api client", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", createStorageMock());
    setAuthToken(null);
    setUnauthorizedHandler(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("extracts readable error messages with fallback", () => {
    expect(getErrorMessage(new Error("Server down"), "Fallback")).toBe(
      "Server down"
    );
    expect(getErrorMessage("unexpected", "Fallback")).toBe("Fallback");
  });

  it("attaches Bearer token from storage and parses JSON responses", async () => {
    setAuthToken("secret-token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ worries: [{ id: 1, content: "Test" }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const worries = await fetchWorries();

    expect(worries).toHaveLength(1);
    const [, init] = fetchMock.mock.calls[0];
    const headers = init.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer secret-token");
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("handles 204 No Content without calling response.json", async () => {
    const jsonSpy = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 204,
        json: jsonSpy,
      })
    );

    await expect(deleteWorry(42)).resolves.toBeUndefined();
    expect(jsonSpy).not.toHaveBeenCalled();
  });

  it("clears token and invokes unauthorizedHandler on 401", async () => {
    setAuthToken("expired-token");
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ errors: ["Authentication required"] }),
      })
    );

    await expect(fetchWorries()).rejects.toMatchObject({
      name: "Error",
      message: "Authentication required",
      status: 401,
    } satisfies Partial<ApiError>);

    expect(getAuthToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("does not invoke unauthorizedHandler on failed login", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ errors: ["Invalid email or password"] }),
      })
    );

    await expect(
      loginSession("user@example.com", "wrong")
    ).rejects.toThrow("Invalid email or password");
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("posts to similar_worries and returns matched past perspectives", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        checked_count: 4,
        matches: [
          {
            id: 9,
            content: "Anxious before team presentation",
            category: "non_actionable",
            resolution_type: "faded",
            notes: "Went fine after first slide",
            initial_intensity: 8,
            review_intensity: 3,
            completed_at: "2026-12-10T18:00:00Z",
            reason: "Similar speaking anxiety before a group.",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await findSimilarWorries(15);

    expect(result.checked_count).toBe(4);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].resolution_type).toBe("faded");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  });

  it("fetches recent worry period sessions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          sessions: [{ id: 3, grounding_activity: "walk" }],
        }),
      })
    );

    const sessions = await fetchWorryPeriodSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].grounding_activity).toBe("walk");
  });

  it("posts a new appraisal to /appraisals and returns created record", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        appraisal: {
          id: 5,
          situation: "Coworker asked for help",
          automatic_appraisal: "I must say yes or I'm selfish",
          emotion: "Guilt",
          status: "pending",
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const created = await createAppraisal({
      situation: "Coworker asked for help",
      automatic_appraisal: "I must say yes or I'm selfish",
      emotion: "Guilt",
      initial_intensity: 7,
    });

    expect(created.id).toBe(5);
    expect(created.status).toBe("pending");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  });

  it("posts to similar_proof and returns mixed worry and appraisal proof", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          checked_count: 2,
          matches: [
            {
              ref: "appraisal:9",
              source_type: "appraisal",
              id: 9,
              title: "I must fix it",
              subtitle: "Coworker stressed",
              resolution_label: "Opinion · Reappraised",
              reason: "Similar guilt pattern shifted from 7 to 2.",
            },
          ],
        }),
      })
    );

    const proof = await findAppraisalProof(5);
    expect(proof.checked_count).toBe(2);
    expect(proof.matches[0].source_type).toBe("appraisal");
  });

  it("loads and accepts invite tokens without triggering auth errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          invite: {
            name: "Friend",
            email: "friend@example.com",
            expires_at: "2027-01-04T12:00:00Z",
          },
        }),
      })
    );

    const preview = await fetchInvite("tok-123");
    expect(preview.name).toBe("Friend");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          token: "session-xyz",
          user: { id: 8, name: "Friend", email: "friend@example.com", admin: false },
        }),
      })
    );

    const accepted = await acceptInvite("tok-123", "strongpass1", "strongpass1");
    expect(accepted.user.id).toBe(8);
    expect(getAuthToken()).toBe("session-xyz");
  });
});
