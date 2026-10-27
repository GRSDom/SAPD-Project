import type { ApiClient, SyncResponse } from "@sapd/game-core";

/** fetch adapter for the ApiClient port (ADR 0002, 0005). Rejects on a network failure or a non-2xx answer. */
export const httpApiClient: ApiClient = {
  async sync(request) {
    const response = await fetch("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error(`sync failed: ${response.status}`);
    return (await response.json()) as SyncResponse;
  },
};
