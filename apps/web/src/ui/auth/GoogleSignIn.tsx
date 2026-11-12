import { useEffect, useRef, useState } from "react";
import { apiAuthConfig } from "../../auth/authClient";

/** The part of Google Identity Services this app uses. */
interface GoogleIdentityServices {
  accounts: {
    id: {
      initialize(options: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: "popup"; context?: "signin" }): void;
      renderButton(element: HTMLElement, options: Record<string, string | number>): void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

const SCRIPT_URL = "https://accounts.google.com/gsi/client";
let scriptLoad: Promise<void> | undefined;

/** Loads Google's script once, and only on the login page (the privacy notice says so). */
function loadScript(): Promise<void> {
  scriptLoad ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoad = undefined;
      reject(new Error("Google script not loaded"));
    };
    document.head.appendChild(script);
  });
  return scriptLoad;
}

/**
 * Google's own "Continua con Google" button (ADR 0011). Shown only when the server has a Google
 * client id and the device is online; otherwise nothing is drawn and the email login stays.
 * `onCredential` receives the ID token, which the server verifies.
 */
export function GoogleSignIn({ onCredential }: { readonly onCredential: (credential: string) => void }) {
  const slot = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!navigator.onLine) return;
    let cancelled = false;
    void (async () => {
      try {
        const { googleClientId } = await apiAuthConfig();
        if (!googleClientId || cancelled) return;
        await loadScript();
        if (cancelled || !window.google || !slot.current) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response) => callback.current(response.credential),
          ux_mode: "popup",
          context: "signin",
        });
        window.google.accounts.id.renderButton(slot.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          locale: "it",
          width: Math.min(slot.current.clientWidth || 320, 400),
        });
        setReady(true);
      } catch {
        // No Google today (offline, blocked script): the email login is still there.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="google-signin" hidden={!ready}>
      <div ref={slot} className="google-signin__button" />
      <p className="google-signin__or" aria-hidden="true">
        oppure
      </p>
    </div>
  );
}
