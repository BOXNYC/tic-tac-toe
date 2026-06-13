export type Player = "X" | "O";
export type Cell = Player | null;
export type Board = Cell[]; // length 9, row-major (0..8)

export interface Game {
  board: Board;
}

export type GameState =
  | { status: "win"; winner: Player; line: [number, number, number] }
  | { status: "draw" }
  | { status: "in_progress"; nextPlayer: Player };

export type DifficultyId = "easy" | "medium" | "difficult" | "impossible";

export interface Difficulty {
  id: DifficultyId;
  label: string;
  /** Probability 0..1 that the computer plays a random move instead of optimal. */
  slip: number;
}
