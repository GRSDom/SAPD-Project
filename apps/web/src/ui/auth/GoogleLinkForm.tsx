import { useState } from "react";
import { apiGoogleSignIn, type Player } from "../../auth/authClient";
import { PRIVACY_VERSION } from "../PrivacyNotice";
import { ConsentField } from "./ConsentField";
import { Feedback, Field, FieldError, SubmitButton, useSubmission } from "./formParts";

interface Props {
  /** The Google ID token of this sign-in; it stays valid for about an hour. */
  readonly credential: string;
  /** The email of the existing account, the same as the Google one. */
  readonly email: string;
  readonly onSignedIn: (player: Player) => void;
  /** The player does not remember the password: the reset with the security question. */
  readonly onForgot: () => void;
}

/**
 * Google's email already belongs to an account created with a password (ADR 0011). That account's
 * email was never verified, so Google is linked only when the player proves the account is theirs
 * with its password; from then on both ways in work.
 */
export function GoogleLinkForm({ credential, email, onSignedIn, onForgot }: Props) {
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const { state, loading, handle, errorFor } = useSubmission();

  const submit = handle(async () => {
    if (!consent) throw new FieldError("consent", "Per collegare Google devi avere almeno 14 anni e accettare l'informativa sulla privacy");
    const answer = await apiGoogleSignIn(credential, { password, privacyVersion: PRIVACY_VERSION });
    if (!("player" in answer)) throw new Error("Collegamento con Google non completato: riprova");
    onSignedIn(answer.player);
  });

  return (
    <form onSubmit={submit}>
      <p className="auth-notice">
        Esiste già un account ArtDex con l'email {email}, creato con una password. Inserisci quella password per collegarlo a Google: da allora potrai entrare
        in tutti e due i modi.
      </p>
      <Field
        label="Password dell'account ArtDex"
        type="password"
        autoComplete="current-password"
        required
        disabled={loading}
        value={password}
        onValue={setPassword}
      />
      <ConsentField checked={consent} onChange={setConsent} disabled={loading} error={errorFor("consent")} />
      <Feedback state={state} />
      <SubmitButton loading={loading}>Collega e accedi</SubmitButton>
      <div className="forgot-password-container">
        <button type="button" className="forgot-link" onClick={onForgot}>
          Non ricordi la password?
        </button>
      </div>
    </form>
  );
}
