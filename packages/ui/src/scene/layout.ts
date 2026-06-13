export const CELL_SPACING = 1.1;

export const COLORS = {
  win: "#ffd54a",
} as const;

/** Map board index 0..8 to a position on the XZ plane (row-major). */
export const cellPosition = (i: number): [number, number, number] => [
  ((i % 3) - 1) * CELL_SPACING,
  0,
  (Math.floor(i / 3) - 1) * CELL_SPACING,
];
