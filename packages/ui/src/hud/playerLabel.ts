import type { Player } from "@ttt/engine";

/** Display glyphs for players — the engine keeps "X"/"O", the UI shows "×"/"○". */
export const playerLabel = (p: Player): string => (p === "X" ? "×" : "○");
