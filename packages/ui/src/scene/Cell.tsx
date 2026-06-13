import { cellPosition } from "./layout";

interface CellProps {
  index: number;
  disabled: boolean;
  onSelect: (i: number) => void;
}

/**
 * Invisible touch/click hit target over each board cutout — the raycaster
 * still tests invisible meshes, so pointer events keep working.
 */
export function Cell({ index, disabled, onSelect }: CellProps) {
  const [x, , z] = cellPosition(index);
  return (
    <mesh
      position={[x, 0.06, z]}
      visible={false}
      onPointerDown={(e) => {
        if (disabled) return; // let the drag fall through to the orbit backdrop
        e.stopPropagation();
        onSelect(index);
      }}
    >
      <boxGeometry args={[1, 0.1, 1]} />
    </mesh>
  );
}
