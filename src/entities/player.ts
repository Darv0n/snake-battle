import type { Direction, Player } from '../types.js';
import { INITIAL_SNAKE_LENGTH } from '../config.js';

export function createPlayer(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  baseHue: number,
  name: string,
): Player {
  const dir: Direction = { x: dirX as Direction['x'], y: dirY as Direction['y'] };
  return {
    snake: Array.from({ length: INITIAL_SNAKE_LENGTH }, (_, i) => ({
      x: startX - i * dirX,
      y: startY - i * dirY,
    })),
    dir,
    nextDir: { ...dir },
    score: 0,
    hue: baseHue,
    baseHue,
    alive: true,
    combo: 0,
    comboTimer: 0,
    name,
    effects: { shield: 0, speedBoost: 0, freeze: 0, reverse: 0 },
  };
}
