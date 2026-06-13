import { useEffect, useState } from "react";
import { RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from "three";

/**
 * Loads a color texture from a URI (a bundled asset resolved by the app —
 * nothing is fetched from the internet). Returns null until it arrives, so
 * callers can fall back to a procedural texture.
 */
export function useUriTexture(uri: string, repeat: number): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    new TextureLoader().load(uri, (loaded) => {
      if (cancelled) {
        loaded.dispose();
        return;
      }
      loaded.colorSpace = SRGBColorSpace;
      loaded.wrapS = RepeatWrapping;
      loaded.wrapT = RepeatWrapping;
      loaded.repeat.set(repeat, repeat);
      setTexture(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [uri, repeat]);

  useEffect(() => () => texture?.dispose(), [texture]);

  return texture;
}
