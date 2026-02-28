import { describe, it, expect } from 'vitest';
import { createPlayer } from '../entities/player.js';
import { applyDirection } from '../core/input.js';

describe('createPlayer', () => {
  it('creates player with correct initial snake', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    expect(p.snake).toHaveLength(4);
    expect(p.snake[0]).toEqual({ x: 5, y: 15 }); // head
    expect(p.snake[3]).toEqual({ x: 2, y: 15 }); // tail
  });

  it('creates player facing left', () => {
    const p = createPlayer(24, 15, -1, 0, 290, 'P2');
    expect(p.dir).toEqual({ x: -1, y: 0 });
    expect(p.snake[0]).toEqual({ x: 24, y: 15 });
    expect(p.snake[3]).toEqual({ x: 27, y: 15 });
  });

  it('initializes effects to zero', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    expect(p.effects).toEqual({ shield: 0, speedBoost: 0, freeze: 0, reverse: 0, drill: 0, magnet: 0, ghost: 0 });
  });

  it('initializes prevSnake as copy of snake', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    expect(p.prevSnake).toHaveLength(p.snake.length);
    expect(p.prevSnake).toEqual(p.snake);
    // Verify it's a copy, not same reference
    expect(p.prevSnake).not.toBe(p.snake);
    expect(p.prevSnake[0]).not.toBe(p.snake[0]);
  });

  it('starts alive with zero score', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    expect(p.alive).toBe(true);
    expect(p.score).toBe(0);
    expect(p.combo).toBe(0);
  });
});

describe('applyDirection', () => {
  it('sets nextDir for valid direction', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    applyDirection(p, { x: 0, y: -1 });
    expect(p.nextDir).toEqual({ x: 0, y: -1 });
  });

  it('prevents 180-degree reversal', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    applyDirection(p, { x: -1, y: 0 }); // opposite of current dir
    expect(p.nextDir).toEqual({ x: 1, y: 0 }); // unchanged
  });

  it('does not change direction for dead player', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    p.alive = false;
    applyDirection(p, { x: 0, y: -1 });
    expect(p.nextDir).toEqual({ x: 1, y: 0 }); // unchanged
  });

  it('reverses input when reverse effect active', () => {
    const p = createPlayer(5, 15, 1, 0, 180, 'P1');
    p.effects.reverse = 3;
    applyDirection(p, { x: 0, y: -1 }); // up becomes down
    // -0 is functionally equivalent to 0 for grid movement
    expect(p.nextDir.x + 0).toBe(0);
    expect(p.nextDir.y).toBe(1);
  });
});
