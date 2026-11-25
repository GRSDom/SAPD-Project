import { lazy, StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AuthScreen } from "./ui/auth/AuthScreen";
import { LoadingScreen } from "./ui/LoadingScreen";
import {
  apiVerifyEmail,
  cachePlayer,
  clearTokens,
  dropLegacyProfileCopies,
  forgetPlayerOnDevice,
  restoreSession,
  SESSION_EXPIRED_EVENT,
  type Player,
} from "./auth/authClient";
// MapLibre's stylesheet comes before ours, so our rules win where both set a property (for example
// `.map`, which must be absolute while `.maplibregl-map` says relative). It stays in the entry chunk:
// loaded with the lazy game screen it would arrive last and override the app's layout.
import "maplibre-gl/dist/maplibre-gl.css";
import "./styles/index.css";

// The game screen (map, MapLibre, game-core content) is its own chunk, so the login page does not
// download and parse it. The service worker precaches every chunk, so this changes nothing offline.
const loadApp = () => import("./App");
const App = lazy(() => loadApp().then((m) => ({ default: m.App })));

/**
 * The reset email links to `/?reset=<token>` (ADR 0012). The token is read once and taken out of the
 * address bar and the history, so it is not left on screen, in a bookmark or in a shared link.
 */
function takeToken(name: "reset" | "verify"): string | undefined {
  const url = new URL(window.location.href);
  const token = url.searchParams.get(name) ?? undefined;
  if (token) {
    url.searchParams.delete(name);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }
  return token;
}

const takeResetToken = () => takeToken("reset");
/** The verification email links to `/?verify=<token>` (ADR 0011): read once, like the reset link. */
const takeVerifyToken = () => takeToken("verify");

function Root() {
  // null = session unknown (checking), undefined = not logged in, Player = logged in
  const [player, setPlayer] = useState<Player | null | undefined>(null);
  // Why the login is shown again, if there is something to say (expired session, deleted account).
  const [notice, setNotice] = useState<string>();
  const [resetToken, setResetToken] = useState(takeResetToken);
  const [verifyToken] = useState(takeVerifyToken);
  // A short message over whatever screen is shown (the email was confirmed, or the link was not valid).
  const [flash, setFlash] = useState<string>();

  // Opened from a verification email: confirm the address, signed in or not.
  useEffect(() => {
    if (!verifyToken) return;
    apiVerifyEmail(verifyToken)
      .then(() => {
        setFlash("Email confermata.");
        setPlayer((current) => {
          if (!current) return current;
          const updated = { ...current, emailVerified: true };
          cachePlayer(updated);
          return updated;
        });
      })
      .catch((error: unknown) => setFlash(error instanceof Error ? error.message : "Conferma non riuscita. Richiedi un nuovo link dal profilo."));
  }, [verifyToken]);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(undefined), 6000);
    return () => clearTimeout(timer);
  }, [flash]);

  // The server refused the session (expired refresh token, deleted account): back to the login, saying why.
  useEffect(() => {
    const onExpired = () => {
      setNotice((current) => current ?? "Sessione scaduta. Accedi di nuovo: i progressi salvati su questo dispositivo non vanno persi.");
      setPlayer(undefined);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // On mount, restore the stored session; offline it keeps the cached profile (ADR 0008).
  useEffect(() => {
    dropLegacyProfileCopies();
    restoreSession()
      .then((p) => setPlayer(p ?? undefined))
      .catch(() => setPlayer(undefined));
  }, []);

  const logout = () => {
    clearTokens();
    setPlayer(undefined);
  };

  const handleUpdatePlayer = (updated: Player) => {
    cachePlayer(updated);
    setPlayer(updated);
  };

  // The account is gone on the server: this device forgets it too (session, flags, progress database).
  const accountDeleted = (id: string) => {
    setNotice("Account eliminato. I tuoi dati sono stati cancellati dal server e da questo dispositivo.");
    setPlayer(undefined);
    forgetPlayerOnDevice(id);
  };

  // While the player reads the login page, fetch the game in the background so it opens at once.
  useEffect(() => {
    if (player === undefined) void loadApp();
  }, [player]);

  const flashMessage = flash && (
    <p className="toast toast--root" role="status">
      {flash}
    </p>
  );

  // Opened from a reset email: the new password first, whatever session this device has.
  if (resetToken) {
    return (
      <AuthScreen
        resetToken={resetToken}
        onResetDone={() => {
          // Back to the login with the new password, also if another session was open on this device.
          clearTokens();
          setPlayer(undefined);
          setNotice("Password modificata. Accedi con la nuova password.");
          setResetToken(undefined);
        }}
        onContinue={(p) => {
          setResetToken(undefined);
          setNotice(undefined);
          setPlayer(p);
        }}
      />
    );
  }

  // Still checking stored tokens – show nothing (avoids flash).
  if (player === null) return flashMessage || null;

  if (!player) {
    return (
      <>
        <AuthScreen
          notice={notice}
          onContinue={(p) => {
            setNotice(undefined);
            setPlayer(p);
          }}
        />
        {flashMessage}
      </>
    );
  }

  return (
    <>
      <Suspense fallback={<LoadingScreen isLoading message="Caricamento della mappa…" />}>
        <App player={player} onLogout={logout} onAccountDeleted={() => accountDeleted(player.id)} onUpdatePlayer={handleUpdatePlayer} />
      </Suspense>
      {flashMessage}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
