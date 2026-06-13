# Tic-Tac-Toe — Project Memory

A 3D tic-tac-toe game built as a monorepo. Two shared packages hold everything
reusable: `@ttt/engine` (game logic) and `@ttt/ui` (the React hook, 3D scene, and
HUD). Each app is a thin shell that mounts the shared UI and supplies one
platform-specific piece — the GL canvas host. The first app is a React Native
(Expo) target that runs on **both iOS and Android from one codebase**, rendering
the board in 3D with `react-three-fiber` + `expo-gl`. A web app (or any future
front-end) reuses the same two packages with near-zero duplicated React.

## Ownership: what exists vs. what to build

- **I have already run the Expo setup.** Do **not** scaffold a new
  Expo app, re-run `create-expo-app`, or overwrite the boilerplate. Build on top
  of what's there.
- **You (Claude Code) build everything else:** the two shared packages
  (`@ttt/engine`, `@ttt/ui`), the workspace wiring, and the thin app shell.
- **No React lives in an app that could live in `@ttt/ui` instead.** An app
  should only contain its canvas host + a few lines mounting `<GameScreen>`. If
  you're tempted to write a component, hook, or scene file inside `apps/*`, it
  belongs in `@ttt/ui` so the next app gets it for free.

## Monorepo layout

This is an npm-workspaces monorepo. Target structure:

```
tic-tac-toe/
├── AGENTS.md                 # This file
├── CLAUDE.md                 # "@AGENTS.md"
├── package.json              # workspaces root
├── packages/
│   ├── engine/               # @ttt/engine — pure TS, zero runtime deps
│   │   ├── src/
│   │   │   ├── types.ts
│   │   │   ├── constants.ts
│   │   │   ├── processGame.ts
│   │   │   ├── ai.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── ui/                   # @ttt/ui — shared React: hook + 3D scene + HUD
│       ├── src/
│       │   ├── useGame.ts    # state hook over the engine
│       │   ├── scene/        # r3f scene graph (renderer-agnostic)
│       │   │   ├── Scene.tsx ├── Board.tsx ├── Cell.tsx
│       │   │   ├── Mark.tsx  └── WinLine.tsx
│       │   ├── hud/          # HUD built from react-native primitives
│       │   │   ├── Hud.tsx ├── StatusBar.tsx ├── DifficultyPicker.tsx
│       │   │   ├── SideToggle.tsx └── ResetButton.tsx
│       │   ├── GameScreen.tsx  # composes Canvas(injected) + Scene + Hud
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
└── apps/
    ├── mobile/               # Expo app I scaffolded (iOS + Android)
    │   ├── metro.config.js   # monorepo-aware (see below)
    │   └── App.tsx | app/index.tsx   # ~5 lines: inject native Canvas
    └── web/                  # OPTIONAL future app — same packages, web Canvas
```

Root `package.json`:

```json
{
  "name": "tic-tac-toe",
  "private": true,
  "workspaces": ["apps/*", "packages/*"]
}
```

---

## Package: `@ttt/engine`

Platform-agnostic core. **Hard rule: this package must never import React, React
Native, `expo-*`, `three`, the DOM, or any platform API.** It is pure functions
over plain data so every app can reuse it. Keep it zero-dependency.

The board is a flat 9-cell array, row-major, indices `0..8`. `processGame` is
pure (read-only). `playComputerTurn` **mutates** `game.board` in place and returns
a boolean — `true` if it played, `false` if it wasn't its turn. Callers that need
immutability (e.g. React state) should pass a copy and commit the result.

### `src/types.ts`

```ts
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
```

### `src/constants.ts`

```ts
import type { Difficulty } from "./types";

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
```

### `src/processGame.ts`

```ts
import type { Cell, Game, GameState, Player } from "./types";
import { WINNING_LINES } from "./constants";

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
```

### `src/ai.ts`

The computer always uses minimax (optimal). Difficulty is modeled purely as a
**slip chance**: on each turn it rolls against `slipChance`; on a slip it plays a
random legal move, otherwise the optimal one. Even on a slip, an immediately
winning move is always taken — slips cost blocks and positioning, never a win
already on the board. `slipChance: 0` = unbeatable.

```ts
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
```

### `src/index.ts`

```ts
export * from "./types";
export * from "./constants";
export { processGame } from "./processGame";
export { playComputerTurn } from "./ai";
```

### `packages/engine/package.json`

The package ships **compiled JS + types**. Metro does not transpile workspace
packages that resolve through `node_modules`, so do not point `main` at raw `.ts`.

```json
{
  "name": "@ttt/engine",
  "version": "0.0.0",
  "private": true,
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsc -p tsconfig.json --watch",
    "test": "node --test"
  },
  "devDependencies": { "typescript": "^5" }
}
```

