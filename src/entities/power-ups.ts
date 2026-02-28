import type { Bomb, EffectName, GameOptions, MatchState, Player, Point, PowerUp, PowerUpType } from '../types.js';
import { ALL_POWER_UP_TYPES, POWERUP_DESPAWN_TIME, BOMB_TIMER, GRID } from '../config.js';
import { spawnParticles } from '../systems/particles.js';

export function spawnPowerUp(
  opts: GameOptions,
  segments: Point[],
  food: Point,
  obstacles: Point[],
  gridSize: number,
  existingPowerUps: PowerUp[] = [],
): PowerUp | null {
  if (!opts.powerUps) return null;

  const enabledTypes = ALL_POWER_UP_TYPES.filter((t) => opts[t.name] as boolean);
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
    if (existingPowerUps.some((p) => p.x === x && p.y === y)) {
      attempts++;
      continue;
    }
    return { x, y, type, timer: POWERUP_DESPAWN_TIME };
  }
  return null;
}

/** Returns true if this is an instant power-up (bomb/split) */
export function isInstantPowerUp(type: PowerUpType): boolean {
  return type.name === 'bomb' || type.name === 'split';
}

export function applyPowerUp(player: Player, other: Player, type: PowerUpType): void {
  // Duration-based self-targeting effects
  const selfEffects: EffectName[] = ['shield', 'speedBoost', 'drill', 'magnet', 'ghost'];
  if (selfEffects.includes(type.name as EffectName)) {
    player.effects[type.name as EffectName] = type.duration;
    return;
  }
  // Opponent-targeting effects
  if (type.name === 'freeze') { other.effects.freeze = type.duration; return; }
  if (type.name === 'reverse') { other.effects.reverse = type.duration; return; }
  // Instant effects (bomb/split) handled separately via applyInstantPowerUp
}

/** Apply instant power-up effects: bomb drops at tail, split shoots projectile */
export function applyInstantPowerUp(
  player: Player,
  type: PowerUpType,
  state: MatchState,
): void {
  if (type.name === 'bomb') {
    const tail = player.snake[player.snake.length - 1];
    state.bombs.push({
      x: tail.x,
      y: tail.y,
      timer: BOMB_TIMER,
      owner: player.name,
    });
  } else if (type.name === 'split') {
    const head = player.snake[0];
    state.projectiles.push({
      x: head.x + player.dir.x,
      y: head.y + player.dir.y,
      dir: { ...player.dir },
      life: 15,
      owner: player.name,
    });
  }
}

export function updateBombs(state: MatchState): void {
  for (let i = state.bombs.length - 1; i >= 0; i--) {
    state.bombs[i].timer--;
    if (state.bombs[i].timer <= 0) {
      const bomb = state.bombs[i];
      state.bombs.splice(i, 1);
      detonateBomb(bomb, state);
    }
  }
}

function detonateBomb(bomb: Bomb, state: MatchState): void {
  const { x, y } = bomb;
  // Remove obstacles in 3x3 area
  for (let oi = state.obstacles.length - 1; oi >= 0; oi--) {
    const o = state.obstacles[oi];
    if (Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1) {
      state.obstacles.splice(oi, 1);
    }
  }

  // Spawn explosion particles
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      spawnParticles(state.particles, x + dx, y + dy, '#ff3300', 8);
    }
  }
  state.shakeAmount = 10;
}

export function updateProjectiles(state: MatchState): void {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.x += p.dir.x;
    p.y += p.dir.y;
    p.life--;
    if (p.life <= 0 || p.x < 0 || p.x >= GRID || p.y < 0 || p.y >= GRID) {
      state.projectiles.splice(i, 1);
    }
  }
}

