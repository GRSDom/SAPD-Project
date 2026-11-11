/**
 * Small per-device display flags (tutorial seen, reward shown, last tab). They are conveniences,
 * not game state: if the browser blocks storage the app works the same, it just forgets them.
 */
export function readFlag(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeFlag(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage blocked: the flag is simply not remembered
  }
}
