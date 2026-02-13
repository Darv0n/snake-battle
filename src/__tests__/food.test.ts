import { describe, it, expect } from 'vitest';
import { placeFood, pickFoodType } from '../entities/food.js';
import { FOOD_TYPES } from '../config.js';

describe('placeFood', () => {
  it('returns a valid position within the grid', () => {
    const food = placeFood(30, [], null, []);
    expect(food.x).toBeGreaterThanOrEqual(0);
    expect(food.x).toBeLessThan(30);
    expect(food.y).toBeGreaterThanOrEqual(0);
    expect(food.y).toBeLessThan(30);
  });

  it('avoids snake segments', () => {
    // Fill almost entire grid with snake segments
    const segments = [];
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        if (x === 4 && y === 4) continue; // leave one open
        segments.push({ x, y });
      }
    }
    const food = placeFood(5, segments, null, []);
    // Should land on the only open spot or at least not on a segment
    const onSegment = segments.some((s) => s.x === food.x && s.y === food.y);
    expect(onSegment).toBe(false);
  });

  it('avoids obstacles', () => {
    const obstacles = [{ x: 0, y: 0 }];
    // Run multiple times to statistically verify
    for (let i = 0; i < 50; i++) {
      const food = placeFood(2, [], null, obstacles);
      if (food.x === 0 && food.y === 0) {
        // Should not land on obstacle
        expect(true).toBe(false);
      }
    }
  });
});

describe('pickFoodType', () => {
  it('always returns a valid food type', () => {
    for (let i = 0; i < 100; i++) {
      const ft = pickFoodType();
      expect(FOOD_TYPES).toContain(ft);
    }
  });
});
