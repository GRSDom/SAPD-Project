import { useCallback, useEffect, useState } from "react";
import "./AuthScreen.css";
import logoSvg from "../../assets/logo.svg";
import type { Player } from "../../auth/authClient";
import { ForgotPasswordFlow } from "./ForgotPasswordFlow";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

interface AuthScreenProps {
  readonly onContinue: (player: Player) => void;
  /** Why the player is here again, for example an expired session. */
  readonly notice?: string | undefined;
}

type Mode = "login" | "register" | "forgot";

const TITLES: Record<Mode, string> = { login: "Bentornato", register: "Crea un profilo", forgot: "Recupero Password" };

/** How long the logo stays alone before the sheet with the form slides up. */
const SPLASH_MS = 1200;

/**
 * The first screen: the logo, then a sheet with the login, registration or password reset form.
 * Each form keeps its own fields; only the email is shared, so switching form does not lose it.
 */
export function AuthScreen({ onContinue, notice }: AuthScreenProps) {
  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setShowForm(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  const backToLogin = useCallback(() => setMode("login"), []);

  return (
    <div className={`auth-body-container ${showForm ? "show-login" : ""}`}>
      <div className="bg-color" />

      <div className="splash-area">
        <div className="logo-container">
          <img src={logoSvg} alt="ArtDex" className="logo-svg" />
        </div>
      </div>

      <div className="bottom-sheet" aria-hidden={!showForm}>
        <h2 className="sheet-title">{TITLES[mode]}</h2>
        {notice && mode === "login" && (
          <p className="auth-notice" role="status">
            {notice}
          </p>
        )}

        {mode === "login" && <LoginForm email={email} onEmail={setEmail} onLoggedIn={onContinue} />}
        {mode === "register" && <RegisterForm email={email} onEmail={setEmail} onRegistered={onContinue} />}
        {mode === "forgot" && <ForgotPasswordFlow email={email} onEmail={setEmail} onDone={backToLogin} />}

        {mode === "login" && (
          <div className="forgot-password-container">
            <button type="button" className="forgot-link" onClick={() => setMode("forgot")}>
              Hai dimenticato la password?
            </button>
          </div>
        )}

        <div className="toggle-view">
          {mode === "login" && (
            <>
              Nuovo esploratore?{" "}
              <button type="button" onClick={() => setMode("register")}>
                Registrati
              </button>
            </>
          )}

          {mode === "register" && (
            <>
              Hai già un account?{" "}
              <button type="button" onClick={backToLogin}>
                Accedi
              </button>
            </>
          )}

          {mode === "forgot" && (
            <button type="button" className="toggle-view__back" onClick={backToLogin}>
              Torna al Login
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
