export const routes = {
  login: '/login',
  home: '/',
  games: '/games',
  game: '/games/:id',
  sessions: '/sessions',
  sessionNew: '/sessions/new',
  session: '/sessions/:id',
  player: '/players/:id',
  analytics: '/analytics',
  import: '/import',
  profile: '/profile',
  uiKit: '/ui-kit',
} as const;

const protectedPaths: string[] = [routes.sessionNew, routes.profile, routes.import];

export function isProtectedPath(path: string): boolean {
  const pathname = path.split(/[?#]/)[0] ?? path;
  return protectedPaths.includes(pathname);
}
