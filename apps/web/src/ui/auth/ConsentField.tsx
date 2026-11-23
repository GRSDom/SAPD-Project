import { useId, useState } from "react";
import { PrivacyNotice } from "../PrivacyNotice";

interface Props {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly disabled: boolean;
  /** Shown under the box when the form was sent without the consent. */
  readonly error?: string | undefined;
}

/**
 * The privacy consent of a new account (registration, first Google sign-in) or of linking Google, with
 * the notice one tap away. It also declares the minimum age: in Italy a person under 14 cannot consent
 * to this processing alone (GDPR art. 8, Codice privacy art. 2-quinquies), and the beta does not
 * collect a parent's consent.
 */
export function ConsentField({ checked, onChange, disabled, error }: Props) {
  const id = useId();
  const [showNotice, setShowNotice] = useState(false);
  return (
    <>
      <div className="consent">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        <label htmlFor={id}>
          Ho almeno 14 anni, ho letto l'
          <button type="button" className="consent__link" onClick={() => setShowNotice(true)}>
            informativa sulla privacy
          </button>{" "}
          e accetto il trattamento dei miei dati per partecipare alla beta.
        </label>
      </div>
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {showNotice && <PrivacyNotice onClose={() => setShowNotice(false)} />}
    </>
  );
}
