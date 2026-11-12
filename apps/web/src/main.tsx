import { lazy, StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AuthScreen } from "./ui/auth/AuthScreen";
import { LoadingScreen } from "./ui/LoadingScreen";
import { clearTokens, restoreSession, saveCustomProfile, SESSION_EXPIRED_EVENT, type Player } from "./auth/authClient";
// MapLibre's stylesheet comes before ours, so our rules win where both set a property (for example
// `.map`, which must be absolute while `.maplibregl-map` says relative). It stays in the entry chunk:
// loaded with the lazy game screen it would arrive last and override the app's layout.
import "maplibre-gl/dist/maplibre-gl.css";
import "./styles/index.css";

// The game screen (map, MapLibre, game-core content) is its own chunk, so the login page does not
// download and parse it. The service worker precaches every chunk, so this changes nothing offline.
const loadApp = () => import("./App");
const App = lazy(() => loadApp().then((m) => ({ default: m.App })));

function Root() {
  // null = session unknown (checking), undefined = not logged in, Player = logged in
  const [player, setPlayer] = useState<Player | null | undefined>(null);
  const [expired, setExpired] = useState(false);

  // The server refused the session (expired refresh token, deleted account): back to the login, saying why.
  useEffect(() => {
    const onExpired = () => {
      setExpired(true);
      setPlayer(undefined);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // On mount, restore the stored session; offline it keeps the cached profile (ADR 0008).
  useEffect(() => {
    restoreSession()
      .then((p) => setPlayer(p ?? undefined))
      .catch(() => setPlayer(undefined));
  }, []);

  const logout = () => {
    clearTokens();
    setPlayer(undefined);
  };

  const handleUpdatePlayer = (updated: Player) => {
    saveCustomProfile(updated);
    setPlayer(updated);
  };

  // While the player reads the login page, fetch the game in the background so it opens at once.
  useEffect(() => {
    if (player === undefined) void loadApp();
  }, [player]);

  // Still checking stored tokens – show nothing (avoids flash).
  if (player === null) return null;

  if (!player) {
    return (
      <AuthScreen
        notice={expired ? "La sessione è scaduta: accedi di nuovo. I progressi salvati su questo telefono non si perdono." : undefined}
        onContinue={(p) => {
          setExpired(false);
          setPlayer(p);
        }}
      />
    );
  }

  return (
    <Suspense fallback={<LoadingScreen isLoading message="Caricamento della mappa..." />}>
      <App player={player} onLogout={logout} onUpdatePlayer={handleUpdatePlayer} />
    </Suspense>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
