import { hashString, seededRandom } from '@/lib/hash';

export type GraphPlayer = {
  id: string;
  nickname: string;
  city?: string | null;
  score: number;
  sharedCount: number;
  sharedTitles: string[];
};

export type GraphNode = GraphPlayer & {
  position: [number, number, number];
  distance: number;
  size: number;
};

export const RING_SCORES = [0.9, 0.7, 0.5] as const;

const MIN_DISTANCE = 1.9;
const DISTANCE_SPAN = 4.2;
const MIN_SIZE = 0.2;
const SIZE_SPAN = 0.2;
const FLATTEN = 0.55;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function distanceForScore(score: number): number {
  return MIN_DISTANCE + (1 - clamp01(score)) * DISTANCE_SPAN;
}

export function layoutPlayers(players: ReadonlyArray<GraphPlayer>): GraphNode[] {
  const sorted = [...players].sort((left, right) => right.score - left.score);
  const count = sorted.length;
  return sorted.map((player, index) => {
    const random = seededRandom(hashString(player.id));
    const height = count > 1 ? 1 - (index / (count - 1)) * 2 : 0;
    const ring = Math.sqrt(Math.max(0, 1 - height * height));
    const angle = index * GOLDEN_ANGLE + (random() - 0.5) * 0.3;
    const distance = distanceForScore(player.score);
    return {
      ...player,
      distance,
      size: MIN_SIZE + clamp01(player.score) * SIZE_SPAN,
      position: [
        Math.cos(angle) * ring * distance,
        height * FLATTEN * distance,
        Math.sin(angle) * ring * distance,
      ],
    };
  });
}
