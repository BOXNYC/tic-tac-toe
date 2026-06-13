# 3D Tic-Tac-Toe

A tic-tac-toe game rendered in 3D - chrome pieces dropping onto a leather-and-stone board inside an HDRI-lit scene - built as an npm-workspaces monorepo with [Expo](https://expo.dev) and [react-three-fiber](https://docs.pmnd.rs/react-three-fiber). One codebase runs on **iOS, Android, and the web**.

```
packages/engine   @ttt/engine - game rules + minimax AI (pure TS, zero deps)
packages/ui       @ttt/ui    - shared React: state hook, 3D scene, HUD
apps/mobile       Expo shell - ~15 lines: injects the native GL canvas + assets
```

## How I built it

The project was built **engine-first, spec-second, agent-third**:

1. **Wrote the engine functions before any app existed.** Three pure functions over a plain 9-cell array - `processGame` (derives win/draw/next-player from a board), `bestMove` (minimax), and `playComputerTurn` (plays one computer move, with difficulty modeled as a single "slip chance" of playing randomly instead of optimally). No React, no rendering, no platform APIs - just data in, data out, so the rules could be reasoned about (and later tested) in isolation.

2. **Scaffolded the Expo app by hand.** Ran `create-expo-app` to generate the mobile shell, then confirmed it booted on device before any agent touched the repo. Keeping this step human-controlled meant the agent would always be layering onto a known-good foundation rather than generating boilerplate it couldn't verify ran.

3. **Wrote [AGENTS.md](https://github.com/BOXNYC/tic-tac-toe/blob/main/AGENTS.md) as the project spec, added it to project root.** It contains those engine functions verbatim, plus the architecture contract: a monorepo where `@ttt/engine` stays dependency-free, all reusable React lives in `@ttt/ui`, and each app is a thin shell that injects only its platform-specific pieces (the GL canvas, bundled asset URIs). The spec encodes the rules an agent must not break - e.g. the scene never imports a Canvas, the HUD uses only React Native primitives, peer dependencies keep one copy of React/three.

4. **Told Claude Code to build it,** with [AGENTS.md](https://github.com/BOXNYC/tic-tac-toe/blob/main/AGENTS.md) complete (after many edits) as Claud's loaded context. The agent scaffolded the workspace around the existing Expo app, implemented the packages to spec, wrote the engine's test suite, then iterated feature by feature from short prompts: orbit controls with an intro fly-in, drop-and-bounce piece physics, PBR materials (leather, stone, chrome), a visible blurred HDRI skybox, shadows, the win animation, and the settings HUD.

All textures/HDRIs are CC0 from [Poly Haven](https://polyhaven.com), bundled locally in `apps/mobile/assets/textures/` - nothing loads from the network, so development works fully offline.

## Running it (macOS)

Prerequisites: Node 18+ and npm.

```bash
# from the repo root
npm install        # installs all workspaces
npm run build      # compiles @ttt/engine then @ttt/ui to dist/
npm start          # starts the Expo dev server
```

With the dev server running:

- **Web** - press `w` (or run `npm run web` instead of `npm start`). Your browser opens the game; nothing else to install.
- **iPhone via Expo Go** - install the [Expo Go](https://expo.dev/go) app on your device and scan the QR code from the terminal (same Wi-Fi network).

> **Note:** Do not test in the iOS or Android simulator. The Simulator's OpenGL emulation does not run `expo-gl` reliably - the 3D view may freeze on the first frame. Use the web target or a physical device with Expo Go instead.

If you edit the shared packages, rebuild them (`npm run build`) or keep watchers running (`npm run dev --workspace @ttt/engine`, `npm run dev --workspace @ttt/ui`) and the app hot-reloads.

## Tests

```bash
npm test           # engine suite via node --test, ~½ second
```

The suite covers every winning line for both players, draw detection, turn alternation, off-turn rejection, win-taking on slips - and an exhaustive sweep proving the AI at `slipChance: 0` never loses against *any* sequence of opponent moves, for either side.

## How to play

Tap a cell to place your mark. Drag anywhere to orbit the camera. The ⚙️ button opens difficulty (slip % per move) and side selection; "New game" resets. Win, and your three pieces lift off the board and tumble.

## Original prompt to build Tic-tac-toe Engine core functions

> "Write three TypeScript functions for a tic-tac-toe game Engined: winningMove (returns the index of an immediately winning move or null), bestMove (minimax to find the optimal move), and playComputerTurn (combines the two with a slipChance param - on a slip play random, but never miss a winning move)."

Note: Overtime, all functions have be completely re-writen and type-safe using shared types inside the engine package.

## Prompt to build spec ([AGENTS.md](https://github.com/BOXNYC/tic-tac-toe/blob/main/AGENTS.md))

> "I'm going to build an iOS app centered around these engine functions ( in context )...
> Create a [AGENTS.md](https://github.com/BOXNYC/tic-tac-toe/blob/main/AGENTS.md) file that explains a React Native Expo app that can be set contextualized for Claude Code to build on my local machine. Notes:
>
> - I will run the initial React Native Expo setup, Claude Code will build off the boilerplate.
> - Don't include the React demo
> - For the UI/UX, we will be rendering in 3D using `react-three-fiber` + `expo-gl`
>- Put these game engine functions inside their own package for all apps to import and use."
>- Put all custom React Components inside their own package for all apps to import and use."