`tsconfig.json` should emit to `dist/` with `declaration: true`, `strict: true`,
`module: "ESNext"`, `target: "ES2020"`, `moduleResolution: "Bundler"`.

**Always `npm run build` in the engine (or run `npm run dev` in a watcher)
before/while running the app**, otherwise `dist/` is stale or missing.

### Tests

Add unit tests for the engine using `node --test` (no framework needed). Cover at
minimum: row/column/diagonal wins, draw detection, `nextPlayer` alternation,
`playComputerTurn` returning `false` off-turn, and that `slipChance: 0` never
loses across a sweep of opponent lines.

---

## Package: `@ttt/ui`

The shared React layer — **all** reusable front-end code lives here so every app
is a thin shell. Depends on `@ttt/engine`. Like the engine, it ships **compiled
JS + types** (`dist/`) so any bundler can consume it.

Three rules keep it portable across native and web:

1. **`react`, `react-native`, `three`, and `@react-three/fiber` are
   `peerDependencies`, never `dependencies`.** The app owns the single installed
   copy. Two copies of React or three.js will break hooks and the r3f reconciler.
2. **The scene is renderer-agnostic.** Files in `scene/` use only three.js
   primitives via r3f JSX (`<mesh>`, `<torusGeometry>`, …). They must **not**
   import a `Canvas` or anything from `@react-three/fiber/native`. The same scene
   renders under the native Canvas and the web Canvas.
3. **The HUD uses only React Native primitives** (`View`, `Text`, `Pressable`).
   On web these render through `react-native-web`, so one HUD serves every target.

### `src/useGame.ts`

The single owner of game state — pure React + engine, no platform APIs. Returns a
typed `GameApi` (`board`, `state`, `place(i)`, `computer`, `setComputer`,
`difficultyId`, `setDifficultyId`, `reset`, `thinking`). Pass a **copy** into
`playComputerTurn` so React state stays immutable:

```ts
const [board, setBoard] = useState<Board>(Array(9).fill(null));
const [computer, setComputer] = useState<Player>("O");
const [difficultyId, setDifficultyId] = useState<DifficultyId>("medium");

const state = processGame({ board });
const human: Player = computer === "X" ? "O" : "X";
const slip = slipFor(difficultyId);

useEffect(() => {                                  // computer answers on its turn
  const s = processGame({ board });
  if (s.status === "in_progress" && s.nextPlayer === computer) {
    const t = setTimeout(() => {
      const game = { board: [...board] };          // copy, then commit
      if (playComputerTurn(game, computer, slip)) setBoard(game.board);
    }, 500);
    return () => clearTimeout(t);
  }
}, [board, computer, slip]);

function place(i: number) {                         // human move
  const s = processGame({ board });
  if (s.status !== "in_progress" || s.nextPlayer !== human || board[i]) return;
  const next = [...board];
  next[i] = human;
  setBoard(next);
}
```

Changing `computer` or difficulty resets the board.

### `src/scene/` (renderer-agnostic 3D)

- **Board**: a flat slab plus grid lines, or nine raised tiles on the XZ plane.
  Map index `i` → position `x = (i % 3) - 1`, `z = Math.floor(i / 3) - 1`.
- **Cell**: a hit-test mesh per slot with `onPointerDown` (r3f's raycaster handles
  touch) → `place(i)`. Disable when filled or it isn't the human's turn.
- **Mark**: `O` = `torusGeometry`; `X` = two thin crossed `boxGeometry` bars at
  ±45°. Distinct colors. Scale 0→1 on appear (`@react-spring/three` or a `useFrame`
  lerp).
- **WinLine**: when `state.status === "win"`, highlight the three `state.line`
  cells and/or draw a bar through them.
- **Scene.tsx**: composes the above plus an ambient + directional light. It takes
  the `GameApi` as props. Lights and meshes only — **no Canvas, no camera host.**

### `src/hud/` (chrome, over the Canvas)

React Native primitives only. `Hud.tsx` composes: a `StatusBar` (turn / "Thinking…"
/ result), a `DifficultyPicker` driven by `DIFFICULTIES` (each `label` + slip %,
e.g. `0% = perfect play`), a `SideToggle` (computer plays X or O), and a
`ResetButton`. All driven by the `GameApi` props.

### `src/GameScreen.tsx` (the seam)

The one place native and web differ is the **GL canvas host**. Instead of splitting
files, each app injects its `Canvas` as a prop; everything inside is shared:

