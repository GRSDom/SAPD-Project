import { useEffect, useRef, useState } from "react";
import { useDialog } from "./useDialog";

interface Props {
  /** Erases the progress; rejects when the server cannot be reached. */
  readonly onConfirm: () => Promise<void>;
  readonly onCancel: () => void;
}

/**
 * Confirms the one irreversible action, kept apart from the frequent buttons. Cancel is the default.
 * The progress lives on the account (ADR 0005), so the reset needs the server: offline it says so
 * and changes nothing.
 */
export function ConfirmReset({ onConfirm, onCancel }: Props) {
  const cancel = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, onCancel);
  // Cancel is the default: it takes the focus after the dialog does.
  useEffect(() => cancel.current?.focus(), []);

  const confirm = () => {
    setBusy(true);
    setFailed(false);
    onConfirm().catch(() => {
      setBusy(false);
      setFailed(true);
    });
  };

  return (
    <div className="backdrop" onClick={onCancel}>
      <div
        ref={panel}
        className="detail confirm"
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-text"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="detail__body">
          <h2 id="confirm-title">Azzerare i progressi?</h2>
          <p id="confirm-text" className="detail__story">
            Cancelli i timbri, i risultati dei quiz e i punti del tuo account, su tutti i telefoni e in classifica. Non si può annullare.
          </p>
          {failed && (
            <p className="help help--alert" role="alert">
              Serve la connessione: i progressi sono salvati sul server, quindi si azzerano solo online. Non è stato cancellato nulla.
            </p>
          )}
          <button ref={cancel} className="btn" type="button" onClick={onCancel}>
            Annulla
          </button>
          <button className="btn btn--danger" type="button" disabled={busy} onClick={confirm}>
            {busy ? "Azzero…" : "Azzera i progressi"}
          </button>
        </div>
      </div>
    </div>
  );
}
