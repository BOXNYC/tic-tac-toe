import type { Board, Game, Player } from "./types.js";
import { processGame } from "./processGame.js";

const pickRandom = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function bestMove(board: Board, computer: Player): number {
  const opponent: Player = computer === "X" ? "O" : "X";

  const minimax = (b: Board, current: Player, depth: number): number => {
    const s = processGame({ board: b });
    if (s.status === "win") return s.winner === computer ? 10 - depth : depth - 10;
    if (s.status === "draw") return 0;

    const empties = b.map((c, i) => (c === null ? i : -1)).filter((i) => i !== -1);
    const scores = empties.map((i) => {
      const next = [...b];
      next[i] = current;
      return minimax(next, current === "X" ? "O" : "X", depth + 1);
    });
    return current === computer ? Math.max(...scores) : Math.min(...scores);
  };

  const empties = board.map((c, i) => (c === null ? i : -1)).filter((i) => i !== -1);
  let best = -Infinity;
  let bestMoves: number[] = [];
  for (const i of empties) {
    const next = [...board];
    next[i] = computer;
    const value = minimax(next, opponent, 1);
    if (value > best) { best = value; bestMoves = [i]; }
    else if (value === best) bestMoves.push(i);
  }
  return pickRandom(bestMoves);
}

function winningMove(board: Board, computer: Player): number | null {
  const empties = board.map((c, i) => (c === null ? i : -1)).filter((i) => i !== -1);
  for (const i of empties) {
    const next = [...board];
    next[i] = computer;
    const s = processGame({ board: next });
    if (s.status === "win" && s.winner === computer) return i;
  }
  return null;
}

/**
 * Plays one move for `computer`, mutating `game.board`.
 * @param slipChance 0..1 — chance of a random move instead of the optimal one.
 * Even on a slip, an immediately winning move is always taken.
 * @returns true if a move was played, false if it wasn't the computer's turn.
 */
export function playComputerTurn(game: Game, computer: Player, slipChance = 0): boolean {
  const state = processGame(game);
  if (state.status !== "in_progress" || state.nextPlayer !== computer) {
    return false;
  }
  const board = game.board;
  const empties = board.map((c, i) => (c === null ? i : -1)).filter((i) => i !== -1);

  const move =
    Math.random() < slipChance
      ? winningMove(board, computer) ?? pickRandom(empties)
      : bestMove(board, computer);

  board[move] = computer;
  return true;
}
