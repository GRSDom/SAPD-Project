import { useCallback, useEffect, useState } from "react";

const formatDate = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", year: "numeric" });
const SHOWN_MS = 2400;

export interface StampMarkState {
  readonly name: string;
  readonly date: string;
}

/** The stamp pressed on screen after a successful stamp, cleared after a moment. */
export function useStampMark(): [StampMarkState | undefined, (placeName: string) => void] {
  const [mark, setMark] = useState<StampMarkState>();

  useEffect(() => {
    if (!mark) return;
    const t = setTimeout(() => setMark(undefined), SHOWN_MS);
    return () => clearTimeout(t);
  }, [mark]);

  const show = useCallback((name: string) => setMark({ name, date: formatDate.format(new Date()) }), []);
  return [mark, show];
}
