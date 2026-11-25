import { useCallback, useEffect, useRef, useState } from "react";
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
  // While the reset runs it cannot be called back: closing the dialog then hid an erasure that still
  // happened a moment later (and any failure with it).
  const cancelIfIdle = useCallback(() => {
    if (!busy) onCancel();
  }, [busy, onCancel]);
  useDialog(panel, cancelIfIdle);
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
    <div className="backdrop" onClick={cancelIfIdle}>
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
            Verranno cancellati timbri, risultati dei quiz e punti del tuo account, su tutti i dispositivi e in classifica. L'operazione non può essere
            annullata.
          </p>
          {failed && (
            <p className="help help--alert" role="alert">
              Connessione assente: i progressi sono salvati sul server e si possono azzerare solo online. Non è stato cancellato nulla.
            </p>
          )}
          <button ref={cancel} className="btn" type="button" disabled={busy} onClick={cancelIfIdle}>
            Annulla
          </button>
          <button className="btn btn--danger" type="button" disabled={busy} onClick={confirm}>
            {busy ? "Azzeramento…" : "Azzera i progressi"}
          </button>
        </div>
      </div>
    </div>
  );
}
