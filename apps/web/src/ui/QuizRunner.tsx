import { useEffect, useRef, useState } from "react";
import { optionOrder, QUIZ_POINTS, type Poi, type Question } from "@sapd/game-core";

interface Props {
  readonly poi: Poi;
  /** The options are shown in an order drawn for this player (game-core), not as the content lists them. */
  readonly playerId: string;
  readonly questions: readonly Question[];
  readonly onAnswer: (question: Question, choice: number) => void;
  readonly onClose: () => void;
}

/** Runs the quiz of one place: feedback after each answer (text and icon, not colour alone) and a summary. */
export function QuizRunner({ poi, playerId, questions: offered, onAnswer, onClose }: Props) {
  // The questions of this sitting are fixed when the quiz opens: each answer changes what game-core
  // would offer next (fewer questions left this week), and the runner must not skip ahead because of it.
  const [questions] = useState(offered);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number>();
  const [right, setRight] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const question = questions[index];
  const finished = index >= questions.length;

  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pick = (i: number) => {
    if (!question || choice !== undefined) return;
    setChoice(i);
    if (i === question.answer) setRight((n) => n + 1);
    onAnswer(question, i);
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        ref={panel}
        className="detail quiz"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-heading"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="detail__close" type="button" aria-label="Chiudi il quiz" onClick={onClose}>
          ✕
        </button>
        <div className="detail__body">
          <p className="eyebrow">{poi.name}</p>
          {finished ? (
            <>
              <h2 id="quiz-heading">Quiz finito</h2>
              <p className="detail__story">
                Risposte esatte: {right} su {questions.length}. Ogni domanda vale {QUIZ_POINTS} punti la prima volta che la azzecchi; lunedì arrivano nuove
                domande.
              </p>
              <button className="btn" type="button" onClick={onClose}>
                Continua
              </button>
            </>
          ) : (
            <>
              <p className="help" aria-live="polite">
                Domanda {index + 1} di {questions.length}
              </p>
              <h2 id="quiz-heading">{question!.text}</h2>
              <ul className="options">
                {optionOrder(playerId, question!).map((i) => {
                  const text = question!.options[i]!;
                  const answered = choice !== undefined;
                  const isRight = i === question!.answer;
                  return (
                    <li key={text}>
                      <button
                        type="button"
                        className={`option ${answered && isRight ? "option--right" : ""} ${answered && choice === i && !isRight ? "option--wrong" : ""}`}
                        disabled={answered}
                        onClick={() => pick(i)}
                      >
                        <span>{text}</span>
                        {answered && isRight && <span className="option__tag">✓ Esatta</span>}
                        {answered && choice === i && !isRight && <span className="option__tag">✗ Non esatta</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {choice !== undefined && (
                <div aria-live="polite">
                  <p className="detail__story">{question!.explanation}</p>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      setIndex((n) => n + 1);
                      setChoice(undefined);
                    }}
                  >
                    {index + 1 < questions.length ? "Avanti" : "Vedi il risultato"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
