import { useEffect, useState } from "react";
import { apiGetSecurityQuestion, apiResetPasswordWithQuestion, apiVerifySecurityAnswer } from "../../auth/authClient";
import { Feedback, Field, FieldError, SubmitButton, useSubmission } from "./formParts";
import { PASSWORD_HELP, passwordProblem } from "./passwordRules";

interface Props {
  readonly email: string;
  readonly onEmail: (email: string) => void;
  /** The password was changed: back to the login form. */
  readonly onDone: () => void;
}

/** Back to the login after the success message has been read. */
const DONE_DELAY_MS = 2500;

/**
 * The old password reset, for accounts created before the email reset (ADR 0012) that remember their
 * security question: the email, the answer, the new password. New accounts have no question.
 */
export function SecurityQuestionFlow({ email, onEmail, onDone }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { state, loading, handle, errorFor } = useSubmission();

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
      if (password !== confirm) throw new FieldError("confirm", "Le password non coincidono");
      const problem = passwordProblem(password, "La nuova password");
      if (problem) throw new FieldError("password", problem);
      await apiResetPasswordWithQuestion(email, answer, password);
      return "Password modificata con successo! Accedi ora.";
    }
  });

  return (
    <form onSubmit={submit}>
      {step === 1 && (
        <Field label="Email" type="email" placeholder="nome@esempio.it" autoComplete="email" required disabled={loading} value={email} onValue={onEmail} />
      )}

      {step === 2 && (
        <Field
          label="La tua risposta"
          hint={
            <p className="auth-question">
              Domanda: <em>{question}</em>
            </p>
          }
          type="text"
          required
          disabled={loading}
          value={answer}
          onValue={setAnswer}
        />
      )}

      {step === 3 && (
        <>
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
        </>
      )}

      <Feedback state={state} />
      <SubmitButton loading={loading}>{step === 1 ? "Avanti" : step === 2 ? "Verifica la risposta" : "Salva la nuova password"}</SubmitButton>
    </form>
  );
}
