import { useId, useMemo, useState, type ReactNode } from 'react';
import { hashString, seededRandom } from '@/lib/hash';

type GameCoverProps = { title: string; type: 'BOARD' | 'VIDEO'; src?: string | null };

type Shape = { key: string; node: ReactNode };

function hexPoints(cx: number, cy: number, radius: number): string {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 3) * index + Math.PI / 6;
    return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}

function buildShapes(seed: number, type: 'BOARD' | 'VIDEO'): Shape[] {
  const random = seededRandom(seed);
  const pattern = (seed >>> 8) % 4;
  const shapes: Shape[] = [];
  if (pattern === 0) {
    for (let index = 0; index < 7; index += 1) {
      const cx = 40 + random() * 120;
      const cy = 18 + random() * 74;
      shapes.push({
        key: `h${index}`,
        node: (
          <polygon
            points={hexPoints(cx, cy, 14 + random() * 14)}
            fill="#fff"
            opacity={0.1 + random() * 0.25}
            stroke="rgba(255,255,255,.55)"
          />
        ),
      });
    }
  } else if (pattern === 1) {
    const points = Array.from({ length: 6 }, () => [20 + random() * 160, 14 + random() * 82]);
    points.forEach((point, index) => {
      const next = points[(index + 1) % points.length]!;
      shapes.push({
        key: `l${index}`,
        node: (
          <line
            x1={point[0]}
            y1={point[1]}
            x2={next[0]}
            y2={next[1]}
            stroke="rgba(255,255,255,.4)"
          />
        ),
      });
      shapes.push({
        key: `c${index}`,
        node: <circle cx={point[0]} cy={point[1]} r={5 + random() * 6} fill="#fff" opacity=".7" />,
      });
    });
  } else if (pattern === 2) {
    for (let index = 0; index < 5; index += 1) {
      const x = random() * 200;
      shapes.push({
        key: `d${index}`,
        node: (
          <rect
            x={x}
            y={-20}
            width={10 + random() * 26}
            height={160}
            fill="#fff"
            opacity={0.07 + random() * 0.16}
            transform={`rotate(${type === 'VIDEO' ? 28 : -22} ${x} 55)`}
          />
        ),
      });
    }
    shapes.push({
      key: 'diamond',
      node: (
        <polygon
          points="100,20 130,55 100,90 70,55"
          fill="rgba(0,0,0,.28)"
          stroke="rgba(255,255,255,.7)"
          strokeWidth="2"
        />
      ),
    });
  } else {
    for (let index = 0; index < 4; index += 1) {
      shapes.push({
        key: `o${index}`,
        node: (
          <circle
            cx={30 + random() * 140}
            cy={20 + random() * 70}
            r={12 + random() * 26}
            fill="#fff"
            opacity={0.08 + random() * 0.2}
          />
        ),
      });
    }
    for (let index = 0; index < 8; index += 1) {
      shapes.push({
        key: `s${index}`,
        node: <circle cx={random() * 200} cy={random() * 110} r="1.5" fill="#fff" />,
      });
    }
  }
  return shapes;
}

export function GameCover({ title, type, src }: GameCoverProps) {
  const gradientId = useId();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const { from, to, shapes } = useMemo(() => {
    const seed = hashString(`${type}:${title}`);
    const hue = seed % 360;
    const shift = 40 + ((seed >>> 12) % 70);
    return {
      from: `hsl(${hue} 70% 38%)`,
      to: `hsl(${(hue + shift) % 360} 75% 22%)`,
      shapes: buildShapes(seed, type),
    };
  }, [title, type]);

  if (src && failedSrc !== src) {
    return (
      <img
        className="game-cover game-cover-img"
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <svg
      className="game-cover"
      viewBox="0 0 200 110"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="200" height="110" fill={`url(#${gradientId})`} />
      {shapes.map((shape) => (
        <g key={shape.key}>{shape.node}</g>
      ))}
    </svg>
  );
}
