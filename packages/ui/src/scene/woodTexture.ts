import { DataTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { fbm, noise } from "./noise";

const DARK: [number, number, number] = [0.78, 0.78, 0.77];
const LIGHT: [number, number, number] = [0.93, 0.93, 0.92];

/** Procedural concrete bitmap — grey aggregate, no asset files. */
export function makeWoodTexture(size = 256): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Broad slab patches + mid-scale variation + fine aggregate grain.
      const large = fbm(u * 2, v * 2);
      const medium = noise(u * 8, v * 8) * 0.25;
      const fine = noise(u * 50, v * 50) * 0.12;
      const t = Math.min(1, Math.max(0, large * 0.6 + medium + fine));
      const o = (y * size + x) * 4;
      data[o] = (DARK[0] + (LIGHT[0] - DARK[0]) * t) * 255;
      data[o + 1] = (DARK[1] + (LIGHT[1] - DARK[1]) * t) * 255;
      data[o + 2] = (DARK[2] + (LIGHT[2] - DARK[2]) * t) * 255;
      data[o + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
