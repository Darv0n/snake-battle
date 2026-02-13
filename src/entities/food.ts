import type { FoodType, Point, PowerUp } from '../types.js';
import { FOOD_TYPES, FOOD_DIAMOND_CHANCE, FOOD_GOLD_CHANCE } from '../config.js';

export function pickFoodType(): FoodType {
  const r = Math.random();
  if (r < FOOD_DIAMOND_CHANCE) return FOOD_TYPES[2];
  if (r < FOOD_GOLD_CHANCE) return FOOD_TYPES[1];
  return FOOD_TYPES[0];
}

export function placeFood(
  gridSize: number,
  segments: Point[],
  powerUp: PowerUp | null,
  obstacles: Point[],
): Point {
  let attempts = 0;
  while (attempts < 1000) {
    const food = {
      x: Math.floor(Math.random() * gridSize),
      y: Math.floor(Math.random() * gridSize),
    };
    if (segments.some((s) => s.x === food.x && s.y === food.y)) {
      attempts++;
      continue;
    }
    if (powerUp && food.x === powerUp.x && food.y === powerUp.y) {
      attempts++;
      continue;
    }
    if (obstacles.some((o) => o.x === food.x && o.y === food.y)) {
      attempts++;
      continue;
    }
    return food;
  }
  // Fallback — should be unreachable with a 30x30 grid
  return { x: 0, y: 0 };
}
