import type { ApiClient, SyncResponse } from "@sapd/game-core";
import { authedPost } from "../auth/authClient";

/**
 * fetch adapter for the ApiClient port (ADR 0002, 0005). The server stores the facts for the
 * player of the access token (ADR 0008); a network failure or a non-2xx answer rejects, and the
 * outbox simply tries again later.
 */
export const httpApiClient: ApiClient = {
  sync: (request) => authedPost<SyncResponse>("/sync", request),
};
