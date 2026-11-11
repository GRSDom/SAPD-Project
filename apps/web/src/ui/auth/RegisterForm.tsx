import { useState } from "react";
import { PRIVACY_VERSION, PrivacyNotice } from "../PrivacyNotice";
import { apiRegister, type Player } from "../../auth/authClient";
import { Feedback, Field, FieldError, SubmitButton, useSubmission } from "./formParts";
import { PASSWORD_HELP, passwordProblem } from "./passwordRules";

interface Props {
  readonly email: string;
  readonly onEmail: (email: string) => void;
  readonly onRegistered: (player: Player) => void;
}

/** A new account: nickname, email, the security question used to reset the password, and the password. */
export function RegisterForm({ email, onEmail, onRegistered }: Props) {
  const [nickname, setNickname] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [showNotice, setShowNotice] = useState(false);
  const { state, loading, handle, errorFor } = useSubmission();

  const submit = handle(async () => {
    const problem = passwordProblem(password);
    if (problem) throw new FieldError("password", problem);
    if (!question.trim() || !answer.trim()) throw new Error("Inserisci una domanda e una risposta segreta valide");
    if (!consent) throw new FieldError("consent", "Per giocare devi accettare l'informativa sulla privacy");
    const tokens = await apiRegister(nickname, email, password, question, answer, PRIVACY_VERSION);
    onRegistered(tokens.player);
  });

  return (
    <form onSubmit={submit}>
      <Field
        label="Nickname"
        type="text"
        placeholder="Il nome che vedranno in classifica"
        autoComplete="nickname"
        required
        minLength={2}
        disabled={loading}
        value={nickname}
        onValue={setNickname}
      />
      <Field label="Email" type="email" placeholder="nome@esempio.it" autoComplete="email" required disabled={loading} value={email} onValue={onEmail} />
      <Field label="Domanda segreta" type="text" placeholder="es. In che città sei nato?" required disabled={loading} value={question} onValue={setQuestion} />
      <Field
        label="Risposta segreta"
        help="Serve per recuperare la password. Maiuscole e spazi all'inizio o alla fine non contano."
        type="text"
        required
        disabled={loading}
        value={answer}
        onValue={setAnswer}
      />
      <Field
        label="Password"
        type="password"
        help={PASSWORD_HELP}
        error={errorFor("password")}
        autoComplete="new-password"
        required
        minLength={8}
        disabled={loading}
        value={password}
        onValue={setPassword}
      />
      <div className="consent">
        <input
          id="register-consent"
          type="checkbox"
          checked={consent}
          disabled={loading}
          aria-invalid={errorFor("consent") ? true : undefined}
          aria-describedby={errorFor("consent") ? "register-consent-error" : undefined}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <label htmlFor="register-consent">
          Ho letto l'
          <button type="button" className="consent__link" onClick={() => setShowNotice(true)}>
            informativa sulla privacy
          </button>{" "}
          e accetto il trattamento dei miei dati per partecipare alla beta.
        </label>
      </div>
      {errorFor("consent") && (
        <p className="field-error" id="register-consent-error" role="alert">
          {errorFor("consent")}
        </p>
      )}
      <Feedback state={state} />
      <SubmitButton loading={loading}>Inizia a giocare</SubmitButton>
      {showNotice && <PrivacyNotice onClose={() => setShowNotice(false)} />}
    </form>
  );
}
