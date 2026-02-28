import type { Direction, MatchState, Player, Point } from '../types.js';
import { GRID } from '../config.js';

const DIRECTIONS: Direction[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

function isReverse(a: Direction, b: Direction): boolean {
  return a.x === -b.x && a.y === -b.y;
}

function resolvePos(x: number, y: number, state: MatchState): Point | null {
  if (x < 0 || x >= GRID || y < 0 || y >= GRID) {
    if (!state.wrapMode) return null;
    const minB = state.closingBorder;
    const maxB = GRID - state.closingBorder;
    const range = maxB - minB;
    if (range <= 1) return null;
    return {
      x: minB + (((x - minB) % range) + range) % range,
      y: minB + (((y - minB) % range) + range) % range,
    };
  }
  return { x, y };
}

function isSafe(
  x: number,
  y: number,
  state: MatchState,
  player: Player,
  other: Player,
): boolean {
  const pos = resolvePos(x, y, state);
  if (!pos) return false;
  const { x: px, y: py } = pos;

  // Obstacle check
  if (state.obstacles.some((o) => o.x === px && o.y === py)) return false;

  // Bomb proximity check — avoid cells within detonation radius of ticking bombs
  if (state.bombs.some((b) => Math.abs(b.x - px) <= 1 && Math.abs(b.y - py) <= 1 && b.timer <= 3)) return false;

  // Self body (exclude tail tip — it moves away next tick unless food eaten)
  for (let i = 0; i < player.snake.length - 1; i++) {
    if (player.snake[i].x === px && player.snake[i].y === py) return false;
  }

  // Other body
  if (other.alive) {
    for (const seg of other.snake) {
      if (seg.x === px && seg.y === py) return false;
    }
  }

  return true;
}

function getSafeDirs(
  head: Point,
  currentDir: Direction,
  state: MatchState,
  player: Player,
  other: Player,
): Direction[] {
  return DIRECTIONS.filter((d) => {
    if (isReverse(d, currentDir)) return false;
    return isSafe(head.x + d.x, head.y + d.y, state, player, other);
  });
}

function manhattanToFood(head: Point, dir: Direction, food: Point): number {
  const nx = head.x + dir.x;
  const ny = head.y + dir.y;
  return Math.abs(nx - food.x) + Math.abs(ny - food.y);
}

/** Find the nearest non-poison food from the foods array, falling back to legacy food */
function getNearestFood(head: Point, state: MatchState): Point {
  if (state.foods.length === 0) return state.food;
  let best = state.foods[0];
  let bestDist = Math.abs(head.x - best.x) + Math.abs(head.y - best.y);
  for (let i = 1; i < state.foods.length; i++) {
    const f = state.foods[i];
    // Skip poison food
    if (f.type.shrinkOnEat) continue;
    const d = Math.abs(head.x - f.x) + Math.abs(head.y - f.y);
    if (d < bestDist) { bestDist = d; best = f; }
  }
  return { x: best.x, y: best.y };
}

// ---- Flood fill: count reachable cells from a position ----
function floodFillCount(
  startX: number,
  startY: number,
  state: MatchState,
  player: Player,
  other: Player,
  maxCells: number,
): number {
  const visited = new Set<number>();
  const queue: Point[] = [];
  const key = (x: number, y: number) => y * GRID + x;

  const startPos = resolvePos(startX, startY, state);
  if (!startPos) return 0;

  visited.add(key(startPos.x, startPos.y));
  queue.push(startPos);
  let count = 0;

  while (queue.length > 0 && count < maxCells) {
    const p = queue.shift()!;
    count++;
    for (const d of DIRECTIONS) {
      const nx = p.x + d.x;
      const ny = p.y + d.y;
      const resolved = resolvePos(nx, ny, state);
      if (!resolved) continue;
      const k = key(resolved.x, resolved.y);
      if (visited.has(k)) continue;
      if (!isSafe(nx, ny, state, player, other)) continue;
      visited.add(k);
      queue.push(resolved);
    }
  }

  return count;
}

// ---- BFS: find direction toward a target ----
function bfsToward(
  head: Point,
  target: Point,
  currentDir: Direction,
  state: MatchState,
  player: Player,
  other: Player,
  maxSteps: number,
): Direction | null {
  const visited = new Set<number>();
  const key = (x: number, y: number) => y * GRID + x;
  const queue: Array<{ pos: Point; firstDir: Direction; depth: number }> = [];

  visited.add(key(head.x, head.y));

  // Seed with safe neighbors
  for (const d of DIRECTIONS) {
    if (isReverse(d, currentDir)) continue;
    const nx = head.x + d.x;
    const ny = head.y + d.y;
    if (!isSafe(nx, ny, state, player, other)) continue;
    const resolved = resolvePos(nx, ny, state);
    if (!resolved) continue;
    if (resolved.x === target.x && resolved.y === target.y) return d;
    visited.add(key(resolved.x, resolved.y));
    queue.push({ pos: resolved, firstDir: d, depth: 1 });
  }

  while (queue.length > 0) {
    const { pos, firstDir, depth } = queue.shift()!;
    if (depth >= maxSteps) continue;
    for (const d of DIRECTIONS) {
      const nx = pos.x + d.x;
      const ny = pos.y + d.y;
      const resolved = resolvePos(nx, ny, state);
      if (!resolved) continue;
      const k = key(resolved.x, resolved.y);
      if (visited.has(k)) continue;
      if (!isSafe(nx, ny, state, player, other)) continue;
      if (resolved.x === target.x && resolved.y === target.y) return firstDir;
      visited.add(k);
      queue.push({ pos: resolved, firstDir, depth: depth + 1 });
    }
  }

  return null;
}

// ---- Easy AI: random safe dir, sometimes aims for food ----
function easyAI(
  head: Point,
  currentDir: Direction,
  state: MatchState,
  player: Player,
  other: Player,
): Direction | null {
  const safe = getSafeDirs(head, currentDir, state, player, other);
  if (safe.length === 0) return null;

  // 40% chance to aim for food
  if (Math.random() < 0.4) {
    const targetFood = getNearestFood(head, state);
    safe.sort((a, b) => manhattanToFood(head, a, targetFood) - manhattanToFood(head, b, targetFood));
    return safe[0];
  }

  return safe[Math.floor(Math.random() * safe.length)];
}

// ---- Medium AI: aim for food, avoid dead ends ----
function mediumAI(
  head: Point,
  currentDir: Direction,
  state: MatchState,
  player: Player,
  other: Player,
): Direction | null {
  const safe = getSafeDirs(head, currentDir, state, player, other);
  if (safe.length === 0) return null;
  if (safe.length === 1) return safe[0];

  // Score each direction: reachable space + food proximity
  const targetFood = getNearestFood(head, state);
  const scored = safe.map((d) => {
    const nx = head.x + d.x;
    const ny = head.y + d.y;
    const space = floodFillCount(nx, ny, state, player, other, 50);
    const dist = manhattanToFood(head, d, targetFood);
    // Prioritize space (survive) then food (score)
    return { dir: d, score: space * 2 - dist };
  });

  scored.sort((a, b) => b.score - a.score);

  // Small random factor: 15% chance to pick second best
  if (scored.length > 1 && Math.random() < 0.15) return scored[1].dir;
  return scored[0].dir;
}

// ---- Hard AI: BFS pathfinding, space denial ----
function hardAI(
  head: Point,
  currentDir: Direction,
  state: MatchState,
  player: Player,
  other: Player,
): Direction | null {
  const safe = getSafeDirs(head, currentDir, state, player, other);
  if (safe.length === 0) return null;
  if (safe.length === 1) return safe[0];

  // Try BFS to food
  const hardTargetFood = getNearestFood(head, state);
  const foodDir = bfsToward(head, hardTargetFood, currentDir, state, player, other, 200);

  // Also check BFS to closest power-up
  let puDir: Direction | null = null;
  if (state.powerUps.length > 0) {
    let closestPu = state.powerUps[0];
    let closestDist = Math.abs(head.x - closestPu.x) + Math.abs(head.y - closestPu.y);
    for (let i = 1; i < state.powerUps.length; i++) {
      const d = Math.abs(head.x - state.powerUps[i].x) + Math.abs(head.y - state.powerUps[i].y);
      if (d < closestDist) { closestDist = d; closestPu = state.powerUps[i]; }
    }
    puDir = bfsToward(
      head,
      { x: closestPu.x, y: closestPu.y },
      currentDir,
      state,
      player,
      other,
      200,
    );
  }

  // Score each safe direction
  const scored = safe.map((d) => {
    const nx = head.x + d.x;
    const ny = head.y + d.y;
    const space = floodFillCount(nx, ny, state, player, other, 100);
    let score = space * 3;

    // BFS food path bonus
    if (foodDir && d.x === foodDir.x && d.y === foodDir.y) score += 80;

    // Power-up bonus (if close and valuable)
    if (puDir && d.x === puDir.x && d.y === puDir.y) score += 50;

    // Food manhattan bonus
    const dist = manhattanToFood(head, d, hardTargetFood);
    score -= dist;

    // Opponent proximity: if we're longer, prefer cutting toward them
    if (other.alive && player.snake.length > other.snake.length + 2) {
      const otherHead = other.snake[0];
      const distToOther = Math.abs(nx - otherHead.x) + Math.abs(ny - otherHead.y);
      if (distToOther < 8) score += 20 - distToOther * 2;
    }

    return { dir: d, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // 5% random suboptimal to feel human
  if (scored.length > 1 && Math.random() < 0.05) return scored[1].dir;
  return scored[0].dir;
}

// ---- God AI: near-perfect play, aggressive space denial, deep lookahead ----
function godAI(
  head: Point,
  currentDir: Direction,
  state: MatchState,
  player: Player,
  other: Player,
): Direction | null {
  const safe = getSafeDirs(head, currentDir, state, player, other);
  if (safe.length === 0) return null;
  if (safe.length === 1) return safe[0];

  // Deep BFS to food and closest power-up
  const godTargetFood = getNearestFood(head, state);
  const foodDir = bfsToward(head, godTargetFood, currentDir, state, player, other, 400);

  let puDir: Direction | null = null;
  let closestPuType: string | null = null;
  if (state.powerUps.length > 0) {
    let closestPu = state.powerUps[0];
    let closestDist = Math.abs(head.x - closestPu.x) + Math.abs(head.y - closestPu.y);
    for (let i = 1; i < state.powerUps.length; i++) {
      const d = Math.abs(head.x - state.powerUps[i].x) + Math.abs(head.y - state.powerUps[i].y);
      if (d < closestDist) { closestDist = d; closestPu = state.powerUps[i]; }
    }
    closestPuType = closestPu.type.name;
    puDir = bfsToward(
      head,
      { x: closestPu.x, y: closestPu.y },
      currentDir,
      state,
      player,
      other,
      400,
    );
  }

  // BFS toward opponent head for cutting
  let cutDir: Direction | null = null;
  if (other.alive) {
    cutDir = bfsToward(head, other.snake[0], currentDir, state, player, other, 400);
  }

  const scored = safe.map((d) => {
    const nx = head.x + d.x;
    const ny = head.y + d.y;

    // Deep flood fill for survival
    const space = floodFillCount(nx, ny, state, player, other, 250);
    let score = space * 5;

    // BFS food path bonus
    if (foodDir && d.x === foodDir.x && d.y === foodDir.y) score += 120;

    // Power-up bonus — prioritize shield and drill
    if (puDir && d.x === puDir.x && d.y === puDir.y) {
      let puValue = 60;
      if (closestPuType) {
        if (closestPuType === 'shield' || closestPuType === 'drill') puValue = 100;
        if (closestPuType === 'freeze') puValue = 80;
      }
      score += puValue;
    }

    // Food manhattan bonus
    const dist = manhattanToFood(head, d, godTargetFood);
    score -= dist * 1.5;

    // Aggressive space denial — when longer, cut toward opponent
    if (other.alive) {
      const otherHead = other.snake[0];
      const distToOther = Math.abs(nx - otherHead.x) + Math.abs(ny - otherHead.y);

      if (player.snake.length > other.snake.length) {
        // Actively cut toward opponent
        if (cutDir && d.x === cutDir.x && d.y === cutDir.y) score += 40;
        if (distToOther < 10) score += 30 - distToOther * 3;
      }

      // Predict opponent's next move — avoid landing where they'll be
      const otherNext = {
        x: otherHead.x + other.dir.x,
        y: otherHead.y + other.dir.y,
      };
      if (nx === otherNext.x && ny === otherNext.y) score -= 200;
    }

    // Multi-step lookahead: check if next 2 moves have safe options
    let futureSpace = 0;
    for (const d2 of DIRECTIONS) {
      if (isReverse(d2, d)) continue;
      const fx = nx + d2.x;
      const fy = ny + d2.y;
      if (isSafe(fx, fy, state, player, other)) {
        futureSpace++;
        // Third step
        for (const d3 of DIRECTIONS) {
          if (isReverse(d3, d2)) continue;
          if (isSafe(fx + d3.x, fy + d3.y, state, player, other)) futureSpace++;
        }
      }
    }
    score += futureSpace * 3;

    // Center preference when space is tight
    const centerDist = Math.abs(nx - GRID / 2) + Math.abs(ny - GRID / 2);
    if (space < 50) score -= centerDist * 2;

    return { dir: d, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Zero randomness — always optimal
  return scored[0].dir;
}

// ---- Public interface ----
export function computeAIDirection(
  state: MatchState,
  player: Player,
  other: Player,
  difficulty: number,
): Direction | null {
  const head = player.snake[0];

  switch (difficulty) {
    case 0:
      return easyAI(head, player.dir, state, player, other);
    case 1:
      return mediumAI(head, player.dir, state, player, other);
    case 2:
      return hardAI(head, player.dir, state, player, other);
    case 3:
      return godAI(head, player.dir, state, player, other);
    default:
      return mediumAI(head, player.dir, state, player, other);
  }
}
