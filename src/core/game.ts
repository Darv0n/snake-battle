import type { GameOptions, GameState, MatchState, Point, Player } from '../types.js';
import {
  GRID,
  SPEED_VALUES,
  ROUND_VALUES,
  POWERUP_SPAWN_INTERVAL,
  OBSTACLE_START_DELAY,
  OBSTACLE_CLOSE_RATE,
  MIN_SPEED,
  SPEED_BOOST_MULTIPLIER,
  MIN_BOOSTED_SPEED,
  DEFAULT_OPTIONS,
} from '../config.js';
import { EventBus } from './events.js';
import { createPlayer } from '../entities/player.js';
import { placeFood, pickFoodType } from '../entities/food.js';
import { spawnPowerUp, applyPowerUp } from '../entities/power-ups.js';
import { spawnObstacleRing } from '../entities/arena.js';
import {
  checkWallCollision,
  checkObstacleCollision,
  checkSelfCollision,
  checkOtherCollision,
} from '../systems/collision.js';
import { spawnParticles, spawnFloatingText } from '../systems/particles.js';
import { P1_START_X, P2_START_X, START_Y, P1_HUE, P2_HUE } from '../config.js';

export class Game {
  state: MatchState;
  opts: GameOptions;
  events: EventBus;

  constructor() {
    this.opts = { ...DEFAULT_OPTIONS };
    this.events = new EventBus();
    this.state = this.createInitialState();
  }

  private createInitialState(): MatchState {
    const p1 = createPlayer(P1_START_X, START_Y, 1, 0, P1_HUE, 'P1');
    const p2 = createPlayer(P2_START_X, START_Y, -1, 0, P2_HUE, 'P2');
    return {
      p1,
      p2,
      food: { x: 0, y: 0 },
      currentFood: { color: '#ff0055', glow: '#ff0055', points: 10, name: '' },
      speed: SPEED_VALUES[1],
      winner: '',
      shakeAmount: 0,
      foodPulse: 0,
      time: 0,
      gameState: 'title',
      powerUp: null,
      powerUpSpawnTimer: POWERUP_SPAWN_INTERVAL,
      obstacles: [],
      obstacleTimer: 0,
      closingBorder: 0,
      obstacleWarning: 0,
      particles: [],
      floatingTexts: [],
      p1Wins: 0,
      p2Wins: 0,
      currentRound: 1,
      winsNeeded: ROUND_VALUES[1],
      wrapMode: false,
      lastTick: 0,
      optCursor: 0,
    };
  }

  setGameState(newState: GameState): void {
    this.state.gameState = newState;
  }

  initMatch(): void {
    const s = this.state;
    s.wrapMode = this.opts.wrapMode;
    s.winsNeeded = ROUND_VALUES[this.opts.rounds];
    s.p1Wins = 0;
    s.p2Wins = 0;
    s.currentRound = 1;
    this.initRound();
  }

  initRound(): void {
    const s = this.state;
    s.p1 = createPlayer(P1_START_X, START_Y, 1, 0, P1_HUE, 'P1');
    s.p2 = createPlayer(P2_START_X, START_Y, -1, 0, P2_HUE, 'P2');
    s.speed = SPEED_VALUES[this.opts.startSpeed];
    s.winner = '';
    s.shakeAmount = 0;
    s.particles.length = 0;
    s.floatingTexts.length = 0;
    s.powerUp = null;
    s.powerUpSpawnTimer = POWERUP_SPAWN_INTERVAL;
    s.obstacles = [];
    s.obstacleTimer = 0;
    s.closingBorder = 0;
    s.obstacleWarning = 0;
    s.lastTick = performance.now();
    this.doPlaceFood();
    s.gameState = 'playing';
    this.events.emit('roundStarted', { round: s.currentRound });
  }

  private doPlaceFood(): void {
    const s = this.state;
    const allSegs = this.allSegments();
    const food = placeFood(GRID, allSegs, s.powerUp, s.obstacles);
    s.food = food;
    s.currentFood = pickFoodType();
  }

  private allSegments(): Point[] {
    const segs: Point[] = [];
    if (this.state.p1.alive) segs.push(...this.state.p1.snake);
    if (this.state.p2.alive) segs.push(...this.state.p2.snake);
    return segs;
  }

