import { describe, it, expect } from 'vitest';
import { isObstacle, spawnObstacleRing } from '../entities/arena.js';
import type { Obstacle } from '../types.js';

describe('isObstacle', () => {
  it('returns false for empty obstacles', () => {
    expect(isObstacle([], 5, 5)).toBe(false);
  });

  it('returns true for matching position', () => {
    expect(isObstacle([{ x: 5, y: 5, life: 250, ring: 0 }], 5, 5)).toBe(true);
  });

  it('returns false for non-matching position', () => {
    expect(isObstacle([{ x: 5, y: 5, life: 250, ring: 0 }], 6, 5)).toBe(false);
  });
});

describe('spawnObstacleRing', () => {
  it('spawns the outer border ring', () => {
    const obstacles: Obstacle[] = [];
    spawnObstacleRing(obstacles, 0, 10);
    // Border 0 should create the perimeter of a 10x10 grid
    // Top: 10, Bottom: 10, Left: 8 (excluding corners), Right: 8
    // Total: 10 + 10 + 8 + 8 = 36
    expect(obstacles.length).toBe(36);
  });

  it('spawns second ring inside first', () => {
    const obstacles: Obstacle[] = [];
    spawnObstacleRing(obstacles, 0, 10);
    const firstCount = obstacles.length;
    spawnObstacleRing(obstacles, 1, 10);
    // Second ring: 8 + 8 + 6 + 6 = 28
    expect(obstacles.length - firstCount).toBe(28);
  });

  it('does not create duplicates', () => {
    const obstacles: Obstacle[] = [];
    spawnObstacleRing(obstacles, 0, 10);
    const count = obstacles.length;
    spawnObstacleRing(obstacles, 0, 10); // same ring again
    expect(obstacles.length).toBe(count); // no duplicates
  });

  it('stops when border too large', () => {
    const obstacles: Obstacle[] = [];
    spawnObstacleRing(obstacles, 4, 10); // 4 >= floor(10/2) - 1 = 4
    expect(obstacles.length).toBe(0);
  });
});
