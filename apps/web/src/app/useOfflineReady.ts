import { useEffect, useState } from "react";
import { readFlag, writeFlag } from "./deviceFlags";

const SHOWN_KEY = "sapd_offline_ready_shown";
const SHOWN_MS = 6000;

/**
 * True for a few seconds the first time the app is ready to work without a connection, that is when
 * the service worker is active: it precaches the app, the map and the photos while installing, so
 * an active worker has them all. Before that moment, going offline would leave the player without
 * the app, so the beta testers need to know when it is safe.
 */
export function useOfflineReady(): boolean {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || readFlag(SHOWN_KEY) === "true") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    void navigator.serviceWorker.ready.then(() => {
      if (cancelled) return;
      writeFlag(SHOWN_KEY, "true");
      setShow(true);
      timer = setTimeout(() => setShow(false), SHOWN_MS);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return show;
}
