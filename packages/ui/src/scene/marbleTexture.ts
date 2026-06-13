import { DataTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { fbm } from "./noise";

/** Procedural white marble with gray veins — no asset files. */
export function makeMarbleTexture(size = 256): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Classic marble: a sine sheet warped by turbulence; veins live where
      // the sine crosses zero.
      const turbulence = fbm(u * 4, v * 4);
      const sheet = Math.abs(Math.sin((u * 2 + v + turbulence * 3) * Math.PI * 2));
      const vein = Math.pow(1 - sheet, 10) * 0.45;
      const cloud = fbm(u * 9, v * 9) * 0.08; // faint gray mottling
      const r = 0.93 - vein - cloud;
      const g = 0.93 - vein - cloud;
      const b = 0.95 - vein * 0.9 - cloud;
      const o = (y * size + x) * 4;
      data[o] = r * 255;
      data[o + 1] = g * 255;
      data[o + 2] = b * 255;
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
