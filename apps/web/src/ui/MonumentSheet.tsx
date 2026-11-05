import { useEffect, useRef } from "react";
import type { Poi, PoiContent, QuizResult } from "@sapd/game-core";
import { PoiPhoto } from "./PoiPhoto"; // Rimosso l'import di PhotoCaption

interface Props {
  readonly poi: Poi;
  readonly content: PoiContent | undefined;
  readonly stamped: boolean;
  readonly result: QuizResult | undefined;
  readonly meters: number | undefined;
  readonly canStamp: boolean;
  readonly uncertain: boolean;
  readonly accuracyMeters?: number | undefined;
  readonly onStamp: () => void;
  readonly onQuiz: () => void;
  readonly onClose: () => void;
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function MonumentSheet({ poi, content, stamped, result, meters, canStamp, uncertain, accuracyMeters, onStamp, onQuiz, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const radius = poi.geofence.radiusMeters;
  const hasQuiz = (content?.quiz.length ?? 0) > 0;

  // Logica cooldown 7 giorni
  let canTakeQuiz = true;
  let daysLeft = 0;

  if (result && result.answered > 0) {
    const lastAttemptMs = (result as QuizResult & { readonly atMs?: number }).atMs;
    if (lastAttemptMs) {
      const timeSince = Date.now() - lastAttemptMs;
      if (timeSince < ONE_WEEK_MS) {
        canTakeQuiz = false;
        daysLeft = Math.ceil((ONE_WEEK_MS - timeSince) / (1000 * 60 * 60 * 24));
      }
    } else {
      canTakeQuiz = false;
      daysLeft = 7;
    }
  }

  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        ref={panel}
        className="detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="detail__close" type="button" aria-label="Chiudi la scheda" onClick={onClose}>✕</button>
        <PoiPhoto photo={content?.photo} className="detail__photo" />
        <div className="detail__body">
          <h2 id="detail-title">{poi.name}</h2>
          <p className="detail__sub">
            {content?.subtitle}
            {meters !== undefined && <span className="badge">a {Math.round(meters)} m</span>}
          </p>

          <p className="detail__story">{content?.story ?? "Contenuto non ancora disponibile."}</p>

          {stamped ? (
            <p className="state state--stamped"><span aria-hidden="true">✓</span> Luogo timbrato</p>
          ) : (
            <>
              <button className="btn" type="button" disabled={!canStamp} aria-describedby="stamp-help" onClick={onStamp}>
                Timbra il luogo
              </button>
              <p id="stamp-help" className="help">
                {canStamp
                  ? "Sei dentro il cerchio: puoi timbrare."
                  : uncertain
                    ? `La posizione è troppo incerta${accuracyMeters !== undefined ? ` (±${Math.round(accuracyMeters)} m)` : ""}: aspetta un segnale migliore.`
                    : `Per timbrare devi essere dentro il cerchio di ${radius} m${meters !== undefined ? `: ora sei a ${Math.round(meters)} m` : ""}.`}
              </p>
            </>
          )}

          {hasQuiz ? (
            stamped ? (
              canTakeQuiz ? (
                <button className="btn btn--ghost" type="button" onClick={onQuiz}>
                  {result && result.answered > 0 ? `Rifai il quiz · migliore ${result.correct} su ${result.total}` : `Fai il quiz · ${content!.quiz.length} domande`}
                </button>
              ) : (
                <div style={{ marginTop: "16px", textAlign: "center" }}>
                  <button className="btn btn--ghost" type="button" disabled style={{ opacity: 0.5, cursor: "not-allowed" }}>
                    Quiz completato ({result!.correct} su {result!.total})
                  </button>
                  <p className="help" style={{ color: "#b45309", fontWeight: "600", marginTop: "8px" }}>
                    ⏱️ Potrai ritentare tra {daysLeft} {daysLeft === 1 ? "giorno" : "giorni"}.
                  </p>
                </div>
              )
            ) : (
              <p className="help">Il quiz si sblocca dopo il timbro.</p>
            )
          ) : (
            <p className="help">Per questo luogo non c'è ancora un quiz.</p>
          )}
        </div>
      </div>
    </div>
  );
}