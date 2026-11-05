import type { Poi, PoiContent, Progress } from "@sapd/game-core";
import { PoiPhoto } from "./PoiPhoto";

interface Props {
  readonly pois: readonly Poi[];
  readonly loop: readonly string[];
  readonly content: ReadonlyMap<string, PoiContent>;
  readonly progress: Progress;
  readonly onOpen: (poiId: string) => void;
  readonly onReset: () => void;
}

function Card({ poi, content, progress, onOpen }: { poi: Poi; content: PoiContent | undefined; progress: Progress; onOpen: () => void }) {
  const stamped = progress.stamped.has(poi.id);
  const result = progress.quiz.get(poi.id);

  return (
    <li>
      <button type="button" className={`card ${stamped ? "card--stamped" : ""}`} onClick={onOpen}>
        <PoiPhoto photo={content?.photo} className="card__photo" />
        <span className="card__name">{poi.name}</span>

        <span className="card__state flex items-center gap-1.5 mt-1 text-sm">
          {stamped ? (
            <>
              {/* Cerchio verde con la spunta */}
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-5 h-5 bg-green-500 rounded-full text-white text-xs font-bold shrink-0"
              >
                ✓
              </span>
              <span className="text-green-700 font-semibold">Timbrato</span>
            </>
          ) : (
            <span className="text-slate-500">Da scoprire</span>
          )}
        </span>

        {stamped && result && (
          <span className="card__quiz mt-1 text-xs text-indigo-600 font-medium">
            Quiz: {result.correct} su {result.total}
          </span>
        )}
      </button>
    </li>
  );
}

/** The passport: a card per place, the centre loop first, the optional places after. */
export function PassportView({ pois, loop, content, progress, onOpen, onReset }: Props) {
  const inLoop = pois.filter((p) => loop.includes(p.id));
  const optional = pois.filter((p) => !loop.includes(p.id));
  const done = inLoop.filter((p) => progress.stamped.has(p.id)).length;

  return (
    <section className="view" aria-labelledby="passport-title">
      <header className="view__header">
        <h1 id="passport-title">Passaporto · Lucera</h1>
        <p className="text-slate-600">{done} di {inLoop.length} luoghi del giro timbrati · {progress.points} punti</p>
        <div className="bar mt-2 bg-slate-200 rounded-full h-2 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={inLoop.length} aria-valuenow={done} aria-label="Luoghi timbrati">
          <div className="bar__fill bg-indigo-600 h-full transition-all duration-500" style={{ width: `${(done / inLoop.length) * 100}%` }} />
        </div>
      </header>

      <h2 className="view__section">Il giro del centro</h2>
      <ul className="cards">
        {inLoop.map((p) => (
          <Card key={p.id} poi={p} content={content.get(p.id)} progress={progress} onOpen={() => onOpen(p.id)} />
        ))}
      </ul>

      {optional.length > 0 && (
        <>
          <h2 className="view__section">Altri luoghi da scoprire</h2>
          <ul className="cards">
            {optional.map((p) => (
              <Card key={p.id} poi={p} content={content.get(p.id)} progress={progress} onOpen={() => onOpen(p.id)} />
            ))}
          </ul>
        </>
      )}

      <div className="danger-zone mt-8">
        <button className="btn btn--danger" type="button" onClick={onReset}>
          Azzera i progressi su questo telefono
        </button>
      </div>
    </section>
  );
}