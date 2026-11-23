import { useState } from "react";
import { apiGoogleSignIn, type Player } from "../../auth/authClient";
import { PRIVACY_VERSION } from "../PrivacyNotice";
import { ConsentField } from "./ConsentField";
import { Feedback, Field, FieldError, SubmitButton, useSubmission } from "./formParts";

interface Props {
  /** The Google ID token of this sign-in; it stays valid for about an hour. */
  readonly credential: string;
  readonly suggestedNickname: string;
  readonly onSignedIn: (player: Player) => void;
}

/**
 * The first sign-in with Google (ADR 0011): the nickname is public in the ranking, so the player
 * chooses it (Google's name is only a suggestion), and accepts the privacy notice like at registration.
 */
export function GoogleProfileForm({ credential, suggestedNickname, onSignedIn }: Props) {
  const [nickname, setNickname] = useState(suggestedNickname);
  const [consent, setConsent] = useState(false);
  const { state, loading, handle, errorFor } = useSubmission();

  const submit = handle(async () => {
    if (!consent) throw new FieldError("consent", "Per giocare devi avere almeno 14 anni e accettare l'informativa sulla privacy");
    const answer = await apiGoogleSignIn(credential, { nickname, privacyVersion: PRIVACY_VERSION });
    if (!("player" in answer)) throw new Error("Accesso con Google non completato: riprova");
    onSignedIn(answer.player);
  });

  return (
    <form onSubmit={submit}>
      <p className="auth-notice">Primo accesso con Google: scegli il nome che vedranno gli altri giocatori in classifica.</p>
      <Field
        label="Nickname"
        type="text"
        autoComplete="nickname"
        required
        minLength={2}
        maxLength={20}
        disabled={loading}
        value={nickname}
        onValue={setNickname}
      />
      <ConsentField checked={consent} onChange={setConsent} disabled={loading} error={errorFor("consent")} />
      <Feedback state={state} />
      <SubmitButton loading={loading}>Inizia a giocare</SubmitButton>
    </form>
  );
}
