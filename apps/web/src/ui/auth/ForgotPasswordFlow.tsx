import { useEffect, useState } from "react";
import { apiGetSecurityQuestion, apiResetPasswordWithQuestion, apiVerifySecurityAnswer } from "../../auth/authClient";
import { Feedback, Field, SubmitButton, useSubmission } from "./formParts";
import { passwordProblem } from "./passwordRules";

interface Props {
  readonly email: string;
  readonly onEmail: (email: string) => void;
  /** The password was changed: back to the login form. */
  readonly onDone: () => void;
}

/** Back to the login after the success message has been read. */
const DONE_DELAY_MS = 2500;

/** Password reset in three steps: the email, the answer to the security question, the new password. */
export function ForgotPasswordFlow({ email, onEmail, onDone }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { state, loading, handle } = useSubmission();

  useEffect(() => {
    if (state.status !== "success") return;
    const t = setTimeout(onDone, DONE_DELAY_MS);
    return () => clearTimeout(t);
  }, [state.status, onDone]);

  const submit = handle(async () => {
    if (step === 1) {
      setQuestion((await apiGetSecurityQuestion(email)).securityQuestion);
      setStep(2);
    } else if (step === 2) {
      await apiVerifySecurityAnswer(email, answer);
      setStep(3);
    } else {
      if (password !== confirm) throw new Error("Le password non coincidono");
      const problem = passwordProblem(password, "La nuova password");
      if (problem) throw new Error(problem);
      await apiResetPasswordWithQuestion(email, answer, password);
      return "Password modificata con successo! Accedi ora.";
    }
  });

  return (
    <form onSubmit={submit}>
      {step === 1 && <Field label="Email" type="email" placeholder="Email" autoComplete="email" required disabled={loading} value={email} onValue={onEmail} />}

      {step === 2 && (
        <Field
          label="Risposta"
          hint={
            <p className="auth-question">
              Domanda: <em>{question}</em>
            </p>
          }
          type="text"
          placeholder="Scrivi la tua risposta"
          required
          disabled={loading}
          value={answer}
          onValue={setAnswer}
        />
      )}

      {step === 3 && (
        <>
          <Field
            label="Nuova Password"
            type="password"
            placeholder="Nuova password (min 8 caratteri)"
            required
            minLength={8}
            disabled={loading}
            value={password}
            onValue={setPassword}
          />
          <Field
            label="Ripeti Password"
            type="password"
            placeholder="Ripeti nuova password"
            required
            minLength={8}
            disabled={loading}
            value={confirm}
            onValue={setConfirm}
          />
        </>
      )}

      <Feedback state={state} />
      <SubmitButton loading={loading}>{step === 1 ? "Avanti" : step === 2 ? "Verifica Risposta" : "Salva Nuova Password"}</SubmitButton>
    </form>
  );
}
