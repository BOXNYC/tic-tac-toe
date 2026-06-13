import type { Difficulty } from "./types.js";

export const WINNING_LINES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

// Difficulty is a single knob: the slip percentage fed to playComputerTurn.
export const DIFFICULTIES: readonly Difficulty[] = [
  { id: "easy", label: "Easy", slip: 0.55 },
  { id: "medium", label: "Medium", slip: 0.3 },
  { id: "difficult", label: "Difficult", slip: 0.1 },
  { id: "impossible", label: "Impossible", slip: 0 },
];

export const slipFor = (id: Difficulty["id"]): number =>
  DIFFICULTIES.find((d) => d.id === id)?.slip ?? 0;
