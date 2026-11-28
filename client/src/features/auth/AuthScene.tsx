import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createGlowTexture } from '@/features/graph/glowTexture';
import { useSceneColors, type SceneColors } from '@/features/graph/useSceneColors';
import { hashString, seededRandom } from '@/lib/hash';

const NODE_COUNT = 70;
const LINK_DISTANCE = 2.3;
const SPREAD: [number, number, number] = [8, 4.5, 3];

function buildNetwork() {
  const random = seededRandom(hashString('auth-network'));
  const nodes: THREE.Vector3[] = Array.from(
    { length: NODE_COUNT },
    () =>
      new THREE.Vector3(
        (random() * 2 - 1) * SPREAD[0],
        (random() * 2 - 1) * SPREAD[1],
        (random() * 2 - 1) * SPREAD[2],
      ),
  );
  const segments: number[] = [];
  nodes.forEach((from, index) => {
    for (let other = index + 1; other < nodes.length; other += 1) {
      const to = nodes[other]!;
      if (from.distanceTo(to) < LINK_DISTANCE) {
        segments.push(from.x, from.y, from.z, to.x, to.y, to.z);
      }
    }
  });
  return {
    points: new Float32Array(nodes.flatMap((node) => [node.x, node.y, node.z])),
    segments: new Float32Array(segments),
  };
}

function Network({ colors }: { colors: SceneColors }) {
  const group = useRef<THREE.Group>(null);
  const { points, segments } = useMemo(buildNetwork, []);
  const texture = useMemo(() => createGlowTexture(), []);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    const current = group.current;
    if (!current) {
      return;
    }
    current.rotation.y += delta * 0.035;
  });

  const blending = colors.dark ? THREE.AdditiveBlending : THREE.NormalBlending;

  return (
    <group ref={group}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[points, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={texture}
          size={0.42}
          sizeAttenuation
          color={colors.primary}
          transparent
          opacity={colors.dark ? 0.95 : 0.7}
          depthWrite={false}
          blending={blending}
        />
      </points>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[segments, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          color={colors.primary}
          transparent
          opacity={colors.dark ? 0.2 : 0.25}
          depthWrite={false}
          blending={blending}
        />
      </lineSegments>
    </group>
  );
}

export default function AuthScene({ className = 'auth-bg' }: { className?: string }) {
  const colors = useSceneColors();
  return (
    <div className={className} aria-hidden="true">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 9], fov: 50 }} gl={{ alpha: true }}>
        <Network colors={colors} />
      </Canvas>
    </div>
  );
}
