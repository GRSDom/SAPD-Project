import { useCallback, useEffect, useRef, useState } from "react";
import { optionOrder, QUIZ_POINTS, type Poi, type Question } from "@sapd/game-core";
import { useDialog } from "./useDialog";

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

  useDialog(panel, onClose);

  const pick = useCallback(
    (i: number) => {
      if (!question || choice !== undefined) return;
      setChoice(i);
      if (i === question.answer) setRight((n) => n + 1);
      onAnswer(question, i);
    },
    [question, choice, onAnswer],
  );

  // Keyboard navigation: ArrowRight / Enter advance to the next question after answering;
  // number keys 1–4 select an option by its displayed position.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished) return;

      // Advance to the next question (or summary) after answering.
      if (choice !== undefined && (e.key === "ArrowRight" || e.key === "Enter")) {
        e.preventDefault();
        setIndex((n) => n + 1);
        setChoice(undefined);
        return;
      }

      // Pick an option by keyboard number (1-based, matching displayed order).
      if (choice === undefined && question) {
        const ordered = optionOrder(playerId, question);
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= ordered.length) {
          e.preventDefault();
          pick(ordered[num - 1]!);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choice, finished, question, playerId, pick]);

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
              <h2 id="quiz-heading">Quiz completato</h2>
              <p className="detail__story">
                Risposte corrette: {right} su {questions.length}. Ogni risposta corretta vale {QUIZ_POINTS} punti nella classifica settimanale; nel punteggio
                totale ogni domanda conta una sola volta. Nuove domande ogni lunedì.
              </p>
              <button className="btn" type="button" onClick={onClose}>
                Chiudi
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
                        {answered && isRight && <span className="option__tag">✓ Corretta</span>}
                        {answered && choice === i && !isRight && <span className="option__tag">✗ Errata</span>}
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
