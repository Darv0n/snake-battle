import type { GameOptions, GameState, MatchState, Point, Player } from '../types.js';
import type { TransitionState } from '../rendering/transitions.js';
import { createTransition, startTransition } from '../rendering/transitions.js';
import {
  GRID,
  CELL,
  SPEED_VALUES,
  ROUND_VALUES,
  POWERUP_SPAWN_INTERVAL,
  OBSTACLE_START_DELAY,
  OBSTACLE_CLOSE_RATE,
  MIN_SPEED,
  MAX_CLOSING_BORDER,
  MAX_POWERUPS,
  SHIELD_IMPACT_EXTENSION,
  ROUND_WIN_BONUS,
  DEFAULT_OPTIONS,
  SURVIVAL_SPAWN_INTERVAL,
  TIME_ATTACK_VALUES,
} from '../config.js';
import { EventBus } from './events.js';
import { createPlayer } from '../entities/player.js';
import { spawnFoodItem } from '../entities/food.js';
import { MAX_FOOD } from '../config.js';
import { spawnPowerUp, applyPowerUp, isInstantPowerUp, applyInstantPowerUp, updateBombs, updateProjectiles } from '../entities/power-ups.js';
import { spawnObstacleRing, spawnMazeRing } from '../entities/arena.js';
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
  transition: TransitionState;

  constructor() {
    this.opts = { ...DEFAULT_OPTIONS };
    this.events = new EventBus();
    this.state = this.createInitialState();
    this.transition = createTransition();
  }

  private createInitialState(): MatchState {
    const p1 = createPlayer(P1_START_X, START_Y, 1, 0, P1_HUE, 'P1');
    const p2 = createPlayer(P2_START_X, START_Y, -1, 0, P2_HUE, 'P2');
    return {
      p1,
      p2,
      food: { x: 0, y: 0 },
      currentFood: { color: '#ff0055', glow: '#ff0055', points: 10, name: '' },
      foods: [],
      speed: SPEED_VALUES[1],
      winner: '',
      shakeAmount: 0,
      foodPulse: 0,
      time: 0,
      gameState: 'title',
      powerUps: [],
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
      totalRounds: ROUND_VALUES[1],
      p1MatchScore: 0,
      p2MatchScore: 0,
      movingObstacles: [],
      bombs: [],
      projectiles: [],
      survivalWave: 1,
      survivalSpawnTimer: 0,
      timeRemaining: 0,
      wrapMode: false,
      lastTick: 0,
      optCursor: 0,
      hitPause: 0,
      lobbyCode: '',
      lobbyRole: 'none',
      lobbyStatus: '',
    };
  }

  setGameState(newState: GameState): void {
    const oldState = this.state.gameState;
    if (oldState !== newState) {
      startTransition(this.transition, oldState, newState);
    }
    this.state.gameState = newState;
  }

  initMatch(): void {
    const s = this.state;
    s.wrapMode = this.opts.wrapMode;
    s.totalRounds = ROUND_VALUES[this.opts.rounds];
    s.p1Wins = 0;
    s.p2Wins = 0;
    s.p1MatchScore = 0;
    s.p2MatchScore = 0;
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
    s.powerUps = [];
    s.powerUpSpawnTimer = POWERUP_SPAWN_INTERVAL;
    s.obstacles = [];
    s.obstacleTimer = 0;
    s.closingBorder = 0;
    s.obstacleWarning = 0;
    s.movingObstacles = [];
    s.bombs = [];
    s.projectiles = [];
    s.foods = [];
    s.survivalWave = 1;
    s.survivalSpawnTimer = SURVIVAL_SPAWN_INTERVAL;
    s.timeRemaining = this.opts.gameMode === 3 ? TIME_ATTACK_VALUES[this.opts.rounds] || 90 : 0;
    s.lastTick = performance.now();
    this.doPlaceFood();
    s.gameState = 'playing';
    this.events.emit('roundStarted', { round: s.currentRound });
  }

  private doPlaceFood(): void {
    const s = this.state;
    const allSegs = this.allSegments();
    // Spawn food items up to MAX_FOOD
    while (s.foods.length < MAX_FOOD) {
      const item = spawnFoodItem(GRID, allSegs, s.powerUps, s.obstacles, s.foods);
      s.foods.push(item);
    }
    // Keep legacy fields synced with first food
    if (s.foods.length > 0) {
      s.food = { x: s.foods[0].x, y: s.foods[0].y };
      s.currentFood = s.foods[0].type;
    }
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

    // Snapshot previous positions for interpolation
    s.p1.prevSnake = s.p1.snake.map(seg => ({ ...seg }));
    s.p2.prevSnake = s.p2.snake.map(seg => ({ ...seg }));

    const dt = s.speed / 1000;
    this.updateEffects(s.p1, dt);
    this.updateEffects(s.p2, dt);

    // Obstacle closing (1 = solid rings, 2 = maze rings with gaps)
    if (this.opts.closingWalls > 0) {
      s.obstacleTimer++;
      const startDelay = Math.max(80, OBSTACLE_START_DELAY - (s.currentRound - 1) * 20);
      const closeRate = Math.max(30, OBSTACLE_CLOSE_RATE - (s.currentRound - 1) * 8);
      if (s.obstacleTimer > startDelay && (s.obstacleTimer - startDelay) % closeRate === 0) {
        if (s.closingBorder < MAX_CLOSING_BORDER) {
          s.obstacleWarning = 1;
          if (this.opts.closingWalls === 2) {
            spawnMazeRing(s.obstacles, s.closingBorder, GRID);
          } else {
            spawnObstacleRing(s.obstacles, s.closingBorder, GRID);
          }
          s.closingBorder++;
          this.events.emit('obstacleSpawned', {});
        }
      }
    }

    // Wall dissolve — tick down obstacle life and remove expired
    if (s.obstacles.length > 0) {
      for (let i = s.obstacles.length - 1; i >= 0; i--) {
        s.obstacles[i].life--;
        if (s.obstacles[i].life <= 0) {
          s.obstacles.splice(i, 1);
        }
      }
      // Recalculate closingBorder based on highest ring still present
      if (s.obstacles.length > 0) {
        let maxRing = 0;
        for (const o of s.obstacles) {
          if (o.ring > maxRing) maxRing = o.ring;
        }
        s.closingBorder = maxRing + 1;
      } else {
        s.closingBorder = 0;
      }
    }

    // Moving obstacles: bounce off walls
    for (const mo of s.movingObstacles) {
      mo.ticker++;
      if (mo.ticker >= mo.speed) {
        mo.ticker = 0;
        mo.prevX = mo.x;
        mo.prevY = mo.y;
        const nx = mo.x + mo.dir.x;
        const ny = mo.y + mo.dir.y;
        if (nx < s.closingBorder || nx >= GRID - s.closingBorder || ny < s.closingBorder || ny >= GRID - s.closingBorder) {
          // Bounce: reverse direction
          mo.dir = { x: -mo.dir.x as -1 | 0 | 1, y: -mo.dir.y as -1 | 0 | 1 };
        } else {
          mo.x = nx;
          mo.y = ny;
        }
      }
    }

    // Power-up spawn/despawn
    if (this.opts.powerUps) {
      // Despawn expired power-ups
      for (let i = s.powerUps.length - 1; i >= 0; i--) {
        s.powerUps[i].timer--;
        if (s.powerUps[i].timer <= 0) s.powerUps.splice(i, 1);
      }

      // Spawn new power-ups up to max
      if (s.powerUps.length < MAX_POWERUPS) {
        s.powerUpSpawnTimer--;
        if (s.powerUpSpawnTimer <= 0) {
          const pu = spawnPowerUp(this.opts, this.allSegments(), s.food, s.obstacles, GRID, s.powerUps);
          if (pu) {
            s.powerUps.push(pu);
            s.powerUpSpawnTimer = POWERUP_SPAWN_INTERVAL;
          }
        }
      }
    }

    // Magnet: all food moves 1 cell toward player with magnet effect
    if (s.p1.effects.magnet > 0 || s.p2.effects.magnet > 0) {
      const magnetPlayer = s.p1.effects.magnet > 0 ? s.p1 : s.p2;
      const mHead = magnetPlayer.snake[0];
      for (const foodItem of s.foods) {
        const dx = mHead.x - foodItem.x;
        const dy = mHead.y - foodItem.y;
        if (Math.abs(dx) + Math.abs(dy) > 1) {
          if (Math.abs(dx) >= Math.abs(dy)) {
            foodItem.x += dx > 0 ? 1 : -1;
          } else {
            foodItem.y += dy > 0 ? 1 : -1;
          }
        }
      }
      // Sync legacy field
      if (s.foods.length > 0) {
        s.food = { x: s.foods[0].x, y: s.foods[0].y };
      }
    }

    // Update bombs and projectiles
    updateBombs(s);
    updateProjectiles(s);

    // Check projectile hits on players
    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const proj = s.projectiles[i];
      for (const p of [s.p1, s.p2]) {
        if (!p.alive || p.name === proj.owner) continue;
        if (p.snake.some(seg => seg.x === proj.x && seg.y === proj.y)) {
          if (p.effects.shield > 0) {
            this.shieldImpact(p, proj.x, proj.y);
          } else {
            // Cut tail from hit point
            const hitIdx = p.snake.findIndex(seg => seg.x === proj.x && seg.y === proj.y);
            if (hitIdx === 0) {
              this.killPlayer(p);
            } else if (hitIdx > 0) {
              const cut = p.snake.splice(hitIdx);
              const clr = `hsl(${p.hue}, 100%, 60%)`;
              cut.forEach(seg => spawnParticles(s.particles, seg.x, seg.y, clr, 4));
              s.shakeAmount = 5;
            }
          }
          s.projectiles.splice(i, 1);
          break;
        }
      }
    }

    // Check bomb detonation damage to players
    // (bombs already detonated in updateBombs, damage is via obstacle clearing + shake)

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

    // Speed boost: bonus move for boosted players only
    if (s.p1.alive && s.p2.alive && s.p1.effects.speedBoost > 0 && s.p2.effects.speedBoost > 0) {
      // Both boosted — check head-on for bonus moves too
      const bh1 = { x: s.p1.snake[0].x + s.p1.dir.x, y: s.p1.snake[0].y + s.p1.dir.y };
      const bh2 = { x: s.p2.snake[0].x + s.p2.dir.x, y: s.p2.snake[0].y + s.p2.dir.y };
      if (bh1.x === bh2.x && bh1.y === bh2.y) {
        this.killPlayer(s.p1);
        this.killPlayer(s.p2);
      } else {
        this.updatePlayer(s.p1, s.p2);
        this.updatePlayer(s.p2, s.p1);
      }
    } else {
      if (s.p1.alive && s.p1.effects.speedBoost > 0) {
        this.updatePlayer(s.p1, s.p2);
      }
      if (s.p2.alive && s.p2.effects.speedBoost > 0) {
        this.updatePlayer(s.p2, s.p1);
      }
    }

    // Survival mode: respawn AI opponents when killed
    if (this.opts.gameMode === 2) {
      if (!s.p2.alive) {
        s.survivalSpawnTimer--;
        if (s.survivalSpawnTimer <= 0) {
          // Respawn P2 with increasing difficulty
          s.p2 = createPlayer(P2_START_X, START_Y, -1, 0, P2_HUE, 'P2');
          s.p2.prevSnake = s.p2.snake.map(seg => ({ ...seg }));
          s.survivalWave++;
          s.survivalSpawnTimer = Math.max(40, SURVIVAL_SPAWN_INTERVAL - s.survivalWave * 5);
          // Award wave bonus
          const bonus = s.survivalWave * 25;
          s.p1.score += bonus;
          spawnFloatingText(s.floatingTexts, P1_START_X, START_Y, `WAVE ${s.survivalWave} +${bonus}`, '#ffcc00', 1.3);
        }
      }
      // Survival ends only when P1 dies
      if (!s.p1.alive) {
        this.endRound('P2');
      }
      return;
    }

    // Time Attack mode: countdown timer
    if (this.opts.gameMode === 3) {
      s.timeRemaining -= s.speed / 1000;
      if (s.timeRemaining <= 0) {
        s.timeRemaining = 0;
        // Time's up — higher score wins
        if (s.p1.score > s.p2.score) {
          this.endRound('P1');
        } else if (s.p2.score > s.p1.score) {
          this.endRound('P2');
        } else {
          this.endRound('DRAW');
        }
        return;
      }
      // In time attack, players can die and respawn after a short penalty
      if (!s.p1.alive) {
        s.p1 = createPlayer(P1_START_X, START_Y, 1, 0, P1_HUE, 'P1');
        s.p1.prevSnake = s.p1.snake.map(seg => ({ ...seg }));
        s.p1.score = Math.max(0, s.p1.score - 50); // Score penalty for death
      }
      if (!s.p2.alive) {
        s.p2 = createPlayer(P2_START_X, START_Y, -1, 0, P2_HUE, 'P2');
        s.p2.prevSnake = s.p2.snake.map(seg => ({ ...seg }));
        s.p2.score = Math.max(0, s.p2.score - 50);
      }
      return;
    }

    // Check round end (PVP / VS AI modes)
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
    const wallResult = checkWallCollision(head, GRID, s.wrapMode || player.effects.drill > 0, s.closingBorder);
    if (wallResult.type === 'wall') {
      if (player.effects.drill > 0) {
        // Drill forces wrap even without wrap mode
        const minB = s.closingBorder;
        const maxB = GRID - s.closingBorder;
        const range = maxB - minB;
        if (range > 1) {
          head.x = minB + (((head.x - minB) % range) + range) % range;
          head.y = minB + (((head.y - minB) % range) + range) % range;
          spawnParticles(s.particles, head.x, head.y, '#ff6600', 12);
          this.events.emit('drillThrough', { player, x: head.x, y: head.y });
        } else {
          this.killPlayer(player);
          return;
        }
      } else if (player.effects.shield > 0) {
        this.shieldImpact(player, player.snake[0].x, player.snake[0].y);
        return;
      } else {
        this.killPlayer(player);
        return;
      }
    }
    if (wallResult.type === 'wrapped') {
      head.x = wallResult.head.x;
      head.y = wallResult.head.y;
    }

    // Obstacle collision
    if (checkObstacleCollision(head, s.obstacles)) {
      if (player.effects.drill > 0) {
        // Drill breaks through obstacles — remove the hit obstacle
        const idx = s.obstacles.findIndex((o) => o.x === head.x && o.y === head.y);
        if (idx >= 0) s.obstacles.splice(idx, 1);
        spawnParticles(s.particles, head.x, head.y, '#ff6600', 15);
        s.shakeAmount = 3;
        this.events.emit('drillThrough', { player, x: head.x, y: head.y });
      } else if (player.effects.shield > 0) {
        this.shieldImpact(player, head.x, head.y);
        return;
      } else {
        this.killPlayer(player);
        return;
      }
    }

    // Self collision (ghost effect bypasses)
    if (player.effects.ghost <= 0 && checkSelfCollision(head, player.snake)) {
      if (player.effects.shield > 0) {
        this.shieldImpact(player, head.x, head.y);
        return;
      }
      this.killPlayer(player);
      return;
    }

    // Other player collision (ghost effect bypasses)
    if (player.effects.ghost <= 0 && other.alive && checkOtherCollision(head, other.snake)) {
      // Shield protects entire body — blocks all attacks including drill
      if (other.effects.shield > 0) {
        this.shieldImpact(other, head.x, head.y);
        return;
      }
      if (player.effects.drill > 0) {
        // Drill cuts opponent's tail at hit point
        const hitIndex = other.snake.findIndex((seg) => seg.x === head.x && seg.y === head.y);
        if (hitIndex === 0) {
          // Drilled into their head — kill them, steal their score
          if (other.score > 0) {
            player.score += other.score;
            spawnFloatingText(s.floatingTexts, head.x, head.y, `STEAL +${other.score}`, '#ff6600');
          }
          this.killPlayer(other);
        } else if (hitIndex > 0) {
          // Cut tail from hit point onward
          const cut = other.snake.splice(hitIndex);
          const clr = `hsl(${other.hue}, 100%, 60%)`;
          cut.forEach((seg) => spawnParticles(s.particles, seg.x, seg.y, clr, 4));
          s.shakeAmount = 6;
        }
        spawnParticles(s.particles, head.x, head.y, '#ff6600', 12);
        this.events.emit('drillThrough', { player, x: head.x, y: head.y });
      } else if (player.effects.shield > 0) {
        this.shieldImpact(player, head.x, head.y);
        return;
      } else {
        this.killPlayer(player);
        return;
      }
    }

    player.snake.unshift(head);

    // Power-up pickup
    const puIdx = s.powerUps.findIndex((p) => head.x === p.x && head.y === p.y);
    if (puIdx >= 0) {
      const pu = s.powerUps[puIdx];
      if (isInstantPowerUp(pu.type)) {
        applyInstantPowerUp(player, pu.type, s);
      } else {
        applyPowerUp(player, other, pu.type);
      }
      spawnFloatingText(
        s.floatingTexts,
        head.x,
        head.y,
        pu.type.name.toUpperCase(),
        pu.type.color,
      );
      spawnParticles(s.particles, head.x, head.y, pu.type.color, 18);
      this.events.emit('powerUpCollected', { player, powerUpType: pu.type });
      s.powerUps.splice(puIdx, 1);
      s.powerUpSpawnTimer = POWERUP_SPAWN_INTERVAL;
    }

    // Food pickup — check all foods in the array
    const foodIdx = s.foods.findIndex(f => f.x === head.x && f.y === head.y);
    if (foodIdx >= 0) {
      const eatenFood = s.foods[foodIdx];
      const foodType = eatenFood.type;

      // Handle poison food
      if (foodType.shrinkOnEat && foodType.shrinkOnEat > 0) {
        // Shrink snake
        for (let si = 0; si < foodType.shrinkOnEat && player.snake.length > 2; si++) {
          player.snake.pop();
        }
        player.score = Math.max(0, player.score + foodType.points);
        const clr = '#88ff00';
        spawnFloatingText(s.floatingTexts, eatenFood.x, eatenFood.y, `POISON ${foodType.points}`, clr);
        spawnParticles(s.particles, eatenFood.x, eatenFood.y, foodType.glow, 15);
        player.combo = 0;
      } else {
        // Normal/Gold/Diamond food
        player.comboTimer = 3;
        player.combo++;
        const multiplier = Math.min(player.combo, 8);
        const pts = foodType.points * multiplier;
        player.score += pts;

        const label = multiplier > 1
          ? (foodType.name ? `${foodType.name} +${pts} x${multiplier}` : `+${pts} x${multiplier}`)
          : (foodType.name ? `${foodType.name} +${pts}` : `+${pts}`);
        const clr = player === s.p1 ? '#0ff' : '#f0f';
        const scale = 1 + Math.min(multiplier - 1, 7) * 0.12;
        spawnFloatingText(s.floatingTexts, eatenFood.x, eatenFood.y, label, clr, scale);
        spawnParticles(s.particles, eatenFood.x, eatenFood.y, foodType.glow, 20);

        if (s.speed > MIN_SPEED) s.speed -= 1;
        player.hue = (player.hue + 5) % 360;
      }

      this.events.emit('foodEaten', { player, food: { x: eatenFood.x, y: eatenFood.y }, foodType, points: foodType.points });

      // Remove eaten food and spawn replacement
      s.foods.splice(foodIdx, 1);
      const allSegs = this.allSegments();
      const newItem = spawnFoodItem(GRID, allSegs, s.powerUps, s.obstacles, s.foods);
      s.foods.push(newItem);

      // Sync legacy fields
      if (s.foods.length > 0) {
        s.food = { x: s.foods[0].x, y: s.foods[0].y };
        s.currentFood = s.foods[0].type;
      }

      // Pad prevSnake for interpolation: snake grew by 1, duplicate tail
      while (player.prevSnake.length < player.snake.length) {
        const tail = player.prevSnake[player.prevSnake.length - 1];
        player.prevSnake.push({ ...tail });
      }
    } else {
      player.snake.pop();
      player.comboTimer -= s.speed / 1000;
      if (player.comboTimer <= 0) player.combo = 0;
    }
  }

  private shieldImpact(player: Player, x: number, y: number): void {
    const s = this.state;
    if (player.effects.shield > SHIELD_IMPACT_EXTENSION) {
      // First hit — crack the shield, brief protection remains
      player.effects.shield = SHIELD_IMPACT_EXTENSION;
      spawnParticles(s.particles, x, y, '#00ff88', 15);
      s.shakeAmount = 3;
    } else {
      // Already cracked — shield breaks
      player.effects.shield = 0;
      spawnParticles(s.particles, x, y, '#00ff88', 25);
      s.shakeAmount = 5;
      this.events.emit('shieldBroken', { player, x, y });
    }
  }

  private killPlayer(player: Player): void {
    const s = this.state;
    player.alive = false;
    s.shakeAmount = 14;
    s.hitPause = 8; // ~130ms freeze frame at 60fps

    // Death explosion: varied particles per segment
    player.snake.forEach((seg, i) => {
      const clr = `hsl(${(player.hue + i * 8) % 360}, 100%, 60%)`;
      const count = i === 0 ? 15 : Math.max(3, 8 - i);
      spawnParticles(s.particles, seg.x, seg.y, clr, count);
    });

    // White sparks burst at head
    const head = player.snake[0];
    spawnParticles(s.particles, head.x, head.y, '#ffffff', 12);

    // Shockwave ring at head (large fast-expanding particles)
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const spd = 4 + Math.random() * 2;
      s.particles.push({
        x: head.x * CELL + CELL / 2,
        y: head.y * CELL + CELL / 2,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.5,
        decay: 0.04,
        size: 3,
        color: `hsl(${player.hue}, 100%, 80%)`,
      });
    }

    this.events.emit('playerDied', { player });
  }

  private endRound(roundWinner: string): void {
    const s = this.state;
    if (roundWinner === 'P1') s.p1Wins++;
    else if (roundWinner === 'P2') s.p2Wins++;

    // Accumulate round scores into match totals
    s.p1MatchScore += s.p1.score;
    s.p2MatchScore += s.p2.score;

    // Round win bonus
    if (roundWinner === 'P1') s.p1MatchScore += ROUND_WIN_BONUS;
    else if (roundWinner === 'P2') s.p2MatchScore += ROUND_WIN_BONUS;

    s.winner = roundWinner === 'DRAW' ? 'DRAW' : roundWinner + ' WINS ROUND';

    if (s.currentRound >= s.totalRounds) {
      // Match over — winner by total match score
      s.gameState = 'matchEnd';
      if (s.p1MatchScore > s.p2MatchScore) {
        s.winner = 'P1 WINS MATCH';
      } else if (s.p2MatchScore > s.p1MatchScore) {
        s.winner = 'P2 WINS MATCH';
      } else {
        s.winner = 'DRAW';
      }
      this.events.emit('matchEnded', {
        winner: s.winner, p1Wins: s.p1Wins, p2Wins: s.p2Wins,
        p1MatchScore: s.p1MatchScore, p2MatchScore: s.p2MatchScore,
      });
    } else {
      s.gameState = 'roundEnd';
      this.events.emit('roundEnded', {
        winner: roundWinner, p1Wins: s.p1Wins, p2Wins: s.p2Wins,
        p1MatchScore: s.p1MatchScore, p2MatchScore: s.p2MatchScore,
      });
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
    return this.state.speed;
  }

  handleStartInput(): void {
    const s = this.state;
    if (s.gameState === 'title') {
      startTransition(this.transition, 'title', 'playing');
      this.initMatch();
    } else if (s.gameState === 'lobby') {
      // Lobby -> playing (initiated by host or via network)
      startTransition(this.transition, 'lobby', 'playing');
      this.initMatch();
    } else if (s.gameState === 'roundEnd') {
      startTransition(this.transition, 'roundEnd', 'playing');
      s.currentRound++;
      this.initRound();
    } else if (s.gameState === 'matchEnd') {
      startTransition(this.transition, 'matchEnd', 'title');
      s.gameState = 'title';
    }
  }
}