  update(): void {
    const s = this.state;
    if (s.gameState !== 'playing') return;

    const dt = s.speed / 1000;
    this.updateEffects(s.p1, dt);
    this.updateEffects(s.p2, dt);

    // Obstacle closing
    if (this.opts.closingWalls) {
      s.obstacleTimer++;
      const startDelay = Math.max(80, OBSTACLE_START_DELAY - (s.currentRound - 1) * 20);
      const closeRate = Math.max(30, OBSTACLE_CLOSE_RATE - (s.currentRound - 1) * 8);
      if (s.obstacleTimer > startDelay && (s.obstacleTimer - startDelay) % closeRate === 0) {
        if (s.closingBorder < Math.floor(GRID / 2) - 2) {
          s.obstacleWarning = 1;
          spawnObstacleRing(s.obstacles, s.closingBorder, GRID);
          s.closingBorder++;
          this.events.emit('obstacleSpawned', {});
        }
      }
    }

    // Power-up spawn/despawn
    if (this.opts.powerUps) {
      if (!s.powerUp) {
        s.powerUpSpawnTimer--;
        if (s.powerUpSpawnTimer <= 0) {
          s.powerUp = spawnPowerUp(this.opts, this.allSegments(), s.food, s.obstacles, GRID);
          if (s.powerUp) {
            s.powerUpSpawnTimer = POWERUP_SPAWN_INTERVAL;
          }
        }
      } else {
        s.powerUp.timer--;
        if (s.powerUp.timer <= 0) s.powerUp = null;
      }
    }

    // Head-on collision check
    const h1 = { x: s.p1.snake[0].x + s.p1.dir.x, y: s.p1.snake[0].y + s.p1.dir.y };
    const h2 = { x: s.p2.snake[0].x + s.p2.dir.x, y: s.p2.snake[0].y + s.p2.dir.y };

    if (s.p1.alive && s.p2.alive && h1.x === h2.x && h1.y === h2.y) {
      this.killPlayer(s.p1);
      this.killPlayer(s.p2);
    } else {
      this.updatePlayer(s.p1, s.p2);
      this.updatePlayer(s.p2, s.p1);
    }

    // Check round end
    if (!s.p1.alive || !s.p2.alive) {
      if (!s.p1.alive && !s.p2.alive) {
        this.endRound('DRAW');
      } else if (!s.p1.alive) {
        this.endRound('P2');
      } else {
        this.endRound('P1');
      }
    }
  }

