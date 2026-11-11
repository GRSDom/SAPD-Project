import { useEffect, useId, useState, type FormEvent } from "react";
import "./AuthScreen.css";
import logoSvg from "../assets/logo.svg";
import { apiLogin, apiRegister, apiGetSecurityQuestion, apiVerifySecurityAnswer, apiResetPasswordWithQuestion, type Player } from "../auth/authClient.js";

interface AuthScreenProps {
  readonly onContinue: (player: Player) => void;
}

type Mode = "login" | "register" | "forgot";
type ForgotStep = 1 | 2 | 3;
type Status = "idle" | "loading" | "error" | "success";

export function AuthScreen({ onContinue }: AuthScreenProps) {
  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [forgotStep, setForgotStep] = useState<ForgotStep>(1);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [retrievedQuestion, setRetrievedQuestion] = useState("");

  const ids = {
    nickname: useId(),
    email: useId(),
    password: useId(),
    confirmPassword: useId(),
    securityQuestion: useId(),
    securityAnswer: useId(),
  };

  useEffect(() => {
    const timer = setTimeout(() => setShowForm(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setForgotStep(1);
    setErrorMsg("");
    setSuccessMsg("");
    setStatus("idle");
    setRetrievedQuestion("");
    setSecurityAnswer("");
    setPassword("");
    setConfirmPassword("");
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");
    setSuccessMsg("");

    try {
      if (mode === "login") {
        const tokens = await apiLogin(email, password);
        setStatus("idle");
        onContinue(tokens.player);
      } else if (mode === "register") {
        if (password.length < 8) {
          throw new Error("La password deve essere di almeno 8 caratteri");
        }

        if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
          throw new Error("La password deve contenere almeno una lettera e un numero");
        }

        if (!securityQuestion.trim() || !securityAnswer.trim()) {
          throw new Error("Inserisci una domanda e una risposta segreta valide");
        }

        const tokens = await apiRegister(nickname, email, password, securityQuestion, securityAnswer);

        setStatus("idle");
        onContinue(tokens.player);
      } else if (mode === "forgot") {
        if (forgotStep === 1) {
          const result = await apiGetSecurityQuestion(email);

          setRetrievedQuestion(result.securityQuestion);
          setForgotStep(2);
          setStatus("idle");
        } else if (forgotStep === 2) {
          await apiVerifySecurityAnswer(email, securityAnswer);

          setForgotStep(3);
          setStatus("idle");
        } else if (forgotStep === 3) {
          if (password !== confirmPassword) {
            throw new Error("Le password non coincidono");
          }

          if (password.length < 8) {
            throw new Error("La nuova password deve essere di almeno 8 caratteri");
          }

          if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
            throw new Error("La password deve contenere almeno una lettera e un numero");
          }

          await apiResetPasswordWithQuestion(email, securityAnswer, password);

          setStatus("success");
          setSuccessMsg("Password modificata con successo! Accedi ora.");
          setTimeout(() => switchMode("login"), 2500);
        }
      }
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Errore sconosciuto");
    }
  };

  const isLoading = status === "loading";

  return (
    <div className={`auth-body-container ${showForm ? "show-login" : ""}`}>
      <div className="bg-color" />

      <div className="splash-area">
        <div className="logo-container">
          <img src={logoSvg} alt="ArtDex" className="logo-svg" />
        </div>
      </div>

      <div className="bottom-sheet" aria-hidden={!showForm}>
        <h2 className="sheet-title">
          {mode === "login" && "Bentornato"}
          {mode === "register" && "Crea un profilo"}
          {mode === "forgot" && "Recupero Password"}
        </h2>

        <form
          onSubmit={(e) => {
            void submit(e);
          }}
        >
          {mode === "register" && (
            <div className="input-group active">
              <label className="sr-only" htmlFor={ids.nickname}>
                Nickname
              </label>
              <input
                id={ids.nickname}
                type="text"
                placeholder="Scegli un nickname"
                autoComplete="nickname"
                required
                minLength={2}
                disabled={isLoading}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </div>
          )}

          {(mode !== "forgot" || forgotStep === 1) && (
            <div className="input-group active">
              <label className="sr-only" htmlFor={ids.email}>
                Email
              </label>
              <input
                id={ids.email}
                type="email"
                placeholder="Email"
                autoComplete="email"
                required
                disabled={isLoading || (mode === "forgot" && forgotStep > 1)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          {mode === "register" && (
            <>
              <div className="input-group active">
                <label className="sr-only" htmlFor={ids.securityQuestion}>
                  Domanda segreta
                </label>
                <input
                  id={ids.securityQuestion}
                  type="text"
                  placeholder="La tua domanda segreta (es. Città natale?)"
                  required
                  disabled={isLoading}
                  value={securityQuestion}
                  onChange={(e) => setSecurityQuestion(e.target.value)}
                />
              </div>

              <div className="input-group active">
                <label className="sr-only" htmlFor={ids.securityAnswer}>
                  Risposta segreta
                </label>
                <input
                  id={ids.securityAnswer}
                  type="text"
                  placeholder="La risposta segreta"
                  required
                  disabled={isLoading}
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                />
              </div>
            </>
          )}

          {mode === "forgot" && forgotStep === 2 && (
            <div className="input-group active">
              <p style={{ fontSize: "14px", fontWeight: "600", color: "var(--ink)", marginBottom: "6px" }}>
                Domanda: <em>{retrievedQuestion}</em>
              </p>

              <label className="sr-only" htmlFor={ids.securityAnswer}>
                Risposta
              </label>
              <input
                id={ids.securityAnswer}
                type="text"
                placeholder="Scrivi la tua risposta"
                required
                disabled={isLoading}
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
              />
            </div>
          )}

          {mode !== "forgot" && (
            <div className="input-group active">
              <label className="sr-only" htmlFor={ids.password}>
                Password
              </label>
              <input
                id={ids.password}
                type="password"
                placeholder={mode === "register" ? "Password (min 8 car., 1 lett., 1 num.)" : "Password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={mode === "register" ? 8 : 1}
                disabled={isLoading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          {mode === "forgot" && forgotStep === 3 && (
            <>
              <div className="input-group active">
                <label className="sr-only" htmlFor={ids.password}>
                  Nuova Password
                </label>
                <input
                  id={ids.password}
                  type="password"
                  placeholder="Nuova password (min 8 caratteri)"
                  required
                  minLength={8}
                  disabled={isLoading}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="input-group active">
                <label className="sr-only" htmlFor={ids.confirmPassword}>
                  Ripeti Password
                </label>
                <input
                  id={ids.confirmPassword}
                  type="password"
                  placeholder="Ripeti nuova password"
                  required
                  minLength={8}
                  disabled={isLoading}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </>
          )}

          {status === "error" && (
            <p className="auth-error" role="alert">
              {errorMsg}
            </p>
          )}

          {status === "success" && (
            <p
              className="auth-success"
              role="status"
              style={{
                color: "var(--alert)",
                fontSize: "14px",
                margin: "8px 0",
                fontWeight: "600",
              }}
            >
              {successMsg}
            </p>
          )}

          <button type="submit" className="btn-submit" disabled={isLoading}>
            {isLoading
              ? "Attendere…"
              : mode === "login"
                ? "Accedi"
                : mode === "register"
                  ? "Inizia a giocare"
                  : forgotStep === 1
                    ? "Avanti"
                    : forgotStep === 2
                      ? "Verifica Risposta"
                      : "Salva Nuova Password"}
          </button>
        </form>

        {mode === "login" && (
          <div className="forgot-password-container" style={{ textAlign: "center", margin: "12px 0 6px" }}>
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              style={{
                background: "none",
                border: "none",
                color: "var(--alert)",
                fontWeight: "700",
                cursor: "pointer",
                fontSize: "13px",
                minHeight: "44px",
                padding: "0 12px",
              }}
            >
              Hai dimenticato la password?
            </button>
          </div>
        )}

        <div className="toggle-view">
          {mode === "login" && (
            <>
              Nuovo esploratore?{" "}
              <button type="button" onClick={() => switchMode("register")}>
                Registrati
              </button>
            </>
          )}

          {mode === "register" && (
            <>
              Hai già un account?{" "}
              <button type="button" onClick={() => switchMode("login")}>
                Accedi
              </button>
            </>
          )}

          {mode === "forgot" && (
            <button type="button" onClick={() => switchMode("login")} style={{ width: "100%", textAlign: "center" }}>
              Torna al Login
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
