import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  deleteWorry,
  fetchWorries,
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
});
