import type { Poi, PoiContent, Progress } from "@sapd/game-core";
import { CityKeyIcon } from "./CityKeyAward";
import { PoiPhoto } from "./PoiPhoto";

interface Props {
  readonly pois: readonly Poi[];
  readonly loop: readonly string[];
  readonly content: ReadonlyMap<string, PoiContent>;
  readonly progress: Progress;
  /** The loop is complete: the passport shows the keys of the city. */
  readonly cityKey: boolean;
  /** Opens the keys award again. */
  readonly onCityKey: () => void;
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

        <span className="card__state">
          {stamped ? (
            <>
              <span aria-hidden="true">✓</span>
              <span>Timbrato</span>
            </>
          ) : (
            <span>Da scoprire</span>
          )}
        </span>

        {stamped && result && result.answered > 0 && (
          <span className="card__quiz">
            Quiz: {result.correct} {result.correct === 1 ? "esatta" : "esatte"} su {result.answered} {result.answered === 1 ? "domanda" : "domande"}
          </span>
        )}
      </button>
    </li>
  );
}

/** The passport: a card per place, the centre loop first, the optional places after. */
export function PassportView({ pois, loop, content, progress, cityKey, onCityKey, onOpen, onReset }: Props) {
  const inLoop = pois.filter((p) => loop.includes(p.id));
  const optional = pois.filter((p) => !loop.includes(p.id));
  const done = inLoop.filter((p) => progress.stamped.has(p.id)).length;

  return (
    <section className="view" aria-labelledby="passport-title">
      <header className="view__header">
        <h1 id="passport-title">Passaporto · Lucera</h1>
        <p>
          {done} di {inLoop.length} luoghi del giro timbrati · {progress.points} punti
        </p>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={inLoop.length} aria-valuenow={done} aria-label="Luoghi timbrati">
          <div className="bar__fill" style={{ width: `${(done / inLoop.length) * 100}%` }} />
        </div>
      </header>

      {cityKey && (
        <button type="button" className="city-key-badge" onClick={onCityKey}>
          <CityKeyIcon size={40} />
          <span>
            <b>Hai le chiavi della città</b>
            Giro completo: tocca per rivedere la consegna.
          </span>
        </button>
      )}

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

      <div className="danger-zone">
        <button className="btn btn--danger" type="button" onClick={onReset}>
          Azzera i progressi
        </button>
      </div>
    </section>
  );
}
