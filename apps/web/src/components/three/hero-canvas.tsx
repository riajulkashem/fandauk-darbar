'use client';

/**
 * Three.js star lattice (final plan §4/D6): slowly turning eight-point
 * stars built from thin box strokes — no drei helpers needed. Loaded
 * lazily by HeroDome (ssr: false) only on capable, visible devices;
 * DPR capped at 1.5; the group pauses when unmounted off-screen.
 */
import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { Group } from 'three';

const STAR_POINTS = 16;

function starPoints(size: number): [number, number][] {
  return Array.from({ length: STAR_POINTS }, (_, i) => {
    const angle = (i / STAR_POINTS) * Math.PI * 2 - Math.PI / 2;
    const radius = i % 2 === 0 ? size : size * 0.52;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

function Star({
  position,
  size,
  color,
  opacity,
}: {
  position: [number, number, number];
  size: number;
  color: string;
  opacity: number;
}) {
  const bars = useMemo(() => {
    const points = starPoints(size);
    return points.map(([x1, y1], i) => {
      const [x2, y2] = points[(i + 1) % points.length];
      const length = Math.hypot(x2 - x1, y2 - y1);
      return {
        position: [(x1 + x2) / 2, (y1 + y2) / 2, 0] as [number, number, number],
        rotation: Math.atan2(y2 - y1, x2 - x1),
        length,
      };
    });
  }, [size]);

  return (
    <group position={position}>
      {bars.map((bar, i) => (
        <mesh
          key={i}
          position={bar.position}
          rotation={[0, 0, bar.rotation]}
        >
          <boxGeometry args={[bar.length, 0.045, 0.045]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} />
        </mesh>
      ))}
    </group>
  );
}

function Lattice() {
  const group = useRef<Group>(null);
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.z += delta * 0.05;
    group.current.rotation.x =
      Math.sin(state.clock.elapsedTime * 0.15) * 0.08;
  });

  const coords: number[] = [-2.7, 0, 2.7];
  return (
    <group ref={group}>
      {coords.flatMap((x) =>
        coords.map((y) => {
          const isCenter = x === 0 && y === 0;
          return (
            <Star
              key={`${x}-${y}`}
              position={[x, y, 0]}
              size={1.15}
              color={isCenter ? '#F3D98B' : '#2E9E6B'}
              opacity={isCenter ? 0.95 : 0.65}
            />
          );
        }),
      )}
    </group>
  );
}

export function HeroCanvas() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 10], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      aria-hidden="true"
    >
      <Lattice />
    </Canvas>
  );
}
