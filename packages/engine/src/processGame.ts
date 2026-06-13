import type { Cell, Game, GameState, Player } from "./types.js";
import { WINNING_LINES } from "./constants.js";

export function processGame(game: Game): GameState {
  const { board } = game;
  if (board.length !== 9) {
    throw new Error(`Board must have 9 cells, got ${board.length}`);
  }

  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { status: "win", winner: board[a] as Player, line: line as [number, number, number] };
    }
  }

  if (board.every((cell: Cell) => cell !== null)) {
    return { status: "draw" };
  }

  const xCount = board.filter((c) => c === "X").length;
  const oCount = board.filter((c) => c === "O").length;
  return { status: "in_progress", nextPlayer: xCount <= oCount ? "X" : "O" };
}
