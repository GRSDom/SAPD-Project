import { useEffect, useState } from "react";

interface LoadingScreenProps {
  readonly isLoading?: boolean;
  readonly message?: string;
  /** Covers the whole app; otherwise it fills its positioned parent (the leaderboard while it loads). */
  readonly fullScreen?: boolean;
}

/** Shown only when the wait is longer than this, so a fast load does not flash. */
const DELAY_MS = 300;

/** A wait the player should notice: the ink ring of a stamp, turning, with what is happening. */
export function LoadingScreen({ isLoading = false, message = "Caricamento in corso…", fullScreen = true }: LoadingScreenProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShow(false);
      return;
    }
    const timeout = setTimeout(() => setShow(true), DELAY_MS);
    return () => clearTimeout(timeout);
  }, [isLoading]);

  if (!show) return null;

  return (
    <div className={`loader ${fullScreen ? "loader--full" : ""}`} role="status" aria-live="polite">
      <span className="loader__ring" aria-hidden="true" />
      <p className="loader__message">{message}</p>
    </div>
  );
}
