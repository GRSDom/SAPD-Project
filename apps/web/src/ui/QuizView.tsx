import type { Poi, PoiContent, Progress } from "@sapd/game-core";

interface Props {
  readonly pois: readonly Poi[];
  readonly content: ReadonlyMap<string, PoiContent>;
  readonly progress: Progress;
  readonly onStart: (poiId: string) => void;
}

/** The quizzes: one per stamped place; a replay can improve the best result. */
export function QuizView({ pois, content, progress, onStart }: Props) {
  const withQuiz = pois.filter((p) => (content.get(p.id)?.quiz.length ?? 0) > 0);
  const done = withQuiz.filter((p) => {
    const r = progress.quiz.get(p.id);
    return r && r.correct === r.total;
  }).length;
  return (
    <section className="view" aria-labelledby="quiz-title">
      <header className="view__header">
        <h1 id="quiz-title">Quiz</h1>
        <p>
          {done} di {withQuiz.length} quiz completati con tutte le risposte esatte · {progress.points} punti
        </p>
      </header>
      <ul className="rows">
        {withQuiz.map((p) => {
          const stamped = progress.stamped.has(p.id);
          const r = progress.quiz.get(p.id);
          return (
            <li key={p.id}>
              <button type="button" className="row" disabled={!stamped} onClick={() => onStart(p.id)}>
                <span className="row__name">{p.name}</span>
                <span className="row__state">
                  {!stamped ? "Si sblocca timbrando" : r && r.answered > 0 ? `Migliore: ${r.correct} su ${r.total} · Riprova` : "Inizia"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
