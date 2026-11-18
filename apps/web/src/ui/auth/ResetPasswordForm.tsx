import { useState } from "react";
import { apiResetPassword } from "../../auth/authClient";
import { Feedback, Field, FieldError, SubmitButton, useSubmission } from "./formParts";
import { PASSWORD_HELP, passwordProblem } from "./passwordRules";

interface Props {
  /** The token of the link in the reset email. */
  readonly token: string;
  /** The password was changed: on to the login. */
  readonly onDone: () => void;
  /** The link does not work any more: ask for a new one. */
  readonly onNewLink: () => void;
}

/** The page the reset email links to (ADR 0012): the new password, twice. */
export function ResetPasswordForm({ token, onDone, onNewLink }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { state, loading, handle, errorFor } = useSubmission();

  const submit = handle(async () => {
    if (password !== confirm) throw new FieldError("confirm", "Le password non coincidono");
    const problem = passwordProblem(password, "La nuova password");
    if (problem) throw new FieldError("password", problem);
    await apiResetPassword(token, password);
    onDone();
  });

  return (
    <form onSubmit={submit}>
      <p className="auth-notice">Scegli la nuova password del tuo account ArtDex.</p>
      <Field
        label="Nuova password"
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
      <Field
        label="Ripeti la nuova password"
        type="password"
        error={errorFor("confirm")}
        autoComplete="new-password"
        required
        minLength={8}
        disabled={loading}
        value={confirm}
        onValue={setConfirm}
      />
      <Feedback state={state} />
      <SubmitButton loading={loading}>Salva la nuova password</SubmitButton>
      <div className="forgot-password-container">
        <button type="button" className="forgot-link" onClick={onNewLink}>
          Link scaduto? Chiedine uno nuovo
        </button>
      </div>
    </form>
  );
}
