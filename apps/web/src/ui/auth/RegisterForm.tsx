import { useState } from "react";
import { apiRegister, type Player } from "../../auth/authClient";
import { Feedback, Field, SubmitButton, useSubmission } from "./formParts";
import { passwordProblem } from "./passwordRules";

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
  const { state, loading, handle } = useSubmission();

  const submit = handle(async () => {
    const problem = passwordProblem(password);
    if (problem) throw new Error(problem);
    if (!question.trim() || !answer.trim()) throw new Error("Inserisci una domanda e una risposta segreta valide");
    const tokens = await apiRegister(nickname, email, password, question, answer);
    onRegistered(tokens.player);
  });

  return (
    <form onSubmit={submit}>
      <Field
        label="Nickname"
        type="text"
        placeholder="Scegli un nickname"
        autoComplete="nickname"
        required
        minLength={2}
        disabled={loading}
        value={nickname}
        onValue={setNickname}
      />
      <Field label="Email" type="email" placeholder="Email" autoComplete="email" required disabled={loading} value={email} onValue={onEmail} />
      <Field
        label="Domanda segreta"
        type="text"
        placeholder="La tua domanda segreta (es. Città natale?)"
        required
        disabled={loading}
        value={question}
        onValue={setQuestion}
      />
      <Field label="Risposta segreta" type="text" placeholder="La risposta segreta" required disabled={loading} value={answer} onValue={setAnswer} />
      <Field
        label="Password"
        type="password"
        placeholder="Password (min 8 car., 1 lett., 1 num.)"
        autoComplete="new-password"
        required
        minLength={8}
        disabled={loading}
        value={password}
        onValue={setPassword}
      />
      <Feedback state={state} />
      <SubmitButton loading={loading}>Inizia a giocare</SubmitButton>
    </form>
  );
}
