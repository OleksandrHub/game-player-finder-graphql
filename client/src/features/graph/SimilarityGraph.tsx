import { Line, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useTheme } from '@/theme/ThemeProvider';
import { formatPercent } from '@/lib/format';
import { hashString, seededRandom } from '@/lib/hash';
import {
  distanceForScore,
  layoutPlayers,
  RING_SCORES,
  type GraphNode,
  type GraphPlayer,
} from './layout';
import { createGlowTexture } from './glowTexture';
import { useSceneColors, type SceneColors } from './useSceneColors';

type SimilarityGraphProps = {
  me: string;
  players: ReadonlyArray<GraphPlayer>;
  highlighted: ReadonlySet<string>;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  low: boolean;
  onDegrade: () => void;
};

const CLICK_DRAG_LIMIT = 6;
const CURSOR_DEPTH = 6.5;

function Glow({
  texture,
  color,
  scale,
  opacity,
  dark,
}: {
  texture: THREE.Texture;
  color: string;
  scale: number;
  opacity: number;
  dark: boolean;
}) {
  return (
    <sprite scale={[scale, scale, 1]}>
      <spriteMaterial
        map={texture}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </sprite>
  );
}

function CenterNode({
  colors,
  texture,
  animate,
}: {
  colors: SceneColors;
  texture: THREE.Texture;
  animate: boolean;
}) {
  const body = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!animate) {
      return;
    }
    if (body.current) {
      body.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 1.6) * 0.04);
    }
    if (ring.current) {
      ring.current.rotation.z += delta * 0.4;
    }
  });

  return (
    <group>
      <group ref={body}>
        <mesh>
          <sphereGeometry args={[0.5, 48, 48]} />
          <meshStandardMaterial
            color={colors.primary}
            emissive={colors.primary}
            emissiveIntensity={colors.dark ? 0.9 : 0.35}
            roughness={0.3}
            metalness={0.15}
          />
        </mesh>
        <Glow
          texture={texture}
          color={colors.primary}
          scale={3.4}
          opacity={0.7}
          dark={colors.dark}
        />
      </group>
      <mesh ref={ring} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[0.82, 0.012, 12, 96]} />
        <meshBasicMaterial color={colors.primary} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function PlayerNode({
  node,
  colors,
  texture,
  active,
  selected,
  animate,
  low,
  onHover,
  onSelect,
}: {
  node: GraphNode;
  colors: SceneColors;
  texture: THREE.Texture;
  active: boolean;
  selected: boolean;
  animate: boolean;
  low: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const tone = useMemo(() => {
    const base = new THREE.Color(colors.primary);
    const muted = new THREE.Color(colors.secondary);
    return `#${base
      .clone()
      .lerp(muted, 1 - node.score)
      .getHexString()}`;
  }, [colors, node.score]);

  useFrame((_, delta) => {
    const target = active ? 1.35 : 1;
    const current = group.current;
    if (!current) {
      return;
    }
    current.scale.setScalar(
      animate ? THREE.MathUtils.damp(current.scale.x, target, 9, delta) : target,
    );
  });

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(node.id);
  };

  const handleOut = () => {
    document.body.style.cursor = '';
    onHover(null);
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta <= CLICK_DRAG_LIMIT) {
      onSelect(node.id);
    }
  };

  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    [],
  );

  return (
    <group position={node.position}>
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[node.size, low ? 14 : 32, low ? 14 : 32]} />
          <meshStandardMaterial
            color={tone}
            emissive={tone}
            emissiveIntensity={(colors.dark ? 0.55 : 0.25) + (active ? 0.35 : 0)}
            roughness={0.35}
            metalness={0.1}
          />
        </mesh>
        <mesh
          visible={false}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
          onClick={handleClick}
        >
          <sphereGeometry args={[node.size * 2.4, 12, 12]} />
          <meshBasicMaterial />
        </mesh>
        {low ? null : (
          <Glow
            texture={texture}
            color={tone}
            scale={node.size * (active ? 8 : 6)}
            opacity={Math.min(1, 0.35 + node.score * 0.35 + (active ? 0.25 : 0))}
            dark={colors.dark}
          />
        )}
        {selected ? (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[node.size * 1.7, 0.02, 12, 64]} />
            <meshBasicMaterial color={colors.primary} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
}

function CursorLight({
  colors,
  texture,
  enabled,
}: {
  colors: SceneColors;
  texture: THREE.Texture;
  enabled: boolean;
}) {
  const { camera, gl, pointer } = useThree();
  const light = useRef<THREE.PointLight>(null);
  const sprite = useRef<THREE.Sprite>(null);
  const inside = useRef(false);
  const level = useRef(0);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const element = gl.domElement;
    const enter = () => {
      inside.current = true;
    };
    const leave = () => {
      inside.current = false;
    };
    element.addEventListener('pointerenter', enter);
    element.addEventListener('pointerleave', leave);
    return () => {
      element.removeEventListener('pointerenter', enter);
      element.removeEventListener('pointerleave', leave);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const lamp = light.current;
    const halo = sprite.current;
    if (!lamp || !halo) {
      return;
    }
    origin.set(pointer.x, pointer.y, 0.5).unproject(camera);
    direction.copy(origin).sub(camera.position).normalize();
    lamp.position.copy(camera.position).addScaledVector(direction, CURSOR_DEPTH);
    halo.position.copy(lamp.position);
    level.current = THREE.MathUtils.damp(
      level.current,
      enabled && inside.current ? 1 : 0,
      7,
      delta,
    );
    lamp.intensity = (colors.dark ? 16 : 5) * level.current;
    (halo.material as THREE.SpriteMaterial).opacity = (colors.dark ? 0.28 : 0.14) * level.current;
  });

  return (
    <>
      <pointLight ref={light} color={colors.primary} distance={14} intensity={0} />
      <sprite ref={sprite} scale={[1.6, 1.6, 1]}>
        <spriteMaterial
          map={texture}
          color={colors.primary}
          transparent
          opacity={0}
          depthWrite={false}
          blending={colors.dark ? THREE.AdditiveBlending : THREE.NormalBlending}
        />
      </sprite>
    </>
  );
}

