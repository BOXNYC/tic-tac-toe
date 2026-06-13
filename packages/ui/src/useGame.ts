import { useEffect, useState } from "react";
import { playComputerTurn, processGame, slipFor } from "@ttt/engine";
import type { Board, DifficultyId, GameState, Player } from "@ttt/engine";

export interface GameApi {
  board: Board;
  state: GameState;
  place: (i: number) => void;
  human: Player;
  computer: Player;
  setComputer: (p: Player) => void;
  difficultyId: DifficultyId;
  setDifficultyId: (d: DifficultyId) => void;
  reset: () => void;
  thinking: boolean;
}

const emptyBoard = (): Board => Array(9).fill(null);

export function useGame(): GameApi {
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [computer, setComputerState] = useState<Player>("O");
  const [difficultyId, setDifficultyIdState] = useState<DifficultyId>("medium");

  const state = processGame({ board });
  const human: Player = computer === "X" ? "O" : "X";
  const slip = slipFor(difficultyId);
  const thinking = state.status === "in_progress" && state.nextPlayer === computer;

  useEffect(() => {
    const s = processGame({ board });
    if (s.status === "in_progress" && s.nextPlayer === computer) {
      const t = setTimeout(() => {
        const game = { board: [...board] };
        const played = playComputerTurn(game, computer, slip);
        if (played) setBoard(game.board);
      }, 1000);
      return () => clearTimeout(t);
    }
  }, [board, computer, slip]);

  function place(i: number) {
    const s = processGame({ board });
    if (s.status !== "in_progress" || s.nextPlayer !== human || board[i]) return;
    const next = [...board];
    next[i] = human;
    setBoard(next);
  }

  const reset = () => setBoard(emptyBoard());

  // Changing sides or difficulty restarts the game.
  const setComputer = (p: Player) => {
    setComputerState(p);
    setBoard(emptyBoard());
  };

  const setDifficultyId = (d: DifficultyId) => {
    setDifficultyIdState(d);
    setBoard(emptyBoard());
  };

  return {
    board,
    state,
    place,
    human,
    computer,
    setComputer,
    difficultyId,
    setDifficultyId,
    reset,
    thinking,
  };
}
