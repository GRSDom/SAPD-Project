import { apiForgotPassword } from "../../auth/authClient";
import { Feedback, Field, SubmitButton, useSubmission } from "./formParts";

interface Props {
  readonly email: string;
  readonly onEmail: (email: string) => void;
  /** An account created before the email reset, recovered with its security question. */
  readonly onSecurityQuestion: () => void;
}

/**
 * Password reset by email (ADR 0012): the player types the address and gets a link that works for 30
 * minutes. The answer is the same whether the address has an account or not, so the form cannot be
 * used to find out who plays.
 */
export function ForgotPasswordFlow({ email, onEmail, onSecurityQuestion }: Props) {
  const { state, loading, handle } = useSubmission();

  const submit = handle(async () => {
    await apiForgotPassword(email);
    return "Se esiste un account con questa email, ti abbiamo mandato un link per scegliere la nuova password. Vale 30 minuti: controlla anche lo spam.";
  });

  return (
    <form onSubmit={submit}>
      <p className="auth-notice">Scrivi l'email del tuo account: ti mandiamo un link per scegliere una nuova password.</p>
      <Field label="Email" type="email" placeholder="nome@esempio.it" autoComplete="email" required disabled={loading} value={email} onValue={onEmail} />
      <Feedback state={state} />
      <SubmitButton loading={loading}>{state.status === "success" ? "Invia di nuovo" : "Mandami il link"}</SubmitButton>
      <div className="forgot-password-container">
        <button type="button" className="forgot-link" onClick={onSecurityQuestion}>
          Hai un account con la domanda segreta? Rispondi a quella
        </button>
      </div>
    </form>
  );
}
