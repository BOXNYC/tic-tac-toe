import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Platform } from "react-native";
import { ExtrudeGeometry, Shape, WebGLRenderer } from "three";
import type { Group } from "three";
import type { Player } from "@ttt/engine";
import { COLORS, cellPosition } from "./layout";
import { getChromeMatcap } from "./chromeMatcap";

const BAR_LENGTH = 0.75;
const BAR_SIZE = 0.16;
const BAR_BEVEL = 0.025;

/**
 * One beveled X bar, matching the old 0.75×0.16×0.16 box. The shape is
 * shrunk by the bevel on every side so the chamfer grows it back to size.
 * Module-level: built once, shared by every X on the board.
 */
function makeBarGeometry(): ExtrudeGeometry {
  const hl = BAR_LENGTH / 2 - BAR_BEVEL;
  const hs = BAR_SIZE / 2 - BAR_BEVEL;
  const profile = new Shape();
  profile.moveTo(-hl, -hs);
  profile.lineTo(hl, -hs);
  profile.lineTo(hl, hs);
  profile.lineTo(-hl, hs);
  profile.closePath();

  const geometry = new ExtrudeGeometry(profile, {
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: BAR_BEVEL,
    bevelThickness: BAR_BEVEL,
    depth: BAR_SIZE - BAR_BEVEL * 2,
  });
  geometry.translate(0, 0, -(BAR_SIZE - BAR_BEVEL * 2) / 2); // center on z
  return geometry;
}

const BAR_GEOMETRY = makeBarGeometry();

interface MarkProps {
  index: number;
  player: Player;
  highlighted?: boolean;
}

// Rest inside the board cutout, just above the table surface. Table top is
// at -0.1; the O torus is 0.18 tall, so its bottom clears the table by
// 0.005 — resting any lower interpenetrates/z-fights with the tabletop.
const REST_Y = -0.005;
const FLOAT_Y = 0.6; // winning marks hover here, clear of the board
const FLOAT_EASE = 3;
const SPIN = { x: 0.5, y: 0.8, z: 0.35 } as const; // rad/s per axis
const DROP_HEIGHT = 2.2;
const GRAVITY = 25;
const RESTITUTION = 0.45; // bounce keeps this fraction of impact speed
const STOP_SPEED = 0.8; // below this, a bounce settles instead of rebounding

/** X = two crossed bars, O = a torus; drops in from above and bounces to rest. */
export function Mark({ index, player, highlighted = false }: MarkProps) {
  const group = useRef<Group>(null);
  const velocity = useRef(0);
  const settled = useRef(false);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;

    if (highlighted) {
      // Part of the winning line: rise off the table and tumble slowly.
      g.position.y += (FLOAT_Y - g.position.y) * (1 - Math.exp(-FLOAT_EASE * delta));
      g.rotation.x += SPIN.x * delta;
      g.rotation.y += SPIN.y * delta;
      g.rotation.z += SPIN.z * delta;
      return;
    }

    if (settled.current) return;

    // Clamp delta so a dropped frame can't tunnel the mark through the board.
    const dt = Math.min(delta, 1 / 30);
    velocity.current -= GRAVITY * dt;
    g.position.y += velocity.current * dt;

    if (g.position.y <= REST_Y && velocity.current < 0) {
      g.position.y = REST_Y;
      velocity.current = -velocity.current * RESTITUTION;
      if (velocity.current < STOP_SPEED) {
        velocity.current = 0;
        settled.current = true;
      }
    }
  });

  const gl = useThree((s) => s.gl);
  const [x, , z] = cellPosition(index);
  const color = highlighted ? COLORS.win : "#ffffff";

  // On web, scene.environment (HDRI) drives chrome reflections.
  // On native, check whether the device's expo-gl can create float render
  // targets before using PBR chrome — same check Skybox uses to decide
  // whether to assign scene.environment. If yes, full metalness; if no,
  // matcap bakes fake reflections without needing an env map.
  const isWeb = Platform.OS === "web";
  const nativeHasFloat = useMemo(() => {
    if (isWeb) return false;
    const ctx = (gl as WebGLRenderer).getContext();
    return !!(
      ctx.getExtension("EXT_color_buffer_float") ||
      ctx.getExtension("OES_texture_half_float_linear")
    );
  }, [gl, isWeb]);

  const material = isWeb || nativeHasFloat ? (
    <meshStandardMaterial color={color} envMapIntensity={1.3} metalness={1} roughness={0.08} />
  ) : (
    <meshMatcapMaterial color={color} matcap={getChromeMatcap()} />
  );

  return (
    <group ref={group} position={[x, REST_Y + DROP_HEIGHT, z]}>
      {player === "O" ? (
        <mesh castShadow receiveShadow rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.09, 16, 48]} />
          {material}
        </mesh>
      ) : (
        <>
          <mesh castShadow geometry={BAR_GEOMETRY} receiveShadow rotation={[0, Math.PI / 4, 0]}>
            {material}
          </mesh>
          <mesh castShadow geometry={BAR_GEOMETRY} receiveShadow rotation={[0, -Math.PI / 4, 0]}>
            {material}
          </mesh>
        </>
      )}
    </group>
  );
}
