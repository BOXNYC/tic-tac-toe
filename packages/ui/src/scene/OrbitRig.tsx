import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { BackSide, Spherical } from "three";

const MIN_PHI = 0.25; // don't orbit over the top
const MAX_PHI = 1.35; // don't dip below the board
const ROTATE_SPEED = 2.0;
const DAMPING = 10; // higher = snappier follow

// Intro fly-in: start far out and high above, offset sideways so easing
// toward the rest view sweeps around the board on the way down.
const INTRO_DAMPING = 1.4;
const INTRO_RADIUS_FACTOR = 12;
const INTRO_PHI_FACTOR = 0.4;
const INTRO_THETA_OFFSET = -1.2;

/**
 * Drag-to-orbit around the board, built on r3f pointer events so the same
 * code runs under the native and web Canvas. A backdrop sphere catches
 * drags that start anywhere on screen; the camera keeps looking at origin.
 */
export function OrbitRig({ ready }: { ready: boolean }) {
  const camera = useThree((s) => s.camera);
  const readyRef = useRef(ready);
  useEffect(() => { readyRef.current = ready; }, [ready]);

  const current = useRef<Spherical | null>(null);
  const target = useRef<Spherical | null>(null);
  const intro = useRef(true);
  if (current.current === null || target.current === null) {
    const rest = new Spherical().setFromVector3(camera.position);
    target.current = rest;
    current.current = new Spherical(
      rest.radius * INTRO_RADIUS_FACTOR,
      rest.phi * INTRO_PHI_FACTOR,
      rest.theta + INTRO_THETA_OFFSET,
    );
  }

  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    intro.current = false; // a touch hands control to the user immediately
    dragging.current = true;
    last.current = { x: e.pointer.x, y: e.pointer.y };
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    const t = target.current!;
    t.theta -= (e.pointer.x - last.current.x) * ROTATE_SPEED;
    t.phi = Math.min(MAX_PHI, Math.max(MIN_PHI, t.phi + (e.pointer.y - last.current.y) * ROTATE_SPEED));
    last.current = { x: e.pointer.x, y: e.pointer.y };
  };
  const onUp = () => {
    dragging.current = false;
  };

  useFrame((_, delta) => {
    if (!readyRef.current) return;
    const c = current.current!;
    const t = target.current!;
    if (intro.current && Math.abs(t.radius - c.radius) < 0.05) {
      intro.current = false;
    }
    const k = 1 - Math.exp(-(intro.current ? INTRO_DAMPING : DAMPING) * delta);
    c.radius += (t.radius - c.radius) * k;
    c.theta += (t.theta - c.theta) * k;
    c.phi += (t.phi - c.phi) * k;
    camera.position.setFromSpherical(c);
    camera.lookAt(0, 0, 0);
  });

  return (
    <mesh
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerLeave={onUp}
    >
      {/* Surrounds the camera; BackSide so rays from inside still hit it. */}
      <sphereGeometry args={[100, 8, 8]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} side={BackSide} transparent />
    </mesh>
  );
}
