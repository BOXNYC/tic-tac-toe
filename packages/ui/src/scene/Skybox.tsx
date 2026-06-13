import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { Platform } from "react-native";
import {
  BackSide,
  EquirectangularReflectionMapping,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  WebGLRenderer,
} from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

/**
 * Visible equirectangular skybox + environment map for PBR reflections.
 *
 * Web: loads the .hdr, assigns scene.environment (PMREM) + scene.background.
 * Native: loads the tonemapped .jpg. If the device's expo-gl supports float
 * render targets (EXT_color_buffer_float or OES_texture_half_float_linear),
 * assigns scene.environment for chrome reflections. Falls back to dome-only
 * with extra fill lights if not — set by checking the extension before
 * touching the pipeline so the render loop can't be killed.
 */
export function Skybox({ uri, onLoaded }: { uri: string; onLoaded?: () => void }) {
  const { scene, gl } = useThree((s) => ({ scene: s.scene, gl: s.gl }));
  const [dome, setDome] = useState<Texture | null>(null);

  useEffect(() => {
    let disposed = false;
    let texture: Texture | null = null;
    const isWeb = Platform.OS === "web";
    const loader = isWeb ? new HDRLoader() : new TextureLoader();
    loader.load(uri, (loaded: Texture) => {
      if (disposed) {
        loaded.dispose();
        return;
      }
      texture = loaded;
      loaded.mapping = EquirectangularReflectionMapping;

      if (isWeb) {
        scene.environment = loaded;
        scene.background = loaded;
        scene.backgroundBlurriness = 0.08;
        onLoaded?.();
      } else {
        loaded.colorSpace = SRGBColorSpace;

        // Check whether the device's expo-gl can create float render targets
        // before touching scene.environment. Assigning it triggers three's
        // PMREM pipeline; without float support the renderer enters a broken
        // state and stops presenting frames.
        const nativeGl = (gl as WebGLRenderer).getContext();
        const hasFloat =
          nativeGl.getExtension("EXT_color_buffer_float") ||
          nativeGl.getExtension("OES_texture_half_float_linear");

        if (hasFloat) {
          // Real device with Metal-backed GL: PMREM runs fine → chrome marks
          // pick up the skybox as reflections.
          scene.environment = loaded;
        }

        // Always render the dome mesh so the skybox is visible.
        // Flip the panorama back — seen from inside, it mirrors horizontally.
        loaded.wrapS = RepeatWrapping;
        loaded.repeat.x = -1;
        setDome(loaded);
        onLoaded?.();
      }
    });
    return () => {
      disposed = true;
      scene.environment = null;
      scene.background = null;
      scene.backgroundBlurriness = 0;
      texture?.dispose();
      setDome(null);
    };
  }, [scene, gl, uri]);

  if (!dome) return null;
  return (
    <mesh>
      <sphereGeometry args={[90, 48, 32]} />
      <meshBasicMaterial map={dome} side={BackSide} toneMapped={false} />
    </mesh>
  );
}
