import { useEffect, useId, useState, type FormEvent } from "react";
import "./AuthScreen.css";
import logoSvg from "../assets/logo.svg";
import { apiLogin, apiRegister, type Player } from "../auth/authClient.js";

interface AuthScreenProps {
  /** Called after a successful login or registration. */
  readonly onContinue: (player: Player) => void;
}

type Mode = "login" | "register";
type Status = "idle" | "loading" | "error";

/** Splash that slides up into a login / register sheet. Credentials are validated against the API. */
export function AuthScreen({ onContinue }: AuthScreenProps) {
  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  // Form field state
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const ids = { nickname: useId(), email: useId(), password: useId() };

  // The splash plays for a moment, then the form comes up.
  useEffect(() => {
    const timer = setTimeout(() => setShowForm(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrorMsg("");
    setStatus("idle");
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    if (mode === "register") {
      if (password.length < 8) {
        setStatus("error");
        setErrorMsg("La password deve essere di almeno 8 caratteri");
        return;
      }
      if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
        setStatus("error");
        setErrorMsg("La password deve contenere almeno una lettera e un numero");
        return;
      }
    }

    try {
      let tokens;
      if (mode === "login") {
        tokens = await apiLogin(email, password);
      } else {
        tokens = await apiRegister(nickname, email, password);
      }
      setStatus("idle");
      onContinue(tokens.player);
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
        <h2 className="sheet-title">{mode === "login" ? "Bentornato" : "Crea un profilo"}</h2>

        <form onSubmit={(e) => { void submit(e); }}>
          {mode === "register" && (
            <div className="input-group active">
              <label className="sr-only" htmlFor={ids.nickname}>Nickname</label>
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
          <div className="input-group active">
            <label className="sr-only" htmlFor={ids.email}>Email</label>
            <input
              id={ids.email}
              type="email"
              placeholder="Email"
              autoComplete="email"
              required
              disabled={isLoading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="input-group active">
            <label className="sr-only" htmlFor={ids.password}>Password</label>
            <input
              id={ids.password}
              type="password"
              placeholder={mode === "register" ? "Password (min 8 car., 1 lettera, 1 numero)" : "Password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={mode === "register" ? 8 : 1}
              disabled={isLoading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {status === "error" && (
            <p className="auth-error" role="alert">{errorMsg}</p>
          )}

          <button type="submit" className="btn-submit" disabled={isLoading}>
            {isLoading
              ? (mode === "login" ? "Accedo…" : "Registro…")
              : (mode === "login" ? "Accedi" : "Inizia a giocare")}
          </button>
        </form>

        <div className="toggle-view">
          {mode === "login" ? "Nuovo esploratore? " : "Hai già un account? "}
          <button type="button" onClick={() => switchMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Registrati" : "Accedi"}
          </button>
        </div>
      </div>
    </div>
  );
}
