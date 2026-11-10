import { useEffect, useId, useRef, useState } from "react";

interface Props {
  readonly text: string;
  readonly characterName?: string;
  readonly characterImage?: string;
  /** Next line, or the end of the story on the last one. */
  readonly onClose: () => void;
  /** Leave the whole story now (the tutorial); without it there is no "Salta" button. */
  readonly onSkip?: () => void;
  /** Label of the main button once the text is shown, for example "Inizia a giocare" on the last line. */
  readonly nextLabel?: string;
  /** Position in a multi-step story, read out and shown as "2 di 5". */
  readonly step?: { readonly index: number; readonly total: number };
}

const prefersLessMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A character speaks to the player (tutorial, rewards). It is a real dialog: the text is typed out
 * (or shown at once when the device asks for less motion), "Avanti" and "Salta" are buttons that the
 * keyboard reaches and the focus stays inside; Escape skips. Screen readers get the whole line at
 * once instead of the letters being typed.
 */
export function StoryDialog({ text, characterName = "Sindaco Pitta", characterImage, onClose, onSkip, nextLabel = "Avanti", step }: Props) {
  const [shown, setShown] = useState(() => (prefersLessMotion() ? text.length : 0));
  const typing = shown < text.length;
  const dialog = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();

  useEffect(() => {
    if (prefersLessMotion()) {
      setShown(text.length);
      return;
    }
    setShown(0);
    const timer = setInterval(() => setShown((n) => (n >= text.length ? n : n + 1)), 30);
    return () => clearInterval(timer);
  }, [text]);

  useEffect(() => {
    next.current?.focus();
  }, [text]);

  const advance = () => (typing ? setShown(text.length) : onClose());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        (onSkip ?? onClose)();
        return;
      }
      if (e.key !== "Tab" || !dialog.current) return;
      // Keep the focus inside the dialog.
      const buttons = [...dialog.current.querySelectorAll<HTMLButtonElement>("button")];
      const first = buttons[0];
      const last = buttons.at(-1);
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSkip, onClose]);

  return (
    <div ref={dialog} className="story-overlay" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={textId} onClick={advance}>
      <div className="story-container">
        {characterImage && (
          <div className="story-character-wrapper-right" aria-hidden="true">
            <img src={characterImage} alt="" className="story-character__img-large" />
          </div>
        )}

        <div className="story-dialog-box">
          <div className="story-dialog-header">
            <div className="story-dialog-meta">
              {step && (
                <span className="story-dialog-step">
                  {step.index} di {step.total}
                </span>
              )}
              <span id={titleId} className="story-dialog-name">
                {characterName}
              </span>
            </div>
          </div>
          <p id={textId} className="sr-only">
            {text}
          </p>
          <p className="story-dialog-text" aria-hidden="true">
            {text.slice(0, shown)}
          </p>
          <div className="story-dialog-actions">
            {onSkip && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  onSkip();
                }}
              >
                Salta
              </button>
            )}
            <button
              ref={next}
              type="button"
              className="btn"
              onClick={(e) => {
                e.stopPropagation();
                advance();
              }}
            >
              {typing ? "Mostra tutto" : nextLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
