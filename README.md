# Snake Battle

2-player competitive snake game built with TypeScript and Canvas. Features power-ups, closing walls, wrap mode, combo scoring, round-based matches, and procedural audio.

## Play

```bash
npm install
npm run dev
```

**P1**: Arrow keys | **P2**: WASD | **Space**: Start/Continue | **Tab**: Options

## Features

- 4 power-ups: Shield, Speed Boost, Freeze, Reverse
- 3 food tiers: Normal (10pt), Gold (25pt), Diamond (50pt)
- Combo scoring (up to 8x multiplier)
- Closing walls that tighten the arena over time
- Wrap mode with portal edges
- Configurable match length (Best of 3/5/7)
- Procedural Web Audio sound effects
- Matrix rain background

## Architecture

```
src/
  types.ts          # Shared interfaces
  config.ts         # Named constants and data definitions
  core/             # Game state machine, input abstraction, event bus
  entities/         # Player, food, power-ups, arena
  systems/          # Collision detection, match management, particles
  rendering/        # Canvas renderer, screen overlays, matrix rain
  audio/            # Web Audio procedural sounds
  main.ts           # Entry point and wiring
```

Key design decisions:
- **Rendering is pure output** -- game logic separated from side effects
- **InputSource interface** -- keyboard now, extensible to AI/network later
- **Event bus** -- audio subscribes to game events, no direct coupling
- **Collision returns results** -- detection separated from response

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm test` | Run tests |
| `npm run test:watch` | Tests in watch mode |

## Stack

TypeScript (strict) / Vite / Vitest / ESLint / Prettier
