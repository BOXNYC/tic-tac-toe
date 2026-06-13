import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { processGame, playComputerTurn, WINNING_LINES } from "../dist/index.js";

const empty = () => Array(9).fill(null);

const boardWith = (entries) => {
  const b = empty();
  for (const [i, p] of entries) b[i] = p;
  return b;
};

describe("processGame", () => {
  test("detects every winning line for both players", () => {
    for (const line of WINNING_LINES) {
      for (const player of ["X", "O"]) {
        const other = player === "X" ? "O" : "X";
        const b = boardWith(line.map((i) => [i, player]));
        // pad with opponent marks off-line so move counts stay plausible
        const off = b.map((c, i) => (c === null ? i : -1)).filter((i) => i !== -1);
        b[off[0]] = other;
        if (player === "O") b[off[1]] = other;
        const s = processGame({ board: b });
        assert.equal(s.status, "win", `line ${line} for ${player}`);
        assert.equal(s.winner, player);
        assert.deepEqual(s.line, [...line]);
      }
    }
  });

  test("detects a draw on a full board with no winner", () => {
    // X O X / X O O / O X X
    const b = ["X", "O", "X", "X", "O", "O", "O", "X", "X"];
    assert.deepEqual(processGame({ board: b }), { status: "draw" });
  });

  test("nextPlayer alternates starting with X", () => {
    let b = empty();
    let s = processGame({ board: b });
    assert.deepEqual(s, { status: "in_progress", nextPlayer: "X" });

    b = boardWith([[0, "X"]]);
    s = processGame({ board: b });
    assert.equal(s.nextPlayer, "O");

    b = boardWith([[0, "X"], [4, "O"]]);
    s = processGame({ board: b });
    assert.equal(s.nextPlayer, "X");
  });

  test("throws on a malformed board", () => {
    assert.throws(() => processGame({ board: Array(8).fill(null) }));
  });
});

describe("playComputerTurn", () => {
  test("returns false when it is not the computer's turn", () => {
    const game = { board: empty() }; // X to move
    assert.equal(playComputerTurn(game, "O"), false);
    assert.deepEqual(game.board, empty());
  });

  test("returns false when the game is over", () => {
    const game = { board: boardWith([[0, "X"], [1, "X"], [2, "X"], [3, "O"], [4, "O"]]) };
    assert.equal(playComputerTurn(game, "O"), false);
  });

  test("plays exactly one mark for the computer on its turn", () => {
    const game = { board: boardWith([[0, "X"]]) };
    assert.equal(playComputerTurn(game, "O"), true);
    assert.equal(game.board.filter((c) => c === "O").length, 1);
    assert.equal(game.board.filter((c) => c === "X").length, 1);
  });

  test("takes an immediate win when available", () => {
    // O can win at 5; X threatens nothing decisive this turn.
    const game = { board: boardWith([[0, "X"], [3, "O"], [1, "X"], [4, "O"], [8, "X"]]) };
    assert.equal(playComputerTurn(game, "O"), true);
    assert.equal(game.board[5], "O");
  });

  test("blocks an immediate loss", () => {
    // X threatens 0,1,_ → O must block at 2 (O has no win of its own).
    const game = { board: boardWith([[0, "X"], [4, "O"], [1, "X"]]) };
    assert.equal(playComputerTurn(game, "O"), true);
    assert.equal(game.board[2], "O");
  });

  test("takes an immediate win even when slipping", () => {
    // O can win at 5; slipChance 1 forces the random branch every turn.
    const board = boardWith([[0, "X"], [3, "O"], [1, "X"], [4, "O"], [8, "X"]]);
    for (let run = 0; run < 50; run++) {
      const game = { board: [...board] };
      assert.equal(playComputerTurn(game, "O", 1), true);
      assert.equal(game.board[5], "O");
    }
  });
});

describe("slipChance 0 never loses", () => {
  // Exhaustively sweep every legal opponent line of play; the optimal
  // computer must end every game in a win or a draw.
  function sweep(board, computer, opponent) {
    const s = processGame({ board });
    if (s.status === "win") {
      assert.notEqual(s.winner, opponent, `computer lost: ${board.join(",")}`);
      return;
    }
    if (s.status === "draw") return;

    if (s.nextPlayer === computer) {
      const game = { board: [...board] };
      assert.equal(playComputerTurn(game, computer, 0), true);
      sweep(game.board, computer, opponent);
    } else {
      for (let i = 0; i < 9; i++) {
        if (board[i] !== null) continue;
        const next = [...board];
        next[i] = opponent;
        sweep(next, computer, opponent);
      }
    }
  }

  test("computer as O never loses against any X line", () => {
    sweep(empty(), "O", "X");
  });

  test("computer as X never loses against any O line", () => {
    sweep(empty(), "X", "O");
  });
});
