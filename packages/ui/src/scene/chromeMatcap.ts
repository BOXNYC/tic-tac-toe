import { DataTexture, SRGBColorSpace } from "three";

let singleton: DataTexture | null = null;

/**
 * Procedural chrome matcap — built once and shared by every mark.
 *
 * A matcap (Material Capture) is a 2D sphere render: three.js maps view-space
 * normals to UV coordinates, so every surface angle samples a pre-baked
 * "reflection." This gives a convincing metallic look on expo-gl, which lacks
 * the float render targets that three's PMREM env-map pipeline requires.
 */
export function getChromeMatcap(): DataTexture {
  if (!singleton) singleton = build();
  return singleton;
}

function build(size = 256): DataTexture {
  const data = new Uint8Array(size * size * 4);

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      // Pixel → view-space normal XY: right = +U, top = +V
      const u = (col / (size - 1)) * 2 - 1;
      const v = (1 - row / (size - 1)) * 2 - 1;
      const r2 = u * u + v * v;

      // Outside the unit circle: fill with mid-gray so seams don't show if
      // UVs graze the edge on low-poly geometry.
      if (r2 > 1) {
        const o = (row * size + col) * 4;
        data[o] = data[o + 1] = data[o + 2] = 128;
        data[o + 3] = 255;
        continue;
      }

      const rim = Math.sqrt(r2);

      // Base brightness: metals are darkest at grazing angles (Fresnel).
      const base = 0.15 + (1 - rim) * 0.30;

      // Primary hot spot — upper-left, simulating a key light.
      const hx = -0.28, hy = 0.42;
      const hd = Math.sqrt((u - hx) ** 2 + (v - hy) ** 2);
      const hot = Math.pow(Math.max(0, 1 - hd * 2.8), 4) * 0.92;

      // Broad soft fill — secondary sky reflection, left-of-center.
      const fx = -0.08, fy = 0.1;
      const fd = Math.sqrt((u - fx) ** 2 + (v - fy) ** 2);
      const fill = Math.pow(Math.max(0, 1 - fd * 1.1), 3) * 0.20;

      // Warm ground-bounce tint at the bottom of the sphere.
      const ground = Math.max(0, -v) * (1 - rim) * 0.10;

      const bri = Math.min(1, base + hot + fill + ground);
      const o = (row * size + col) * 4;
      // Slight cool cast — sky is blueish in polished chrome.
      data[o]     = Math.round(bri * 0.90 * 255);
      data[o + 1] = Math.round(bri * 0.95 * 255);
      data[o + 2] = Math.round(bri * 255);
      data[o + 3] = 255;
    }
  }

  const tex = new DataTexture(data, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
