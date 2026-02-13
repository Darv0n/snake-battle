import type { Point } from '../types.js';

export function isObstacle(obstacles: Point[], x: number, y: number): boolean {
  return obstacles.some((o) => o.x === x && o.y === y);
}

export function spawnObstacleRing(obstacles: Point[], border: number, gridSize: number): void {
  const b = border;
  if (b >= Math.floor(gridSize / 2) - 1) return;

  // Top and bottom rows
  for (let x = b; x < gridSize - b; x++) {
    if (!isObstacle(obstacles, x, b)) obstacles.push({ x, y: b });
    if (!isObstacle(obstacles, x, gridSize - 1 - b))
      obstacles.push({ x, y: gridSize - 1 - b });
  }
  // Left and right columns (excluding corners already done)
  for (let y = b + 1; y < gridSize - 1 - b; y++) {
    if (!isObstacle(obstacles, b, y)) obstacles.push({ x: b, y });
    if (!isObstacle(obstacles, gridSize - 1 - b, y))
      obstacles.push({ x: gridSize - 1 - b, y });
  }
}
