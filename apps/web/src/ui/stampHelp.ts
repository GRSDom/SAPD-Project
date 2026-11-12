/** What the player needs to know about stamping a place now. */
export interface StampConditions {
  readonly canStamp: boolean;
  /** The GPS lost the signal after the last fix. */
  readonly signalLost: boolean;
  /** The fix is too vague to stamp (or the signal was lost). */
  readonly uncertain: boolean;
  readonly accuracyMeters?: number | undefined;
  /** Distance to the place, from the last fix. */
  readonly meters: number | undefined;
  readonly radiusMeters: number;
}

/**
 * Why the stamp button is on or off, in one sentence. The map sheet and the monument sheet say the
 * same thing: the sheet used to offer the stamp from the geofence watcher (which keeps the player
 * "inside" up to 15 m past the circle, ADR 0003) while the stamp itself needs the circle and a
 * precise fix, so the button could do nothing without a word.
 */
export function stampHelp({ canStamp, signalLost, uncertain, accuracyMeters, meters, radiusMeters }: StampConditions): string {
  if (canStamp) return "Sei dentro il cerchio: puoi timbrare il luogo.";
  if (signalLost) return "Il GPS ha perso il segnale: aspetta che torni per timbrare.";
  if (uncertain)
    return `La posizione è troppo incerta${accuracyMeters !== undefined ? ` (±${Math.round(accuracyMeters)} m)` : ""}: aspetta un segnale migliore.`;
  return `Per timbrare devi essere dentro il cerchio di ${radiusMeters} m${meters !== undefined ? `: ora sei a ${Math.round(meters)} m` : ""}.`;
}
