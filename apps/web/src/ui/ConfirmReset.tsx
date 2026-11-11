import { useEffect, useRef } from "react";
import { useDialog } from "./useDialog";

/** Confirms the one irreversible action, kept apart from the frequent buttons. Cancel is the default. */
export function ConfirmReset({ onConfirm, onCancel }: { readonly onConfirm: () => void; readonly onCancel: () => void }) {
  const cancel = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, onCancel);
  // Cancel is the default: it takes the focus after the dialog does.
  useEffect(() => cancel.current?.focus(), []);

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
            Cancelli i timbri, i risultati dei quiz e i punti salvati su questo telefono. Non si può annullare.
          </p>
          <button ref={cancel} className="btn" type="button" onClick={onCancel}>
            Annulla
          </button>
          <button className="btn btn--danger" type="button" onClick={onConfirm}>
            Azzera i progressi
          </button>
        </div>
      </div>
    </div>
  );
}
