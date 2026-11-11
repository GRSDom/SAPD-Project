import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AuthScreen } from "./ui/auth/AuthScreen";
import { clearTokens, restoreSession, saveCustomProfile, type Player } from "./auth/authClient";
import "./styles/index.css";

function Root() {
  // null = session unknown (checking), undefined = not logged in, Player = logged in
  const [player, setPlayer] = useState<Player | null | undefined>(null);

  // On mount, try to restore an existing session from localStorage.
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
    return <AuthScreen onContinue={(p) => setPlayer(p)} />;
  }

  return <App player={player} onLogout={logout} onUpdatePlayer={handleUpdatePlayer} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
