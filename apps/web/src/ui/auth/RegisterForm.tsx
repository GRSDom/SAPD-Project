import { useState } from "react";
import { PRIVACY_VERSION } from "../PrivacyNotice";
import { ConsentField } from "./ConsentField";
import { apiRegister, type Player } from "../../auth/authClient";
import { Feedback, Field, FieldError, SubmitButton, useSubmission } from "./formParts";
import { PASSWORD_HELP, passwordProblem } from "./passwordRules";

interface Props {
  readonly email: string;
  readonly onEmail: (email: string) => void;
  readonly onRegistered: (player: Player) => void;
}

/** A new account: nickname, email (also how the password is recovered, ADR 0012), password and consent. */
export function RegisterForm({ email, onEmail, onRegistered }: Props) {
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const { state, loading, handle, errorFor } = useSubmission();

  const submit = handle(async () => {
    const problem = passwordProblem(password);
    if (problem) throw new FieldError("password", problem);
    if (!consent) throw new FieldError("consent", "Per giocare devi avere almeno 14 anni e accettare l'informativa sulla privacy");
    const tokens = await apiRegister(nickname, email, password, PRIVACY_VERSION);
    onRegistered(tokens.player);
  });

  return (
    <form onSubmit={submit}>
      <Field
        label="Nickname"
        type="text"
        help="Visibile agli altri giocatori in classifica."
        autoComplete="nickname"
        required
        minLength={2}
        maxLength={20}
        disabled={loading}
        value={nickname}
        onValue={setNickname}
      />
      <Field
        label="Email"
        type="email"
        placeholder="nome@esempio.it"
        help="Serve a confermare l'account e a reimpostare la password."
        autoComplete="email"
        required
        disabled={loading}
        value={email}
        onValue={onEmail}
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
      <ConsentField checked={consent} onChange={setConsent} disabled={loading} error={errorFor("consent")} />
      <Feedback state={state} />
      <SubmitButton loading={loading}>Crea account</SubmitButton>
    </form>
  );
}