function Rings({ colors }: { colors: SceneColors }) {
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      {RING_SCORES.map((score) => (
        <mesh key={score}>
          <torusGeometry args={[distanceForScore(score), 0.006, 8, 128]} />
          <meshBasicMaterial
            color={colors.primary}
            transparent
            opacity={colors.dark ? 0.22 : 0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function Dust({ colors }: { colors: SceneColors }) {
  const positions = useMemo(() => {
    const random = seededRandom(hashString('dust'));
    const values = new Float32Array(360 * 3);
    for (let index = 0; index < 360; index += 1) {
      const radius = 9 + random() * 9;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      values[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      values[index * 3 + 1] = radius * Math.cos(phi);
      values[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    return values;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.07}
        sizeAttenuation
        color={colors.primary}
        transparent
        opacity={colors.dark ? 0.55 : 0.4}
        depthWrite={false}
      />
    </points>
  );
}

type LabelAnchor = { id: string; position: [number, number, number] };

const LABEL_DISTANCE = 10.5;

function LabelProjector({
  anchors,
  labels,
}: {
  anchors: ReadonlyArray<LabelAnchor>;
  labels: MutableRefObject<Map<string, HTMLElement>>;
}) {
  const point = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const anchor of anchors) {
      const element = labels.current.get(anchor.id);
      if (!element) {
        continue;
      }
      point.set(...anchor.position);
      const distance = camera.position.distanceTo(point);
      point.project(camera);
      if (point.z > 1) {
        element.style.visibility = 'hidden';
        continue;
      }
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      const scale = THREE.MathUtils.clamp(LABEL_DISTANCE / distance, 0.65, 1.35);
      element.style.visibility = 'visible';
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      element.style.zIndex = String(Math.round((1 - point.z) * 10000));
    }
  });
  return null;
}

export default function SimilarityGraph({
  me,
  players,
  highlighted,
  selectedId,
  onHover,
  onSelect,
  low,
  onDegrade,
}: SimilarityGraphProps) {
  const { t, i18n } = useTranslation();
  const colors = useSceneColors();
  const reducedMotion = usePrefersReducedMotion();
  const { cursorGlow } = useTheme();
  const nodes = useMemo(() => layoutPlayers(players), [players]);
  const texture = useMemo(() => createGlowTexture(), []);

  const labels = useRef(new Map<string, HTMLElement>());
  const anchors = useMemo<LabelAnchor[]>(
    () => [
      { id: 'me', position: [0, -0.95, 0] },
      ...nodes.map((node) => ({
        id: node.id,
        position: [node.position[0], node.position[1] - node.size - 0.32, node.position[2]] as [
          number,
          number,
          number,
        ],
      })),
    ],
    [nodes],
  );
  const labelRef = (id: string) => (element: HTMLElement | null) => {
    if (element) {
      labels.current.set(id, element);
    } else {
      labels.current.delete(id);
    }
  };

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <div
      className="graph-canvas"
      role="img"
      aria-label={t('home.graphLabel', { count: nodes.length })}
    >
      <Canvas
        key={low ? 'low' : 'high'}
        dpr={low ? 1 : [1, 1.75]}
        camera={{ position: [0, 2.6, 10.5], fov: 48 }}
        gl={{ antialias: !low, alpha: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => onSelect(null)}
      >
        <ambientLight intensity={colors.dark ? 0.55 : 0.9} />
        <pointLight position={[0, 0, 0]} intensity={colors.dark ? 30 : 12} color={colors.primary} />
        <pointLight position={[6, 8, 6]} intensity={colors.dark ? 25 : 40} color="#ffffff" />
        {low ? null : (
          <PerformanceMonitor flipflops={2} onDecline={onDegrade} onFallback={onDegrade} />
        )}
        {low ? null : <Dust colors={colors} />}
        <Rings colors={colors} />
        {nodes.map((node) => (
          <Line
            key={`edge-${node.id}`}
            points={[[0, 0, 0], node.position]}
            color={colors.primary}
            transparent
            opacity={0.15 + node.score * 0.45}
            lineWidth={1}
          />
        ))}
        <CenterNode colors={colors} texture={texture} animate={!reducedMotion} />
        {nodes.map((node) => (
          <PlayerNode
            key={node.id}
            node={node}
            colors={colors}
            texture={texture}
            active={highlighted.has(node.id)}
            selected={selectedId === node.id}
            animate={!reducedMotion}
            low={low}
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
        <CursorLight colors={colors} texture={texture} enabled={cursorGlow && !reducedMotion} />
        <LabelProjector anchors={anchors} labels={labels} />
        <OrbitControls
          enablePan={false}
          enableDamping
          minDistance={5}
          maxDistance={15}
          autoRotate={!reducedMotion && !low}
          autoRotateSpeed={0.5}
        />
      </Canvas>
      <div className="graph-labels" aria-hidden="true">
        <span ref={labelRef('me')} className="graph-label graph-label-me">
          {me}
        </span>
        {nodes.map((node) => (
          <span
            key={node.id}
            ref={labelRef(node.id)}
            className={highlighted.has(node.id) ? 'graph-label graph-label-active' : 'graph-label'}
          >
            {node.nickname}
            <small>{formatPercent(node.score, i18n.language)}</small>
          </span>
        ))}
      </div>
    </div>
  );
}
