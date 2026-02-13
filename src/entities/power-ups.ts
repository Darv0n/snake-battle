import type { GameOptions, Player, Point, PowerUp, PowerUpType } from '../types.js';
import { POWER_UP_TYPES, POWERUP_DESPAWN_TIME } from '../config.js';

export function spawnPowerUp(
  opts: GameOptions,
  segments: Point[],
  food: Point,
  obstacles: Point[],
  gridSize: number,
): PowerUp | null {
  if (!opts.powerUps) return null;

  const enabledTypes = POWER_UP_TYPES.filter((t) => opts[t.name] as boolean);
  if (enabledTypes.length === 0) return null;

  const type = enabledTypes[Math.floor(Math.random() * enabledTypes.length)];
  let attempts = 0;

  while (attempts < 1000) {
    const x = Math.floor(Math.random() * gridSize);
    const y = Math.floor(Math.random() * gridSize);
    if (segments.some((s) => s.x === x && s.y === y)) {
      attempts++;
      continue;
    }
    if (food.x === x && food.y === y) {
      attempts++;
      continue;
    }
    if (obstacles.some((o) => o.x === x && o.y === y)) {
      attempts++;
      continue;
    }
    return { x, y, type, timer: POWERUP_DESPAWN_TIME };
  }
  return null;
}

export function applyPowerUp(player: Player, other: Player, type: PowerUpType): void {
  if (type.name === 'shield') player.effects.shield = type.duration;
  else if (type.name === 'speedBoost') player.effects.speedBoost = type.duration;
  else if (type.name === 'freeze') other.effects.freeze = type.duration;
  else if (type.name === 'reverse') other.effects.reverse = type.duration;
}
