import { Slot } from "expo-router";

// three r182 deprecated THREE.Clock, but @react-three/fiber (latest, 9.6.1)
// still constructs one internally — nothing in our code does. Drop that one
// warning until fiber migrates to THREE.Timer; let everything else through.
const warn = console.warn;
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === "string" && args[0].startsWith("THREE.Clock: This module has been deprecated")) {
    return;
  }
  warn(...args);
};

export default function RootLayout() {
  return <Slot />;
}
