import { describe, it, expect } from 'vitest';
import { spawnPowerUp, applyPowerUp } from '../entities/power-ups.js';
import { createPlayer } from '../entities/player.js';
import { DEFAULT_OPTIONS, POWER_UP_TYPES, ALL_POWER_UP_TYPES } from '../config.js';

describe('spawnPowerUp', () => {
  it('returns null when power-ups disabled', () => {
    const opts = { ...DEFAULT_OPTIONS, powerUps: false };
    const result = spawnPowerUp(opts, [], { x: 0, y: 0 }, [], 30);
    expect(result).toBeNull();
  });

  it('returns null when all types disabled', () => {
    const opts = {
      ...DEFAULT_OPTIONS,
      powerUps: true,
      shield: false,
      speedBoost: false,
      freeze: false,
      reverse: false,
      drill: false,
      magnet: false,
      ghost: false,
      bomb: false,
      split: false,
    };
    const result = spawnPowerUp(opts, [], { x: 0, y: 0 }, [], 30);
    expect(result).toBeNull();
  });

  it('spawns a valid power-up when enabled', () => {
    const result = spawnPowerUp(DEFAULT_OPTIONS, [], { x: -1, y: -1 }, [], 30);
    expect(result).not.toBeNull();
    if (result) {
      expect(result.x).toBeGreaterThanOrEqual(0);
      expect(result.x).toBeLessThan(30);
      expect(ALL_POWER_UP_TYPES).toContain(result.type);
      expect(result.timer).toBeGreaterThan(0);
    }
  });
});

describe('applyPowerUp', () => {
  it('applies shield to the collecting player', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    const other = createPlayer(24, 15, -1, 0, 290, 'P2');
    applyPowerUp(p, other, POWER_UP_TYPES[0]); // shield
    expect(p.effects.shield).toBe(8);
    expect(other.effects.shield).toBe(0);
  });

  it('applies freeze to the other player', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    const other = createPlayer(24, 15, -1, 0, 290, 'P2');
    applyPowerUp(p, other, POWER_UP_TYPES[2]); // freeze
    expect(p.effects.freeze).toBe(0);
    expect(other.effects.freeze).toBe(4);
  });

  it('applies reverse to the other player', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    const other = createPlayer(24, 15, -1, 0, 290, 'P2');
    applyPowerUp(p, other, POWER_UP_TYPES[3]); // reverse
    expect(other.effects.reverse).toBe(3);
  });

  it('applies speed boost to the collecting player', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    const other = createPlayer(24, 15, -1, 0, 290, 'P2');
    applyPowerUp(p, other, POWER_UP_TYPES[1]); // speedBoost
    expect(p.effects.speedBoost).toBe(6);
  });
});
