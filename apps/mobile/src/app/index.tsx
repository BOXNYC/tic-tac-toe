import { Asset } from "expo-asset";
import { Platform } from "react-native";
import { Canvas } from "@react-three/fiber/native"; // native GL host (expo-gl)
import { GameScreen, type GameTextures } from "@ttt/ui";

// Bundled Poly Haven assets (CC0) resolved to local URIs — nothing is
// loaded from the internet. Web gets the real HDR skybox; native gets a
// tonemapped JPG of the same panorama (expo-gl can't handle half-float HDR).
const textures: GameTextures = {
  board: Asset.fromModule(require("../../assets/textures/fabric_leather_02_diff_1k.jpg")).uri,
  table: Asset.fromModule(require("../../assets/textures/rock_01_diff_1k.jpg")).uri,
  skybox:
    Platform.OS === "web"
      ? Asset.fromModule(require("../../assets/textures/metro_noord_2k.hdr")).uri
      : Asset.fromModule(require("../../assets/textures/metro_noord_2k.jpg")).uri,
};

export default function Index() {
  return <GameScreen Canvas={Canvas} textures={textures} />;
}
