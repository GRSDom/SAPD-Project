import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AuthScreen } from "./components/AuthScreen";
import "./styles.css";

/**
 * `?login` shows the login screen prototype before the game. It is off by default: there is
 * no account service yet (the player is an anonymous id, ADR 0007), so the form only moves on.
 */
const showLoginFirst = new URLSearchParams(window.location.search).has("login");

function Root() {
  const [signedIn, setSignedIn] = useState(!showLoginFirst);
  return signedIn ? <App /> : <AuthScreen onContinue={() => setSignedIn(true)} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
