/** The ink mark that lands on the passport when a place is stamped. Static under reduced motion. */
export function StampMark({ name, date }: { readonly name: string; readonly date: string }) {
  return (
    <div className="stampfx" role="status">
      <span className="sr-only">Timbro aggiunto al passaporto: {name}</span>
      <svg className="stampfx__mark" viewBox="0 0 150 150" width="170" height="170" aria-hidden="true">
        <g stroke="currentColor" fill="none">
          <circle cx="75" cy="75" r="70" strokeWidth="3.5" />
          <circle cx="75" cy="75" r="63" strokeWidth="1.5" strokeDasharray="4 2.5" />
          <circle cx="75" cy="75" r="46" strokeWidth="1" />
          <path id="stamp-top" d="M 20,75 A 55,55 0 0,1 130,75" />
          <path id="stamp-bottom" d="M 130,75 A 55,55 0 0,1 20,75" />
        </g>
        <g fill="currentColor" fontWeight="700" textAnchor="middle" fontFamily="system-ui, sans-serif">
          <text fontSize="10" letterSpacing="2"><textPath href="#stamp-top" startOffset="50%" textAnchor="middle">LUCERA · PASSAPORTO</textPath></text>
          <text x="75" y="68" fontSize="10" textLength={Math.min(86, name.length * 6.4)} lengthAdjust="spacingAndGlyphs">{name.toUpperCase()}</text>
          <text x="75" y="88" fontSize="15" fontWeight="900" letterSpacing="2">TIMBRATO</text>
          <text x="75" y="102" fontSize="9" letterSpacing="1.5">{date.toUpperCase()}</text>
          <text fontSize="9" letterSpacing="1.5"><textPath href="#stamp-bottom" startOffset="50%" textAnchor="middle">★ IN ATTESA DI CONFERMA ★</textPath></text>
        </g>
      </svg>
    </div>
  );
}
