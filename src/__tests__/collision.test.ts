import { describe, it, expect } from 'vitest';
import {
  checkWallCollision,
  checkObstacleCollision,
  checkSelfCollision,
  checkOtherCollision,
} from '../systems/collision.js';

describe('checkWallCollision', () => {
  it('returns none for valid position', () => {
    const result = checkWallCollision({ x: 5, y: 5 }, 30, false, 0);
    expect(result.type).toBe('none');
  });

  it('returns wall for out-of-bounds left', () => {
    const result = checkWallCollision({ x: -1, y: 5 }, 30, false, 0);
    expect(result.type).toBe('wall');
  });

  it('returns wall for out-of-bounds right', () => {
    const result = checkWallCollision({ x: 30, y: 5 }, 30, false, 0);
    expect(result.type).toBe('wall');
  });

  it('returns wall for out-of-bounds top', () => {
    const result = checkWallCollision({ x: 5, y: -1 }, 30, false, 0);
    expect(result.type).toBe('wall');
  });

  it('returns wall for out-of-bounds bottom', () => {
    const result = checkWallCollision({ x: 5, y: 30 }, 30, false, 0);
    expect(result.type).toBe('wall');
  });

  it('returns wrapped with correct coordinates in wrap mode', () => {
    const result = checkWallCollision({ x: -1, y: 5 }, 30, true, 0);
    expect(result.type).toBe('wrapped');
    if (result.type === 'wrapped') {
      expect(result.head.x).toBe(29);
      expect(result.head.y).toBe(5);
    }
  });

  it('wraps respecting closing border', () => {
    const result = checkWallCollision({ x: -1, y: 5 }, 30, true, 2);
    expect(result.type).toBe('wrapped');
    if (result.type === 'wrapped') {
      // minB=2, maxB=28, range=26
      // x = 2 + ((-1-2) % 26 + 26) % 26 = 2 + 23 = 25
      expect(result.head.x).toBe(25);
    }
  });

  it('returns wall when wrap range is 1 or less', () => {
    // border=15 with grid=30 => range = 30-30 = 0, so range <= 1 => wall
    const result = checkWallCollision({ x: -1, y: 5 }, 30, true, 15);
    expect(result.type).toBe('wall');
  });
});

describe('checkObstacleCollision', () => {
  it('returns false for empty obstacles', () => {
    expect(checkObstacleCollision({ x: 5, y: 5 }, [])).toBe(false);
  });

  it('returns true when hitting obstacle', () => {
    expect(checkObstacleCollision({ x: 5, y: 5 }, [{ x: 5, y: 5 }])).toBe(true);
  });

  it('returns false when not hitting obstacle', () => {
    expect(checkObstacleCollision({ x: 5, y: 5 }, [{ x: 6, y: 5 }])).toBe(false);
  });
});

describe('checkSelfCollision', () => {
  it('returns true when head matches body segment', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ];
    expect(checkSelfCollision({ x: 4, y: 5 }, snake)).toBe(true);
  });

  it('returns false for clear path', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
    ];
    expect(checkSelfCollision({ x: 6, y: 5 }, snake)).toBe(false);
  });
});

describe('checkOtherCollision', () => {
  it('returns true when hitting other snake', () => {
    const other = [
      { x: 10, y: 10 },
      { x: 11, y: 10 },
    ];
    expect(checkOtherCollision({ x: 10, y: 10 }, other)).toBe(true);
  });
});
