import { useEffect, useRef } from "react";
import type { Poi, PoiContent, QuizResult, QuizState } from "@sapd/game-core";
import { PoiPhoto } from "./PoiPhoto";

interface Props {
  readonly poi: Poi;
  readonly content: PoiContent | undefined;
  readonly stamped: boolean;
  readonly result: QuizResult | undefined;
  readonly quiz: QuizState;
  readonly meters: number | undefined;
  readonly canStamp: boolean;
  readonly uncertain: boolean;
  readonly accuracyMeters?: number | undefined;
  readonly onStamp: () => void;
  readonly onQuiz: () => void;
  readonly onClose: () => void;
}

export function MonumentSheet({
  poi,
  content,
  stamped,
  result,
  quiz,
  meters,
  canStamp,
  uncertain,
  accuracyMeters,
  onStamp,
  onQuiz,
  onClose,
}: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const radius = poi.geofence.radiusMeters;
  const hasQuiz = (content?.quiz.length ?? 0) > 0;

  const canTakeQuiz = quiz.status === "open";

  // Calcola i giorni reali rimasti al prossimo Lunedì
  const daysLeft =
    quiz.status === "locked"
      ? (quiz as any).daysLeft ?? Math.max(1, Math.ceil((quiz.nextAt.getTime() - Date.now()) / 86_400_000))
      : 0;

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
        <button className="detail__close" type="button" aria-label="Chiudi la scheda" onClick={onClose}>
          ✕
        </button>
        <PoiPhoto photo={content?.photo} className="detail__photo" />
        <div className="detail__body">
          <h2 id="detail-title">{poi.name}</h2>
          <p className="detail__sub">
            {content?.subtitle}
            {meters !== undefined && <span className="badge">a {Math.round(meters)} m</span>}
          </p>

          <p className="detail__story">{content?.story ?? "Contenuto non ancora disponibile."}</p>

          {stamped ? (
            <p className="state state--stamped">
              <span aria-hidden="true">✓</span> Luogo timbrato
            </p>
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
                  {quiz.questions.length === 1
                    ? "Continua il quiz · 1 domanda rimasta"
                    : `Fai il quiz · ${quiz.questions.length} domande settimanali`}
                </button>
              ) : (
                <div style={{ marginTop: "16px", textAlign: "center" }}>
                  <button className="btn btn--ghost" type="button" disabled style={{ opacity: 0.5, cursor: "not-allowed", width: "100%" }}>
                    Quiz completato {result ? `(${result.correct} su ${result.total})` : ""}
                  </button>
                  <p className="help" style={{ color: "#dc2626", fontWeight: "700", marginTop: "10px", fontSize: "0.95rem" }}>
                    🔒 Ripeti il quiz tra {daysLeft} {daysLeft === 1 ? "giorno" : "giorni"} (disponibile da lunedì).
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