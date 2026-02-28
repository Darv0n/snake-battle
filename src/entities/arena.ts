import type { Obstacle } from '../types.js';
import { WALL_LIFE } from '../config.js';

export function isObstacle(obstacles: Obstacle[], x: number, y: number): boolean {
  return obstacles.some((o) => o.x === x && o.y === y);
}

export function spawnObstacleRing(obstacles: Obstacle[], border: number, gridSize: number): void {
  const b = border;
  if (b >= Math.floor(gridSize / 2) - 1) return;

  // Inner rings get shorter life — dissolve first (inside-out fade)
  const life = Math.max(80, Math.round(WALL_LIFE * (1 - border * 0.08)));

  // Top and bottom rows
  for (let x = b; x < gridSize - b; x++) {
    if (!isObstacle(obstacles, x, b)) obstacles.push({ x, y: b, life, ring: b });
    if (!isObstacle(obstacles, x, gridSize - 1 - b))
      obstacles.push({ x, y: gridSize - 1 - b, life, ring: b });
  }
  // Left and right columns (excluding corners already done)
  for (let y = b + 1; y < gridSize - 1 - b; y++) {
    if (!isObstacle(obstacles, b, y)) obstacles.push({ x: b, y, life, ring: b });
    if (!isObstacle(obstacles, gridSize - 1 - b, y))
      obstacles.push({ x: gridSize - 1 - b, y, life, ring: b });
  }
}

/**
 * Spawn a maze ring — like a solid ring but with connected corridors.
 *
 * Each side has 2 gaps (3 cells wide, symmetric). Gap positions shift by
 * 1 cell per ring so adjacent rings always overlap by 2 cells, forming
 * continuous diagonal tunnels through the wall layers. Players can navigate
 * these corridors to move between the outer and inner areas.
 *
 * Horizontal corridors (top/bottom) and vertical corridors (left/right)
 * shift at different rates to create varied maze geometry.
 */
export function spawnMazeRing(obstacles: Obstacle[], border: number, gridSize: number): void {
  const b = border;
  if (b >= Math.floor(gridSize / 2) - 1) return;

  const life = Math.max(80, Math.round(WALL_LIFE * (1 - border * 0.08)));
  const center = gridSize / 2;
  const gapW = 3;

  // --- Horizontal corridors (gaps in top/bottom walls) ---
  // Start ~7 cells from center, shift 1 per ring inward. Symmetric pair.
  const hBase = Math.floor(center) - 7;
  const hMaxShift = Math.floor(center) - hBase - gapW;
  const hShift = Math.min(border, hMaxShift);
  const hGap1 = hBase + hShift;
  const hGap2 = gridSize - 1 - hBase - hShift - gapW + 1;

  // --- Vertical corridors (gaps in left/right walls) ---
  // Same base but shift every OTHER ring for different rhythm.
  const vBase = Math.floor(center) - 7;
  const vMaxShift = Math.floor(center) - vBase - gapW;
  const vShift = Math.min(Math.floor(border / 2), vMaxShift);
  const vGap1 = vBase + vShift;
  const vGap2 = gridSize - 1 - vBase - vShift - gapW + 1;

  const inHGap = (x: number) =>
    (x >= hGap1 && x < hGap1 + gapW) || (x >= hGap2 && x < hGap2 + gapW);
  const inVGap = (y: number) =>
    (y >= vGap1 && y < vGap1 + gapW) || (y >= vGap2 && y < vGap2 + gapW);

  // Top and bottom rows (with corridor gaps)
  for (let x = b; x < gridSize - b; x++) {
    if (!inHGap(x)) {
      if (!isObstacle(obstacles, x, b)) obstacles.push({ x, y: b, life, ring: b });
      if (!isObstacle(obstacles, x, gridSize - 1 - b))
        obstacles.push({ x, y: gridSize - 1 - b, life, ring: b });
    }
  }
  // Left and right columns (with corridor gaps, excluding corners)
  for (let y = b + 1; y < gridSize - 1 - b; y++) {
    if (!inVGap(y)) {
      if (!isObstacle(obstacles, b, y)) obstacles.push({ x: b, y, life, ring: b });
      if (!isObstacle(obstacles, gridSize - 1 - b, y))
        obstacles.push({ x: gridSize - 1 - b, y, life, ring: b });
    }
  }
}
