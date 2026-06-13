import { useState, useCallback } from "react";
import { Platform } from "react-native";
import type { GameTextures } from "../GameScreen";
import type { GameApi } from "../useGame";
import { Board } from "./Board";
import { OrbitRig } from "./OrbitRig";
import { Skybox } from "./Skybox";

/** Lights + board only — the Canvas/camera host is injected by the app. */
export function Scene(props: GameApi & { textures: GameTextures }) {
  const [skyboxReady, setSkyboxReady] = useState(false);
  const [boardReady, setBoardReady] = useState(false);
  const ready = skyboxReady && boardReady;

  const onSkyboxLoaded = useCallback(() => setSkyboxReady(true), []);
  const onBoardLoaded = useCallback(() => setBoardReady(true), []);

  return (
    <group>
      {/* Web: ambient stays low — the HDRI environment provides fill, and
          too much flat light washes out shadows. Native has no environment
          (expo-gl can't run three's PMREM pipeline), so ambient fills in. */}
      <ambientLight intensity={Platform.OS === "web" ? 0.2 : 0.7} />
      <directionalLight
        castShadow
        intensity={2.2}
        position={[5, 4.5, 2.5]}
        shadow-bias={-0.0004}
        shadow-camera-bottom={-7}
        shadow-camera-far={25}
        shadow-camera-left={-7}
        shadow-camera-near={1}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-mapSize={[1024, 1024]}
      />
      {/* Fill light from the opposite side — replaces the IBL fill that
          the PMREM environment map would provide on web. */}
      {Platform.OS !== "web" && (
        <directionalLight intensity={0.9} position={[-4, 3, -3]} />
      )}
      <OrbitRig ready={ready} />
      <Skybox uri={props.textures.skybox} onLoaded={onSkyboxLoaded} />
      <Board {...props} onTexturesLoaded={onBoardLoaded} />
    </group>
  );
}
