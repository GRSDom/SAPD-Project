/** A multiple-choice question about a place. */
export interface Question {
  readonly id: string;
  readonly text: string;
  readonly options: readonly string[];
  /** Index of the correct option. */
  readonly answer: number;
  readonly explanation: string;
}

/** Credit for a photo: the licence decides what has to be shown next to it. */
export interface PhotoCredit {
  /** Path relative to the app root, for example `photos/cattedrale.webp`. */
  readonly file: string;
  readonly alt: string;
  readonly author: string;
  readonly licence: string;
  readonly licenceUrl?: string;
  readonly sourceUrl: string;
}

/** What a player reads and answers at a place. */
export interface PoiContent {
  readonly poiId: string;
  readonly subtitle: string;
  readonly story: string;
  readonly quiz: readonly Question[];
  readonly photo?: PhotoCredit;
  /**
   * `false` until a team member has checked every statement against its source; the
   * interface says so to the player while it is false.
   */
  readonly verified: boolean;
}
