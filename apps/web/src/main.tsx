import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AuthScreen } from "./ui/auth/AuthScreen";
import { clearTokens, restoreSession, saveCustomProfile, SESSION_EXPIRED_EVENT, type Player } from "./auth/authClient";
import "./styles/index.css";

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

  return <App player={player} onLogout={logout} onUpdatePlayer={handleUpdatePlayer} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
