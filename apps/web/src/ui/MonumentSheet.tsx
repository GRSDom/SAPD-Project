import { useEffect, useRef } from "react";
import type { Poi, PoiContent, QuizResult } from "@sapd/game-core";
import { PhotoCaption, PoiPhoto } from "./PoiPhoto";

interface Props {
  readonly poi: Poi;
  readonly content: PoiContent | undefined;
  readonly stamped: boolean;
  readonly result: QuizResult | undefined;
  readonly meters: number | undefined;
  readonly canStamp: boolean;
  /** The position is too inaccurate to stamp, even if the player is close. */
  readonly uncertain: boolean;
  readonly accuracyMeters?: number | undefined;
  readonly onStamp: () => void;
  readonly onQuiz: () => void;
  readonly onClose: () => void;
}

/** Detail card of a place: story, photo, the stamp action (only inside the range) and the quiz. */
export function MonumentSheet({ poi, content, stamped, result, meters, canStamp, uncertain, accuracyMeters, onStamp, onQuiz, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const radius = poi.geofence.radiusMeters;
  const hasQuiz = (content?.quiz.length ?? 0) > 0;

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
          {content && !content.verified && <p className="note">Testo in verifica: potrebbe contenere errori.</p>}
          <p className="detail__story">{content?.story ?? "Contenuto non ancora disponibile."}</p>
          <PhotoCaption photo={content?.photo} />

          {stamped ? (
            <p className="state state--stamped"><span aria-hidden="true">✓</span> Luogo timbrato · in attesa di conferma</p>
          ) : (
            <>
              <button className="btn" type="button" disabled={!canStamp} aria-describedby="stamp-help" onClick={onStamp}>
                Timbra il luogo
              </button>
              <p id="stamp-help" className="help">
                {canStamp
                  ? "Sei dentro il cerchio: puoi timbrare."
                  : uncertain
                    ? `La posizione è troppo incerta${accuracyMeters !== undefined ? ` (±${Math.round(accuracyMeters)} m)` : ""}: aspetta un segnale migliore, meglio all'aperto.`
                    : `Per timbrare devi essere dentro il cerchio di ${radius} m${meters !== undefined ? `: ora sei a ${Math.round(meters)} m` : ""}.`}
              </p>
            </>
          )}

          {hasQuiz ? (
            stamped ? (
              <button className="btn btn--ghost" type="button" onClick={onQuiz}>
                {result && result.answered > 0 ? `Rifai il quiz · migliore ${result.correct} su ${result.total}` : `Fai il quiz · ${content!.quiz.length} domande`}
              </button>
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
