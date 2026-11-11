import { useEffect, useState } from "react";
import { TABS, type Tab } from "../ui/TabBar";
import { readFlag, writeFlag } from "./deviceFlags";

/** The open tab, remembered per player on this device so a reload returns to the same section. */
export function usePersistedTab(playerId: string): [Tab, (tab: Tab) => void] {
  const key = `sapd_current_tab_${playerId}`;
  const [tab, setTab] = useState<Tab>(() => {
    const saved = readFlag(key);
    return TABS.find((t) => t.id === saved)?.id ?? "map";
  });

  useEffect(() => writeFlag(key, tab), [key, tab]);

  return [tab, setTab];
}
