import { parseFactList, type ApiClient, type SyncResponse } from "@sapd/game-core";
import { authedDelete, authedGet, authedPost } from "../auth/authClient";

/**
 * fetch adapter for the ApiClient port (ADR 0002, 0005). The server works on the player of the
 * access token (ADR 0008); a network failure or a non-2xx answer rejects, and the outbox simply
 * tries again later.
 */
export const httpApiClient: ApiClient = {
  sync: (request) => authedPost<SyncResponse>("/sync", request),
  async facts() {
    const facts = parseFactList(await authedGet<unknown>("/sync"));
    if (!facts) throw new Error("Risposta del server non valida");
    return facts;
  },
  clearFacts: () => authedDelete("/sync"),
};