  private updatePlayer(player: Player, other: Player): void {
    const s = this.state;
    if (!player.alive) return;

    // Freeze: skip every other tick
    if (player.effects.freeze > 0) {
      player._freezeTick = !player._freezeTick;
      if (player._freezeTick) return;
    }

    player.dir = player.nextDir;
    const head: Point = { x: player.snake[0].x + player.dir.x, y: player.snake[0].y + player.dir.y };

    // Wall collision / wrap
    const wallResult = checkWallCollision(head, GRID, s.wrapMode, s.closingBorder);
    if (wallResult.type === 'wall') {
      if (player.effects.shield > 0) {
        player.effects.shield = 0;
        spawnParticles(s.particles, player.snake[0].x, player.snake[0].y, '#00ff88', 20);
        s.shakeAmount = 4;
        this.events.emit('shieldBroken', { player, x: player.snake[0].x, y: player.snake[0].y });
        return;
      }
      this.killPlayer(player);
      return;
    }
    if (wallResult.type === 'wrapped') {
      head.x = wallResult.head.x;
      head.y = wallResult.head.y;
    }

    // Obstacle collision
    if (checkObstacleCollision(head, s.obstacles)) {
      if (player.effects.shield > 0) {
        player.effects.shield = 0;
        spawnParticles(s.particles, head.x, head.y, '#00ff88', 20);
        s.shakeAmount = 4;
        this.events.emit('shieldBroken', { player, x: head.x, y: head.y });
        return;
      }
      this.killPlayer(player);
      return;
    }

    // Self collision
    if (checkSelfCollision(head, player.snake)) {
      if (player.effects.shield > 0) {
        player.effects.shield = 0;
        spawnParticles(s.particles, head.x, head.y, '#00ff88', 20);
        s.shakeAmount = 4;
        this.events.emit('shieldBroken', { player, x: head.x, y: head.y });
        return;
      }
      this.killPlayer(player);
      return;
    }

    // Other player collision
    if (other.alive && checkOtherCollision(head, other.snake)) {
      if (player.effects.shield > 0) {
        player.effects.shield = 0;
        spawnParticles(s.particles, head.x, head.y, '#00ff88', 20);
        s.shakeAmount = 4;
        this.events.emit('shieldBroken', { player, x: head.x, y: head.y });
        return;
      }
      this.killPlayer(player);
      return;
    }

    player.snake.unshift(head);

    // Power-up pickup
    if (s.powerUp && head.x === s.powerUp.x && head.y === s.powerUp.y) {
      applyPowerUp(player, other, s.powerUp.type);
      spawnFloatingText(
        s.floatingTexts,
        head.x,
        head.y,
        s.powerUp.type.name.toUpperCase(),
        s.powerUp.type.color,
      );
      spawnParticles(s.particles, head.x, head.y, s.powerUp.type.color, 18);
      this.events.emit('powerUpCollected', { player, powerUpType: s.powerUp.type });
      s.powerUp = null;
      s.powerUpSpawnTimer = POWERUP_SPAWN_INTERVAL;
    }

    // Food pickup
    if (head.x === s.food.x && head.y === s.food.y) {
      player.comboTimer = 3;
      player.combo++;
      const multiplier = Math.min(player.combo, 8);
      const pts = s.currentFood.points * multiplier;
      player.score += pts;

      const label = s.currentFood.name ? `${s.currentFood.name} +${pts}` : `+${pts}`;
      const clr = player === s.p1 ? '#0ff' : '#f0f';
      spawnFloatingText(s.floatingTexts, s.food.x, s.food.y, label, clr);
      spawnParticles(s.particles, s.food.x, s.food.y, s.currentFood.glow, 20);
      this.events.emit('foodEaten', { player, food: s.food, foodType: s.currentFood, points: pts });

      this.doPlaceFood();

      if (s.speed > MIN_SPEED) s.speed -= 1;
      player.hue = (player.hue + 5) % 360;
    } else {
      player.snake.pop();
      player.comboTimer -= s.speed / 1000;
      if (player.comboTimer <= 0) player.combo = 0;
    }
  }

  private killPlayer(player: Player): void {
    const s = this.state;
    player.alive = false;
    s.shakeAmount = 14;
    player.snake.forEach((seg) => {
      const clr = `hsl(${player.hue}, 100%, 60%)`;
      spawnParticles(s.particles, seg.x, seg.y, clr, 6);
    });
    this.events.emit('playerDied', { player });
  }

  private endRound(roundWinner: string): void {
    const s = this.state;
    if (roundWinner === 'P1') s.p1Wins++;
    else if (roundWinner === 'P2') s.p2Wins++;

    s.winner = roundWinner === 'DRAW' ? 'DRAW' : roundWinner + ' WINS ROUND';

    if (s.p1Wins >= s.winsNeeded || s.p2Wins >= s.winsNeeded) {
      s.gameState = 'matchEnd';
      s.winner = s.p1Wins >= s.winsNeeded ? 'P1 WINS MATCH' : 'P2 WINS MATCH';
      this.events.emit('matchEnded', { winner: s.winner, p1Wins: s.p1Wins, p2Wins: s.p2Wins });
    } else {
      s.gameState = 'roundEnd';
      this.events.emit('roundEnded', { winner: roundWinner, p1Wins: s.p1Wins, p2Wins: s.p2Wins });
    }
  }

  private updateEffects(player: Player, dt: number): void {
    for (const key in player.effects) {
      const k = key as keyof typeof player.effects;
      if (player.effects[k] > 0) {
        player.effects[k] = Math.max(0, player.effects[k] - dt);
      }
    }
  }

  getEffectiveSpeed(): number {
    const s = this.state;
    if (
      (s.p1.alive && s.p1.effects.speedBoost > 0) ||
      (s.p2.alive && s.p2.effects.speedBoost > 0)
    ) {
      return Math.max(MIN_BOOSTED_SPEED, s.speed * SPEED_BOOST_MULTIPLIER);
    }
    return s.speed;
  }

  handleStartInput(): void {
    const s = this.state;
    if (s.gameState === 'title') {
      this.initMatch();
    } else if (s.gameState === 'roundEnd') {
      s.currentRound++;
      this.initRound();
    } else if (s.gameState === 'matchEnd') {
      s.gameState = 'title';
    }
  }
}
