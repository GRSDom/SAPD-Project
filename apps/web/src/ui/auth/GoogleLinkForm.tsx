import { useState } from "react";
import { apiGoogleSignIn, type Player } from "../../auth/authClient";
import { PRIVACY_VERSION } from "../PrivacyNotice";
import { ConsentField } from "./ConsentField";
import { Feedback, FieldError, SubmitButton, useSubmission } from "./formParts";

interface Props {
  /** The Google ID token of this sign-in; it stays valid for about an hour. */
  readonly credential: string;
  /** The email of the existing account, the same as the Google one. */
  readonly email: string;
  /** The account's email was never confirmed: linking ends its password and its sessions. */
  readonly unverified: boolean;
  readonly onSignedIn: (player: Player) => void;
}

/**
 * Google's email already belongs to an ArtDex account (ADR 0011, amendment 2026-11-24). Google proves
 * the player owns that address, so the account is linked once the notice is accepted, with no
 * password. If the account's email was never confirmed, its password stops working: whoever set it
 * did not prove the address was theirs.
 */
export function GoogleLinkForm({ credential, email, unverified, onSignedIn }: Props) {
  const [consent, setConsent] = useState(false);
  const { state, loading, handle, errorFor } = useSubmission();

  const submit = handle(async () => {
    if (!consent) throw new FieldError("consent", "Per collegare Google devi avere almeno 14 anni e accettare l'informativa sulla privacy");
    const answer = await apiGoogleSignIn(credential, { link: true, privacyVersion: PRIVACY_VERSION });
    if (!("player" in answer)) throw new Error("Collegamento con Google non completato: riprova");
    onSignedIn(answer.player);
  });

  return (
    <form onSubmit={submit}>
      <p className="auth-notice">
        {unverified
          ? `Esiste già un account ArtDex con l'email ${email}, mai confermata. Accedendo con Google confermi che l'indirizzo è tuo: l'account verrà collegato a Google e la password attuale non sarà più valida. Potrai impostarne una nuova con «Hai dimenticato la password?».`
          : `Esiste già un account ArtDex con l'email ${email}. Collegalo a Google per accedere sia con Google sia con la password, mantenendo i tuoi progressi.`}
      </p>
      <ConsentField checked={consent} onChange={setConsent} disabled={loading} error={errorFor("consent")} />
      <Feedback state={state} />
      <SubmitButton loading={loading}>Collega e accedi</SubmitButton>
    </form>
  );
}
