import { useEffect, useId, useState, type FormEvent } from "react";
import "./AuthScreen.css";
import logoSvg from "../assets/logo.svg";

interface AuthScreenProps {
  /**
   * Called when the form is submitted. This screen is a prototype of the interface: there is no
   * account service yet, so nothing typed here is stored or sent anywhere.
   */
  readonly onContinue: () => void;
}

/** Splash that slides up into a login / register sheet (design by the team, see `login/`). */
export function AuthScreen({ onContinue }: AuthScreenProps) {
  const [showForm, setShowForm] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const ids = { nickname: useId(), email: useId(), password: useId() };

  // The splash plays for a moment, then the form comes up.
  useEffect(() => {
    const timer = setTimeout(() => setShowForm(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onContinue();
  };

  return (
    <div className={`auth-body-container ${showForm ? "show-login" : ""}`}>
      <div className="bg-color" />

      <div className="splash-area">
        <div className="logo-container">
          <img src={logoSvg} alt="ArtDex" className="logo-svg" />
        </div>
      </div>

      <div className="bottom-sheet" aria-hidden={!showForm}>
        <h2 className="sheet-title">{isLogin ? "Bentornato" : "Crea un profilo"}</h2>

        <form onSubmit={submit}>
          {!isLogin && (
            <div className="input-group active">
              <label className="sr-only" htmlFor={ids.nickname}>Nickname</label>
              <input id={ids.nickname} type="text" placeholder="Scegli un nickname" autoComplete="nickname" required />
            </div>
          )}
          <div className="input-group active">
            <label className="sr-only" htmlFor={ids.email}>Email</label>
            <input id={ids.email} type="email" placeholder="Email" autoComplete="email" required />
          </div>
          <div className="input-group active">
            <label className="sr-only" htmlFor={ids.password}>Password</label>
            <input id={ids.password} type="password" placeholder="Password" autoComplete={isLogin ? "current-password" : "new-password"} required />
          </div>

          <button type="submit" className="btn-submit">
            {isLogin ? "Accedi" : "Inizia a giocare"}
          </button>
        </form>

        <div className="toggle-view">
          {isLogin ? "Nuovo esploratore? " : "Hai già un account? "}
          <button type="button" onClick={() => setIsLogin((v) => !v)}>
            {isLogin ? "Registrati" : "Accedi"}
          </button>
        </div>
      </div>
    </div>
  );
}
