export type Tab = "map" | "passport" | "leaderboard" | "profile";

export const TABS: readonly { readonly id: Tab; readonly label: string }[] = [
  { id: "map", label: "Mappa" },
  { id: "passport", label: "Passaporto" },
  { id: "leaderboard", label: "Classifica" },
  { id: "profile", label: "Profilo" },
];

export function TabBar({ tab, onChange }: { readonly tab: Tab; readonly onChange: (t: Tab) => void }) {
  return (
    <nav className="tabs" aria-label="Sezioni">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={t.id === tab ? "tab tab--on" : "tab"}
          aria-current={t.id === tab ? "page" : undefined}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