```tsx
import type { ComponentType, ReactNode } from "react";
import { View } from "react-native";
import { useGame } from "./useGame";
import { Scene } from "./scene/Scene";
import { Hud } from "./hud/Hud";

// Loose bridge type — the native and web Canvas accept the same props we use.
type CanvasComponent = ComponentType<{ children: ReactNode; camera?: unknown; style?: unknown }>;

export function GameScreen({ Canvas }: { Canvas: CanvasComponent }) {
  const game = useGame();
  return (
    <View style={{ flex: 1 }}>
      <Canvas camera={{ position: [0, 4, 5], fov: 50 }} style={{ flex: 1 }}>
        <Scene {...game} />
      </Canvas>
      <Hud {...game} />
    </View>
  );
}
```

### `src/index.ts`

```ts
export { GameScreen } from "./GameScreen";
export { useGame } from "./useGame";
export type { GameApi } from "./useGame";
// scene/hud subcomponents may stay internal unless an app needs to recompose them
```

### `packages/ui/package.json`

```json
{
  "name": "@ttt/ui",
  "version": "0.0.0",
  "private": true,
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsc -p tsconfig.json --watch"
  },
  "dependencies": { "@ttt/engine": "*" },
  "peerDependencies": {
    "react": "*",
    "react-native": "*",
    "three": "*",
    "@react-three/fiber": "*"
  },
  "devDependencies": {
    "typescript": "^5",
    "@types/react": "*",
    "@types/three": "*"
  }
}
```

`tsconfig.json`: `jsx: "react-jsx"`, emit to `dist/` with `declaration: true`,
`moduleResolution: "Bundler"`, and `skipLibCheck: true` (avoids friction between
RN and DOM lib types). Build the engine first, then ui, then the app.

---

## App: `apps/mobile` (Expo, iOS + Android)

This app is intentionally tiny: install deps, wire Metro, and mount `<GameScreen>`
with the **native** Canvas.

### Dependencies

Use `npx expo install` for native libs (versions match the SDK); `npm install` for
pure JS. Do **not** hand-pin versions.

```bash
# from apps/mobile
npx expo install expo-gl
npm install three @react-three/fiber @ttt/engine @ttt/ui
npm install -D @types/three
npm install @react-spring/three        # optional: pop-in / win animations
```

### Monorepo Metro config (required)

`apps/mobile/metro.config.js` must watch the workspace root and resolve from both
`node_modules` folders, per Expo's monorepo guidance:

```js
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

module.exports = config;
```

### The whole app entry

```tsx
import { Canvas } from "@react-three/fiber/native";  // native GL host (expo-gl)
import { GameScreen } from "@ttt/ui";

export default function App() {
  return <GameScreen Canvas={Canvas} />;
}
```

(If your scaffold uses expo-router, put the same body in `app/index.tsx` instead.)

---

## Adding a web (or any other) app

This is the payoff of `@ttt/ui`: a web app is the same four-line shell with a
different Canvas import.

```tsx
// apps/web entry
import { Canvas } from "@react-three/fiber";          // web GL host (DOM canvas)
import { GameScreen } from "@ttt/ui";

export default function App() {
  return <GameScreen Canvas={Canvas} />;
}
```

The only web-specific setup is making React Native primitives run in the browser:

- **Easiest path — Expo's own web target.** `npx expo start --web` already wires
  up `react-native-web`. The existing `apps/mobile` runs in the browser as-is, so
  you may not need a separate web app at all.
- **A standalone web app (Vite / Next).** Add `react-native-web`, alias
  `react-native` → `react-native-web` in the bundler, and ensure the bundler
  transpiles `@ttt/ui` (and any untranspiled RN deps). `three` and
  `@react-three/fiber` work in the browser without aliasing.

Either way, `@ttt/engine`, `@ttt/ui`, `useGame`, the scene, and the HUD are
**not** duplicated — only the ~4-line Canvas shell differs per app.

---

## Conventions

- **TypeScript strict** everywhere; no `any` in committed code.
- `@ttt/engine` stays pure and dependency-free.
- `@ttt/ui` keeps `react`, `react-native`, `three`, `@react-three/fiber` as
  **peer** deps; `scene/` never imports a Canvas; `hud/` uses only RN primitives.
- `@react-three/fiber/native` is imported **only** in the app shell, nowhere else.
- Import packages by name (`@ttt/engine`, `@ttt/ui`), never by deep relative path
  across package boundaries.
- Keep modules small and named after their export. Prefer primitives over imported
  3D assets (the native asset pipeline adds friction).

## Commands

```bash
# install everything from the repo root
npm install

# build shared packages (engine first, then ui); or run watchers in spare terminals
npm run build --workspace @ttt/engine
npm run build --workspace @ttt/ui
npm run dev   --workspace @ttt/engine    # watch mode
npm run dev   --workspace @ttt/ui        # watch mode

# run the app (from apps/mobile)
npx expo start            # press i for iOS, a for Android, w for web
npx expo run:ios          # native build when you add custom native code

# engine tests
npm test --workspace @ttt/engine
```
