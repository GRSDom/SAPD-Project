import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, authedGet, isOfflineError, REQUEST_TIMEOUT_MS, restoreSession, SESSION_EXPIRED_EVENT } from "./authClient";

/** A JWT-shaped token: only the payload matters to the client, the server checks the signature. */
const token = (payload: Record<string, unknown>) => `h.${btoa(JSON.stringify(payload)).replace(/=+$/, "")}.s`;
const now = () => Math.floor(Date.now() / 1000);
const player = { id: "p1", nickname: "Esploratrice", email: "e@example.com" };

let store: Map<string, string>;
let events: string[];
const json = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  store = new Map();
  events = [];
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
  const target = new EventTarget();
  target.addEventListener(SESSION_EXPIRED_EVENT, () => events.push(SESSION_EXPIRED_EVENT));
  vi.stubGlobal("window", target);
});
afterEach(() => vi.unstubAllGlobals());

const signedIn = (accessExp: number) => {
  store.set("sapd_access", token({ sub: "p1", nickname: "Esploratrice", email: "e@example.com", exp: accessExp }));
  store.set("sapd_refresh", "refresh");
  store.set("sapd_player_info", JSON.stringify(player));
};

describe("restoreSession (ADR 0008, offline-first)", () => {
  it("keeps the player in the game when the access token expired and the server cannot be reached", async () => {
    signedIn(now() - 60);
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    expect(await restoreSession()).toMatchObject({ id: "p1", nickname: "Esploratrice" });
    expect(store.has("sapd_refresh")).toBe(true);
    expect(events).toEqual([]);
  });

  it("ends the session when the server refuses the refresh token", async () => {
    signedIn(now() - 60);
    vi.stubGlobal("fetch", () => json(401, { message: "Refresh token non valido" }));
    expect(await restoreSession()).toBeNull();
    expect(store.has("sapd_access")).toBe(false);
    expect(events).toEqual([SESSION_EXPIRED_EVENT]);
  });

  it("reads a nickname with accents from the token as the server wrote it (UTF-8)", async () => {
    const utf8 = String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ sub: "p1", nickname: "Niccolò", exp: now() + 600 })));
    store.set("sapd_access", `h.${btoa(utf8).replace(/=+$/, "")}.s`);
    expect(await restoreSession()).toMatchObject({ id: "p1", nickname: "Niccolò" });
  });

  it("refuses a token without a player id instead of inventing one", async () => {
    store.set("sapd_access", token({ exp: now() + 600 }));
    expect(await restoreSession()).toBeNull();
  });
});

describe("authed calls", () => {
  it("turn a missing network into an offline error the interface can explain", async () => {
    signedIn(now() + 600);
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    const error = await authedGet("/leaderboard").catch((e: unknown) => e);
    expect(isOfflineError(error)).toBe(true);
    expect((error as ApiError).message).toMatch(/^Sei offline/);
  });

  it("end the session when the access token is refused and so is the refresh token", async () => {
    signedIn(now() + 600);
    vi.stubGlobal("fetch", () => json(401, { message: "Non autorizzato" }));
    await expect(authedGet("/sync")).rejects.toBeInstanceOf(ApiError);
    expect(events).toEqual([SESSION_EXPIRED_EVENT]);
    expect(store.has("sapd_refresh")).toBe(false);
  });

  it("keep the session when the refresh fails only because the network dropped", async () => {
    signedIn(now() + 600);
    let calls = 0;
    vi.stubGlobal("fetch", () => (++calls === 1 ? json(401, {}) : Promise.reject(new TypeError("Failed to fetch"))));
    await expect(authedGet("/sync")).rejects.toSatisfy(isOfflineError);
    expect(events).toEqual([]);
    expect(store.has("sapd_refresh")).toBe(true);
  });
});

describe("a request with no answer", () => {
  it("gives up after REQUEST_TIMEOUT_MS and counts as offline, instead of hanging the sync loop", async () => {
    vi.useFakeTimers();
    try {
      signedIn(now() + 600);
      // A fetch that never answers on its own, only to the abort signal (weak signal, captive portal).
      vi.stubGlobal(
        "fetch",
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))),
      );
      const pending = authedGet("/leaderboard");
      const outcome = pending.then(
        () => "answered",
        (error: unknown) => (isOfflineError(error) ? "offline" : "other"),
      );
      await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1);
      expect(await outcome).toBe("offline");
    } finally {
      vi.useRealTimers();
    }
  });
});
