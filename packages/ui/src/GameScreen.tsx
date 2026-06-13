import type { ComponentType, ReactNode } from "react";
import { Platform, View } from "react-native";
import { useGame } from "./useGame";
import { Scene } from "./scene/Scene";
import { Hud } from "./hud/Hud";

// Bridge type — only the props we pass, so both the native and web Canvas
// (whose full prop types differ) are assignable to it.
type CanvasComponent = ComponentType<{
  children: ReactNode;
  camera?: { position?: [number, number, number]; fov?: number; near?: number; far?: number };
  dpr?: number;
  shadows?: boolean | "basic" | "percentage" | "soft" | "variance";
  style?: { flex?: number };
}>;

/** Bundled texture URIs, resolved by the app (e.g. via expo-asset). */
export interface GameTextures {
  /** Color map for the board lattice. */
  board: string;
  /** Color map for the table under the board. */
  table: string;
  /** Equirectangular .hdr for the visible skybox / environment lighting. */
  skybox: string;
}

export function GameScreen({
  Canvas,
  textures,
}: {
  Canvas: CanvasComponent;
  textures: GameTextures;
}) {
  const game = useGame();
  return (
    <View style={{ flex: 1, backgroundColor: "#0f1420" }}>
      {/* shadows="percentage" = PCFShadowMap; plain `shadows` selects
          PCFSoftShadowMap, deprecated in three r182+. */}
      {/* Tight near/far improves depth precision — the simulator's GL has a
          lower-precision depth buffer and z-fights where desktop GPUs don't.
          Native: render at 1x (not the device's 3x pixel ratio) and skip the
          shadow pass — expo-gl is far slower than browser WebGL, and an
          overloaded frame loop starves the JS thread (input, timers, the
          computer's move). */}
      <Canvas
        camera={{ position: [0, 7, 5.5], fov: 50, near: 0.5, far: 200 }}
        dpr={Platform.OS === "web" ? undefined : 1}
        shadows="percentage"
        style={{ flex: 1 }}
      >
        <Scene {...game} textures={textures} />
      </Canvas>
      <Hud {...game} />
    </View>
  );
}
