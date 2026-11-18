import { useRef } from "react";
import { QUIZ_QUESTIONS_PER_WEEK, type Poi, type PoiContent, type QuizResult, type QuizState } from "@sapd/game-core";
import { PhotoCaption, PoiPhoto } from "./PoiPhoto";
import { useDialog } from "./useDialog";
import { stampHelp } from "./stampHelp";

interface Props {
  readonly poi: Poi;
  readonly content: PoiContent | undefined;
  readonly stamped: boolean;
  /** The stamp is saved on this device but not confirmed by the server yet. */
  readonly stampPending: boolean;
  readonly result: QuizResult | undefined;
  /** This week's quiz for the player (the weekly rule is in game-core, ADR 0010). */
  readonly quiz: QuizState;
  readonly meters: number | undefined;
  readonly canStamp: boolean;
  readonly canQuiz: boolean;
  readonly uncertain: boolean;
  readonly signalLost: boolean;
  readonly accuracyMeters?: number | undefined;
  readonly onStamp: () => void;
  readonly onQuiz: () => void;
  readonly onClose: () => void;
}

export function MonumentSheet({
  poi,
  content,
  stamped,
  stampPending,
  result,
  quiz,
  meters,
  canStamp,
  canQuiz,
  uncertain,
  signalLost,
  accuracyMeters,
  onStamp,
  onQuiz,
  onClose,
}: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const radius = poi.geofence.radiusMeters;
  const hasQuiz = (content?.quiz.length ?? 0) > 0;

  const canTakeQuiz = quiz.status === "open" && canQuiz;
  const perWeek = Math.min(QUIZ_QUESTIONS_PER_WEEK, content?.quiz.length ?? 0);
  // Counted on the questions answered so far, like the quiz itself, not on the whole pool of the place.
  const soFar = result && result.answered > 0 ? ` · esatte finora ${result.correct} su ${result.answered}` : "";
  // Display only: the date itself comes from game-core.
  const daysLeft = quiz.status === "locked" ? Math.max(1, Math.ceil((quiz.nextAt.getTime() - Date.now()) / 86_400_000)) : 0;

  useDialog(panel, onClose);

  return (
    <div className="backdrop" onClick={onClose}>
      <div ref={panel} className="detail" role="dialog" aria-modal="true" aria-labelledby="detail-title" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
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
              <span aria-hidden="true">✓</span> Luogo timbrato{stampPending ? " · in attesa di invio" : ""}
            </p>
          ) : (
            <>
              <button className="btn" type="button" disabled={!canStamp} aria-describedby="stamp-help" onClick={onStamp}>
                Timbra il luogo
              </button>
              <p id="stamp-help" className="help">
                {stampHelp({ canStamp, signalLost, uncertain, accuracyMeters, meters, radiusMeters: radius })}
              </p>
            </>
          )}

          {hasQuiz ? (
            stamped ? (
              quiz.status === "open" ? (
                <>
                  <button
                    className="btn btn--ghost"
                    type="button"
                    disabled={!canTakeQuiz}
                    aria-describedby={!canTakeQuiz ? "quiz-help" : undefined}
                    onClick={onQuiz}
                  >
                    {quiz.questions.length < perWeek
                      ? "Continua il quiz · " + quiz.questions.length + (quiz.questions.length === 1 ? " domanda rimasta" : " domande rimaste")
                      : "Quiz della settimana · " + perWeek + (perWeek === 1 ? " domanda" : " domande") + soFar}
                  </button>
                  {!canTakeQuiz && (
                    <p id="quiz-help" className="help">
                      {signalLost
                        ? "Segnale GPS perso: attendi che torni per fare il quiz."
                        : uncertain
                          ? "Posizione GPS poco precisa" +
                            (accuracyMeters !== undefined ? " (±" + Math.round(accuracyMeters) + " m)" : "") +
                            ": attendi un segnale migliore per fare il quiz."
                          : "Per fare il quiz devi essere dentro il cerchio di " +
                            radius +
                            " m" +
                            (meters !== undefined ? ": ora sei a " + Math.round(meters) + " m" : "") +
                            "."}
                    </p>
                  )}
                </>
              ) : (
                <div style={{ marginTop: "16px", textAlign: "center" }}>
                  <button className="btn btn--ghost" type="button" disabled style={{ opacity: 0.5, cursor: "not-allowed" }}>
                    Quiz della settimana fatto{soFar}
                  </button>
                  <p className="help" style={{ color: "#b45309", fontWeight: "600", marginTop: "8px" }}>
                    ⏱️ Nuove domande lunedì, tra {daysLeft} {daysLeft === 1 ? "giorno" : "giorni"}.
                  </p>
                </div>
              )
            ) : (
              <p className="help">Il quiz si sblocca dopo il timbro.</p>
            )
          ) : (
            <p className="help">Per questo luogo non c'è ancora un quiz.</p>
          )}

          {/* Credit required by the photo's licence (Wikimedia Commons). */}
          <PhotoCaption photo={content?.photo} />
        </div>
      </div>
    </div>
  );
}
