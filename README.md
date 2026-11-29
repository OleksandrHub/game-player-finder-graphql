# game-player-finder-graphql

Сервіс пошуку гравців для настільних і відеоігор з GraphQL API та аналізом уподобань користувачів (курсова робота, ТНТУ ім. І. Пулюя, «Сховища великих даних»).

Сервер: Node.js, TypeScript, Apollo Server 5, MongoDB (Mongoose). Клієнт (`client/`): React 19, Vite, Apollo Client, three.js.

## Вимоги

- Node.js 24.22.2 або новіший
- pnpm 12.16.1 (`corepack enable`)
- MongoDB 8.x, локально на `mongodb://127.0.0.1:27017` або інша адреса в `MONGODB_URI`

## Запуск

```bash
cp .env.example .env    # задати JWT_SECRET
pnpm install
pnpm seed               # тестові дані
pnpm dev                # API на http://localhost:4000/graphql

cd client               # в іншому терміналі
pnpm install
pnpm dev                # застосунок на http://localhost:5173
```

Тестовий вхід: `oleksandr@example.com`, пароль `password123` (так само для інших гравців із seed).

## Змінні середовища

| Змінна            | Призначення                                                            |
| ----------------- | ---------------------------------------------------------------------- |
| `PORT`            | порт сервера, типово 4000                                              |
| `MONGODB_URI`     | рядок підключення до MongoDB                                           |
| `JWT_SECRET`      | ключ підпису токенів, щонайменше 32 символи                            |
| `NOMINATIM_EMAIL` | контактна пошта для запитів до OpenStreetMap Nominatim (необов’язково) |

## Команди сервера

| Команда                                                                   | Призначення                                                           |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `pnpm dev`                                                                | сервер із перезапуском при змінах                                     |
| `pnpm start`                                                              | сервер без перезапуску                                                |
| `pnpm seed`                                                               | очистити базу й заповнити тестовими даними                            |
| `pnpm seed:players [--count 100]`                                         | додати згенерованих гравців з уподобаннями                            |
| `pnpm import:data <games\|preferences> <файл> [--user <нік>] [--dry-run]` | імпорт CSV або JSON (приклади в `data/`)                              |
| `pnpm scenario`                                                           | контрольний приклад                                                   |
| `pnpm bench`                                                              | вимірювання продуктивності на окремій базі `game_player_finder_bench` |
| `pnpm test`                                                               | автотести (Vitest)                                                    |
| `pnpm typecheck`                                                          | перевірка типів (спершу `pnpm codegen`)                               |
| `pnpm codegen`                                                            | генерація типів зі `src/schema.graphql`                               |
| `pnpm format`                                                             | форматування коду (Prettier)                                          |

## Команди клієнта (`client/`)

| Команда          | Призначення                                                          |
| ---------------- | -------------------------------------------------------------------- |
| `pnpm dev`       | сервер розробки, запити `/graphql` і `/covers` проксіюються на :4000 |
| `pnpm build`     | збирання в `client/dist`                                             |
| `pnpm typecheck` | перевірка типів                                                      |
