import type { CollisionResult, Point } from '../types.js';

export function checkWallCollision(
  head: Point,
  gridSize: number,
  wrapMode: boolean,
  closingBorder: number,
): CollisionResult {
  if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize) {
    if (wrapMode) {
      const minB = closingBorder;
      const maxB = gridSize - closingBorder;
      const range = maxB - minB;
      if (range > 1) {
        return {
          type: 'wrapped',
          head: {
            x: minB + (((head.x - minB) % range) + range) % range,
            y: minB + (((head.y - minB) % range) + range) % range,
          },
        };
      }
      return { type: 'wall', head };
    }
    return { type: 'wall', head };
  }
  return { type: 'none' };
}

export function checkObstacleCollision(head: Point, obstacles: Point[]): boolean {
  return obstacles.some((o) => o.x === head.x && o.y === head.y);
}

export function checkSelfCollision(head: Point, snake: Point[]): boolean {
  return snake.some((s) => s.x === head.x && s.y === head.y);
}

export function checkOtherCollision(head: Point, otherSnake: Point[]): boolean {
  return otherSnake.some((s) => s.x === head.x && s.y === head.y);
}
