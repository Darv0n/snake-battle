import type { FoodType, FoodItem, Point, PowerUp } from '../types.js';
import { FOOD_TYPES, FOOD_DIAMOND_CHANCE, FOOD_GOLD_CHANCE, POISON_SPAWN_CHANCE, MAX_FOOD } from '../config.js';

export function pickFoodType(): FoodType {
  const r = Math.random();
  if (r < POISON_SPAWN_CHANCE) return FOOD_TYPES[3]; // Poison
  if (r < POISON_SPAWN_CHANCE + FOOD_DIAMOND_CHANCE) return FOOD_TYPES[2]; // Diamond
  if (r < POISON_SPAWN_CHANCE + FOOD_GOLD_CHANCE) return FOOD_TYPES[1]; // Gold
  return FOOD_TYPES[0]; // Normal
}

export function placeFood(
  gridSize: number,
  segments: Point[],
  powerUps: PowerUp[],
  obstacles: Point[],
  existingFoods: FoodItem[] = [],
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
    if (powerUps.some((p) => p.x === food.x && p.y === food.y)) {
      attempts++;
      continue;
    }
    if (obstacles.some((o) => o.x === food.x && o.y === food.y)) {
      attempts++;
      continue;
    }
    if (existingFoods.some((f) => f.x === food.x && f.y === food.y)) {
      attempts++;
      continue;
    }
    return food;
  }
  // Fallback
  return { x: 0, y: 0 };
}

/** Spawn a new FoodItem at a random valid position */
export function spawnFoodItem(
  gridSize: number,
  segments: Point[],
  powerUps: PowerUp[],
  obstacles: Point[],
  existingFoods: FoodItem[],
): FoodItem {
  const pos = placeFood(gridSize, segments, powerUps, obstacles, existingFoods);
  const type = pickFoodType();
  return { x: pos.x, y: pos.y, type };
}

export { MAX_FOOD };
