import { useState } from "react";
import { apiLogin, type Player } from "../../auth/authClient";
import { Feedback, Field, SubmitButton, useSubmission } from "./formParts";

interface Props {
  /** Shared with the other forms, so it is not typed twice when switching. */
  readonly email: string;
  readonly onEmail: (email: string) => void;
  readonly onLoggedIn: (player: Player) => void;
}

export function LoginForm({ email, onEmail, onLoggedIn }: Props) {
  const [password, setPassword] = useState("");
  const { state, loading, handle } = useSubmission();

  const submit = handle(async () => {
    const tokens = await apiLogin(email, password);
    onLoggedIn(tokens.player);
  });

  return (
    <form onSubmit={submit}>
      <Field label="Email" type="email" placeholder="Email" autoComplete="email" required disabled={loading} value={email} onValue={onEmail} />
      <Field
        label="Password"
        type="password"
        placeholder="Password"
        autoComplete="current-password"
        required
        minLength={1}
        disabled={loading}
        value={password}
        onValue={setPassword}
      />
      <Feedback state={state} />
      <SubmitButton loading={loading}>Accedi</SubmitButton>
    </form>
  );
}
