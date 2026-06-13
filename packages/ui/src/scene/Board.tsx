import { useEffect, useMemo, useRef } from "react";
import { ExtrudeGeometry, Path, Shape } from "three";
import type { GameApi } from "../useGame";
import type { GameTextures } from "../GameScreen";
import { Cell } from "./Cell";
import { Mark } from "./Mark";
import { CELL_SPACING, cellPosition } from "./layout";
import { makeMarbleTexture } from "./marbleTexture";
import { makeWoodTexture } from "./woodTexture";
import { useUriTexture } from "./useUriTexture";

const SLAB_SIZE = CELL_SPACING * 3 + 0.1;
const SLAB_DEPTH = 0.1;
const HOLE_SIZE = 0.95;
const BEVEL = 0.025;
const TABLE_SIZE = 10;
const TABLE_DEPTH = 0.4;

// Texture URIs come in via GameScreen's `textures` prop — bundled app assets,
// nothing loaded from the internet. Sources (CC0): https://polyhaven.com/a/rock_01,
// and a spare wood map at https://polyhaven.com/a/wood_table_001.

/** The wooden slab with a square hole cut out per cell. */
function makeSlabGeometry(): ExtrudeGeometry {
  const half = SLAB_SIZE / 2;
  const shape = new Shape();
  shape.moveTo(-half, -half);
  shape.lineTo(half, -half);
  shape.lineTo(half, half);
  shape.lineTo(-half, half);
  shape.closePath();

  for (let i = 0; i < 9; i++) {
    const [x, , z] = cellPosition(i);
    const h = HOLE_SIZE / 2;
    const hole = new Path(); // shape-space y maps to world -z after rotateX
    hole.moveTo(x - h, -z - h);
    hole.lineTo(x + h, -z - h);
    hole.lineTo(x + h, -z + h);
    hole.lineTo(x - h, -z + h);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geometry = new ExtrudeGeometry(shape, {
    bevelEnabled: true, // chamfers the outer rim and every cutout edge
    bevelSegments: 2,
    bevelSize: BEVEL,
    bevelThickness: BEVEL,
    depth: SLAB_DEPTH - BEVEL * 2, // bevels extend the extrusion at both ends
  });
  geometry.rotateX(-Math.PI / 2); // shape XY plane → board XZ plane, extruding down
  geometry.translate(0, BEVEL, 0); // back to spanning y 0..SLAB_DEPTH
  return geometry;
}

/** The stone lattice on a stone table, hidden hit tiles, and placed marks. */
export function Board({ board, state, place, human, textures, onTexturesLoaded }: GameApi & { textures: GameTextures; onTexturesLoaded?: () => void }) {
  const humanTurn = state.status === "in_progress" && state.nextPlayer === human;
  const winLine = state.status === "win" ? state.line : null;

  const marble = useMemo(() => {
    const texture = makeMarbleTexture();
    texture.repeat.set(0.3, 0.3); // extrude UVs are in world units — rescale veins
    return texture;
  }, []);
  const wood = useMemo(() => {
    const texture = makeWoodTexture();
    texture.repeat.set(3, 3); // keep grain board-scaled across the big tabletop
    return texture;
  }, []);

  // Poly Haven photo textures; the procedural maps stand in while they
  // download (and stay if the device is offline).
  const tableMap = useUriTexture(textures.table, 2.5);
  const boardMap = useUriTexture(textures.board, 0.3); // extrude UVs are world units

  const notifiedRef = useRef(false);
  useEffect(() => {
    if (!notifiedRef.current && tableMap && boardMap) {
      notifiedRef.current = true;
      onTexturesLoaded?.();
    }
  }, [tableMap, boardMap, onTexturesLoaded]);

  const slab = useMemo(makeSlabGeometry, []);
  useEffect(
    () => () => {
      marble.dispose();
      wood.dispose();
      slab.dispose();
    },
    [marble, wood, slab],
  );

  return (
    <group>
      <mesh position={[0, -SLAB_DEPTH - TABLE_DEPTH / 2, 0]} receiveShadow>
        <boxGeometry args={[TABLE_SIZE, TABLE_DEPTH, TABLE_SIZE]} />
        {/* Polished concrete table — clearcoat gives specular highlights on native. */}
        <meshPhysicalMaterial clearcoat={0.6} clearcoatRoughness={0.15} map={tableMap ?? wood} metalness={0} roughness={0.35} />
      </mesh>
      {/* Tiny lift so the slab bottom isn't coplanar with the tabletop. */}
      <mesh castShadow geometry={slab} position={[0, -SLAB_DEPTH + 0.002, 0]} receiveShadow>
        {/* Waxed leather lattice — the gray tint multiplies the map,
            darkening it without shifting its hue; the light clearcoat
            adds a polished sheen over the matte grain. */}
        <meshPhysicalMaterial
          clearcoat={0.5}
          clearcoatRoughness={0.25}
          color="#e8e8e6"
          map={boardMap ?? marble}
          metalness={0}
          roughness={0.6}
        />
      </mesh>

      {board.map((cell, i) => (
        <Cell key={i} index={i} disabled={cell !== null || !humanTurn} onSelect={place} />
      ))}

      {board.map(
        (cell, i) =>
          cell && (
            <Mark
              key={`${i}-${cell}`}
              index={i}
              player={cell}
              highlighted={winLine?.includes(i) ?? false}
            />
          ),
      )}
    </group>
  );
}
