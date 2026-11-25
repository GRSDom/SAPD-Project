import { useCallback, useEffect, useState } from "react";
import "./AuthScreen.css";
import logoSvg from "../../assets/logo.svg";
import { apiGoogleSignIn, type Player } from "../../auth/authClient";
import { ForgotPasswordFlow } from "./ForgotPasswordFlow";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { GoogleLinkForm } from "./GoogleLinkForm";
import { GoogleProfileForm } from "./GoogleProfileForm";
import { GoogleSignIn } from "./GoogleSignIn";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

interface AuthScreenProps {
  readonly onContinue: (player: Player) => void;
  /** Why the player is here again, for example an expired session. */
  readonly notice?: string | undefined;
  /** The token of a reset link the page was opened with (ADR 0012): the screen starts on the new password. */
  readonly resetToken?: string | undefined;
  /** The password was changed with the reset link. */
  readonly onResetDone?: () => void;
}

type Mode = "login" | "register" | "forgot" | "reset" | "google" | "google-link";

const TITLES: Record<Mode, string> = {
  login: "Accedi",
  register: "Crea un account",
  forgot: "Reimposta la password",
  reset: "Nuova password",
  google: "Completa il profilo",
  "google-link": "Collega l'account Google",
};

/** How long the logo stays alone before the sheet with the form slides up. */
const SPLASH_MS = 1200;

/**
 * The first screen: the logo, then a sheet with the login, registration or password reset form.
 * Each form keeps its own fields; only the email is shared, so switching form does not lose it.
 */
export function AuthScreen({ onContinue, notice, resetToken, onResetDone }: AuthScreenProps) {
  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState<Mode>(resetToken ? "reset" : "login");
  const [email, setEmail] = useState("");
  // A first Google sign-in waiting for the nickname and the consent (ADR 0011).
  const [googleProfile, setGoogleProfile] = useState<{ credential: string; suggestedNickname: string }>();
  // A Google email that belongs to an existing account: linking needs the notice accepted (ADR 0011).
  const [googleLink, setGoogleLink] = useState<{ credential: string; email: string; unverified: boolean }>();
  const [googleError, setGoogleError] = useState<string>();

  const onGoogleCredential = (credential: string) => {
    setGoogleError(undefined);
    apiGoogleSignIn(credential)
      .then((answer) => {
        if ("needsProfile" in answer) {
          setGoogleProfile({ credential, suggestedNickname: answer.suggestedNickname });
          setMode("google");
        } else if ("needsConsent" in answer) {
          setGoogleLink({ credential, email: answer.email, unverified: answer.unverified });
          setEmail(answer.email);
          setMode("google-link");
        } else onContinue(answer.player);
      })
      .catch((err: unknown) => setGoogleError(err instanceof Error ? err.message : "Accesso con Google non riuscito"));
  };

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

        {(mode === "login" || mode === "register") && <GoogleSignIn onCredential={onGoogleCredential} />}
        {googleError && (mode === "login" || mode === "register") && (
          <p className="auth-error" role="alert">
            {googleError}
          </p>
        )}
        {mode === "google" && googleProfile && (
          <GoogleProfileForm credential={googleProfile.credential} suggestedNickname={googleProfile.suggestedNickname} onSignedIn={onContinue} />
        )}
        {mode === "google-link" && googleLink && (
          <GoogleLinkForm credential={googleLink.credential} email={googleLink.email} unverified={googleLink.unverified} onSignedIn={onContinue} />
        )}
        {mode === "login" && <LoginForm email={email} onEmail={setEmail} onLoggedIn={onContinue} />}
        {mode === "register" && <RegisterForm email={email} onEmail={setEmail} onRegistered={onContinue} />}
        {mode === "forgot" && <ForgotPasswordFlow email={email} onEmail={setEmail} />}
        {mode === "reset" && resetToken && (
          <ResetPasswordForm
            token={resetToken}
            onDone={() => {
              setMode("login");
              onResetDone?.();
            }}
            onNewLink={() => setMode("forgot")}
          />
        )}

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
              Non hai un account?{" "}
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

          {(mode === "forgot" || mode === "reset" || mode === "google" || mode === "google-link") && (
            <button type="button" className="toggle-view__back" onClick={backToLogin}>
              Torna all'accesso
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
