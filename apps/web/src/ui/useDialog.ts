import { useEffect, useState, type RefObject } from "react";

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard behaviour of a modal dialog: focus moves into it when it opens, Tab stays inside it,
 * Escape closes it, and the focus goes back where it was when it closes (WCAG 2.4.3).
 */
export function useDialog(panel: RefObject<HTMLElement | null>, onClose: () => void): void {
  // Read during the first render, before the commit: opening the dialog may hide what had the focus
  // (the map sheet hides while a dialog is open), and the browser then moves the focus to the body.
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : undefined));

  useEffect(() => {
    panel.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [panel, opener]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const root = panel.current;
      if (e.key !== "Tab" || !root) return;
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items.at(-1);
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !root.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, onClose]);
}
