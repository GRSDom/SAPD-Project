/** The IndexedDB database of a player's progress: one per account, so two players sharing a device never mix their facts. */
export const progressStoreName = (playerId: string): string => `sapd-progress-${playerId}`;
