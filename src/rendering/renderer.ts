import type { EffectName, GameOptions, MatchState, Player, Point } from '../types.js';
import { GRID, CELL, CANVAS_SIZE, POWER_UP_TYPES, DRILL_FLASH_TIME, WALL_LIFE } from '../config.js';
import { updateParticles, updateFloatingTexts } from '../systems/particles.js';
import type { ConnectionStatus } from '../network/connection.js';
import { drawTitle, drawOptions, drawLobby, drawRoundEnd, drawMatchEnd } from './screens.js';

/** Lerp between two positions, detecting wrap-around jumps */
function lerpPos(prev: Point, curr: Point, t: number): Point {
  const dx = curr.x - prev.x;
  const dy = curr.y - prev.y;
  // If delta > half grid, the snake wrapped — snap to current position
  if (Math.abs(dx) > GRID / 2 || Math.abs(dy) > GRID / 2) {
    return { x: curr.x, y: curr.y };
  }
  return {
    x: prev.x + dx * t,
    y: prev.y + dy * t,
  };
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lerpT = 1;
  netStatus: ConnectionStatus = 'disconnected';
  netPing = 0;

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.ctx = ctx;
  }

  draw(state: MatchState, opts: GameOptions, lerpT = 1): void {
    this.lerpT = lerpT;
    const { ctx, canvas } = this;
    const s = state;

    s.time += 0.016;
    s.foodPulse += 0.08;

    // Shake
    let ox = 0;
    let oy = 0;
    if (s.shakeAmount > 0) {
      ox = (Math.random() - 0.5) * s.shakeAmount;
      oy = (Math.random() - 0.5) * s.shakeAmount;
      s.shakeAmount *= 0.88;
      if (s.shakeAmount < 0.5) s.shakeAmount = 0;
    }

    ctx.save();
    ctx.translate(ox, oy);

    // Background
    ctx.fillStyle = '#080810';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.02)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(canvas.width, i * CELL);
      ctx.stroke();
    }

    if (s.gameState === 'title') {
      drawTitle(ctx, canvas, s, opts);
      ctx.restore();
      return;
    }

    if (s.gameState === 'options') {
      drawOptions(ctx, canvas, s, opts);
      ctx.restore();
      return;
    }

    if (s.gameState === 'lobby') {
      drawLobby(ctx, canvas, s, opts, this.netStatus, this.netPing);
      ctx.restore();
      return;
    }

    // Wrap mode portal edges
    if (s.wrapMode && s.gameState === 'playing') {
      const alpha = 0.15 + Math.sin(s.time * 3) * 0.08;
      const edgeW = 3;
      ctx.fillStyle = `rgba(0, 255, 200, ${alpha})`;
      ctx.fillRect(0, 0, edgeW, canvas.height);
      ctx.fillRect(canvas.width - edgeW, 0, edgeW, canvas.height);
      ctx.fillRect(0, 0, canvas.width, edgeW);
      ctx.fillRect(0, canvas.height - edgeW, canvas.width, edgeW);
    }

    // Obstacles
    this.drawObstacles(s);
    this.drawMovingObstacles(s);

    // Snakes
    this.drawSnake(s.p1, s);
    this.drawSnake(s.p2, s);
    this.drawEffectIndicators(s.p1);
    this.drawEffectIndicators(s.p2);

    // Bombs
    this.drawBombs(s);

    // Projectiles
    this.drawProjectiles(s);

    // Power-up
    this.drawPowerUp(s);

    // Round indicator
    this.drawRoundIndicator(s);

    // Mode-specific HUD
    this.drawModeHUD(s, opts);

    // Food
    if (s.gameState === 'playing') {
      this.drawFood(s);
    }

    // Particles
    this.drawParticles(s);

    // Floating texts
    this.drawFloatingTexts(s);

    // Overlays
    if (s.gameState === 'roundEnd') {
      drawRoundEnd(ctx, canvas, s);
    }
    if (s.gameState === 'matchEnd') {
      drawMatchEnd(ctx, canvas, s);
    }

    ctx.restore();

    // Update particle/text positions for next frame
    updateParticles(s.particles);
    updateFloatingTexts(s.floatingTexts);
  }

  /** Build lerped pixel positions for a snake's segments */
  private getLerpedPositions(player: Player): Point[] {
    const t = this.lerpT;
    return player.snake.map((seg, i) => {
      const prev = i < player.prevSnake.length ? player.prevSnake[i] : seg;
      const lerped = lerpPos(prev, seg, t);
      return {
        x: lerped.x * CELL + CELL / 2,
        y: lerped.y * CELL + CELL / 2,
      };
    });
  }

  private drawSnake(player: Player, state: MatchState): void {
    if (!player.alive) return;
    const { ctx } = this;
    const d = player.dir;
    const positions = this.getLerpedPositions(player);

    // Trail particles: 1-2 small particles per frame at lerped tail
    if (positions.length > 0) {
      const tail = positions[positions.length - 1];
      const trailCount = 1 + Math.floor(Math.random() * 2);
      for (let t = 0; t < trailCount; t++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 0.3 + Math.random() * 0.7;
        state.particles.push({
          x: tail.x + (Math.random() - 0.5) * 4,
          y: tail.y + (Math.random() - 0.5) * 4,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 0.6,
          decay: 0.03 + Math.random() * 0.02,
          size: 1 + Math.random() * 2,
          color: `hsl(${player.hue}, 80%, 50%)`,
        });
      }
    }

    // Glow trail
    positions.forEach((pos, i) => {
      if (i > positions.length * 0.7) return;
      const alpha = 0.08 * (1 - i / positions.length);
      ctx.fillStyle = `hsla(${(player.hue + i * 3) % 360}, 100%, 50%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, CELL, 0, Math.PI * 2);
      ctx.fill();
    });

    const segRadius = CELL / 2 - 1.5;

    // Connected body: capsule shapes between adjacent segments
    for (let i = positions.length - 1; i >= 1; i--) {
      const curr = positions[i];
      const next = positions[i - 1];
      const segHue = (player.hue + i * 4) % 360;
      const light = Math.max(35, 60 - i * 0.8);
      const sat = 85;

      ctx.fillStyle = `hsl(${segHue}, ${sat}%, ${light}%)`;
      ctx.shadowColor = `hsl(${segHue}, 100%, 50%)`;
      ctx.shadowBlur = 6;

      // Draw capsule between curr and next
      const dx = next.x - curr.x;
      const dy = next.y - curr.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 0 && dist < CELL * 2.5) {
        const angle = Math.atan2(dy, dx);
        const perpX = -Math.sin(angle) * segRadius;
        const perpY = Math.cos(angle) * segRadius;

        ctx.beginPath();
        ctx.moveTo(curr.x + perpX, curr.y + perpY);
        ctx.lineTo(next.x + perpX, next.y + perpY);
        ctx.arc(next.x, next.y, segRadius, angle - Math.PI / 2, angle + Math.PI / 2);
        ctx.lineTo(curr.x - perpX, curr.y - perpY);
        ctx.arc(curr.x, curr.y, segRadius, angle + Math.PI / 2, angle - Math.PI / 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Joint circles at each segment center
    positions.forEach((pos, i) => {
      const segHue = (player.hue + i * 4) % 360;
      const light = i === 0 ? 65 : Math.max(35, 60 - i * 0.8);
      const sat = i === 0 ? 100 : 85;
      const radius = i === 0 ? segRadius + 1 : segRadius;

      ctx.fillStyle = `hsl(${segHue}, ${sat}%, ${light}%)`;
      ctx.shadowColor = `hsl(${segHue}, 100%, 50%)`;
      ctx.shadowBlur = i === 0 ? 15 : 6;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // Head features
    if (positions.length > 0) {
      const headPos = positions[0];
      ctx.shadowBlur = 0;
      const cx = headPos.x;
      const cy = headPos.y;

      // Tongue flick — oscillating forked tongue
      const tonguePhase = Math.sin(state.time * 8);
      if (tonguePhase > -0.3) {
        const tongueLen = 6 + tonguePhase * 3;
        const forkLen = 3;
        const forkSpread = 2.5;
        const tipX = cx + d.x * (segRadius + tongueLen);
        const tipY = cy + d.y * (segRadius + tongueLen);

        ctx.strokeStyle = '#ff4466';
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';

        // Main tongue
        ctx.beginPath();
        ctx.moveTo(cx + d.x * segRadius, cy + d.y * segRadius);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Fork prongs
        const forkAngle = Math.atan2(d.y, d.x);
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
          tipX + Math.cos(forkAngle - 0.4) * forkLen,
          tipY + Math.sin(forkAngle - 0.4) * forkLen,
        );
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
          tipX + Math.cos(forkAngle + 0.4) * forkLen,
          tipY + Math.sin(forkAngle + 0.4) * forkLen + forkSpread * 0,
        );
        ctx.stroke();
        ctx.lineCap = 'butt';
      }

      // Drill head — triangle pointing in movement direction
      if (player.effects.drill > 0) {
        const flashing = player.effects.drill < DRILL_FLASH_TIME;
        const drillVisible = !flashing || Math.sin(player.effects.drill * 12) > 0;
        if (drillVisible) {
          ctx.save();
          ctx.translate(cx, cy);
          const angle = Math.atan2(d.y, d.x);
          ctx.rotate(angle);
          ctx.fillStyle = '#ff6600';
          ctx.shadowColor = '#ff6600';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(CELL / 2 + 4, 0);
          ctx.lineTo(-2, -CELL / 2 + 1);
          ctx.lineTo(-2, CELL / 2 - 1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffaa44';
          ctx.beginPath();
          ctx.moveTo(CELL / 2 + 2, 0);
          ctx.lineTo(0, -3);
          ctx.lineTo(0, 3);
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.restore();
        }
      }

      // Eyes
      const eyeOff = 3;
      let e1x: number, e1y: number, e2x: number, e2y: number;
      if (d.x === 1) {
        e1x = cx + 3; e1y = cy - eyeOff; e2x = cx + 3; e2y = cy + eyeOff;
      } else if (d.x === -1) {
        e1x = cx - 3; e1y = cy - eyeOff; e2x = cx - 3; e2y = cy + eyeOff;
      } else if (d.y === -1) {
        e1x = cx - eyeOff; e1y = cy - 3; e2x = cx + eyeOff; e2y = cy - 3;
      } else {
        e1x = cx - eyeOff; e1y = cy + 3; e2x = cx + eyeOff; e2y = cy + 3;
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(e1x, e1y, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(e2x, e2y, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(e1x + d.x * 0.7, e1y + d.y * 0.7, 1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(e2x + d.x * 0.7, e2y + d.y * 0.7, 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  private drawFood(s: MatchState): void {
    const { ctx } = this;
    const fPulse = 1 + Math.sin(s.foodPulse) * 0.15;

    for (const food of s.foods) {
      const fx = food.x * CELL + CELL / 2;
      const fy = food.y * CELL + CELL / 2;

      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, CELL * 1.5);
      grad.addColorStop(0, food.type.glow + '33');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(fx - CELL * 1.5, fy - CELL * 1.5, CELL * 3, CELL * 3);

      ctx.shadowColor = food.type.glow;
      ctx.shadowBlur = 20;
      ctx.fillStyle = food.type.color;
      ctx.beginPath();
      ctx.arc(fx, fy, (CELL / 2 - 2) * fPulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(fx - 2, fy - 2, 3 * fPulse, 0, Math.PI * 2);
      ctx.fill();

      // Poison skull indicator
      if (food.type.shrinkOnEat) {
        ctx.fillStyle = '#000';
        ctx.font = 'bold 8px Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', fx, fy + 1);
        ctx.textBaseline = 'alphabetic';
      }
    }
  }

  private drawPowerUp(s: MatchState): void {
    if (s.powerUps.length === 0) return;
    const { ctx } = this;

    for (const pu of s.powerUps) {
      const px = pu.x * CELL + CELL / 2;
      const py = pu.y * CELL + CELL / 2;
      const rot = s.time * 3;
      const pulse = 1 + Math.sin(s.time * 5) * 0.15;
      const sz = (CELL / 2 - 1) * pulse;

      // Glow
      const grad = ctx.createRadialGradient(px, py, 0, px, py, CELL * 1.5);
      grad.addColorStop(0, pu.type.color + '44');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(px - CELL * 1.5, py - CELL * 1.5, CELL * 3, CELL * 3);

      // Diamond shape
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.shadowColor = pu.type.color;
      ctx.shadowBlur = 15;
      ctx.fillStyle = pu.type.color;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz, 0);
      ctx.lineTo(0, sz);
      ctx.lineTo(-sz, 0);
      ctx.closePath();
      ctx.fill();

      // Icon letter
      ctx.rotate(-rot);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#000';
      ctx.font = 'bold 10px Orbitron';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pu.type.icon, 0, 1);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
  }

  private drawEffectIndicators(player: Player): void {
    if (!player.alive) return;
    const { ctx } = this;
    const positions = this.getLerpedPositions(player);
    const headPos = positions[0];
    const hx = headPos.x;
    const hy = headPos.y - CELL / 2 - 4;
    let offsetX = -8;

    for (const type of POWER_UP_TYPES) {
      const effectKey = type.name as EffectName;
      if (effectKey in player.effects && player.effects[effectKey] > 0) {
        ctx.fillStyle = type.color;
        ctx.shadowColor = type.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(hx + offsetX, hy, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        offsetX += 9;
      }
    }

    // Shield glow — covers entire body
    if (player.effects.shield > 0) {
      ctx.shadowColor = '#00ff88';
      for (let i = 0; i < positions.length; i++) {
        const pos = positions[i];
        if (i === 0) {
          ctx.strokeStyle = '#00ff88aa';
          ctx.lineWidth = 2;
          ctx.shadowBlur = 10;
        } else {
          const bodyAlpha = Math.max(0.15, 0.5 - i * 0.02);
          ctx.strokeStyle = `rgba(0, 255, 136, ${bodyAlpha})`;
          ctx.lineWidth = 1.5;
          ctx.shadowBlur = 5;
        }
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, CELL / 2 + 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    // Drill glow ring
    if (player.effects.drill > 0) {
      const flashing = player.effects.drill < DRILL_FLASH_TIME;
      const visible = !flashing || Math.sin(player.effects.drill * 12) > 0;
      if (visible) {
        ctx.strokeStyle = '#ff660088';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#ff6600';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(headPos.x, headPos.y, CELL / 2 + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // Freeze overlay
    if (player.effects.freeze > 0) {
      ctx.fillStyle = 'rgba(68,170,255,0.3)';
      ctx.fillRect(headPos.x - CELL / 2, headPos.y - CELL / 2, CELL, CELL);
    }

    // Ghost transparency
    if (player.effects.ghost > 0) {
      // Render a semi-transparent overlay on the body
      ctx.globalAlpha = 0.3 + Math.sin(player.effects.ghost * 6) * 0.15;
      for (let i = 1; i < positions.length; i++) {
        ctx.fillStyle = 'rgba(170,170,255,0.3)';
        ctx.beginPath();
        ctx.arc(positions[i].x, positions[i].y, CELL / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Magnet ring
    if (player.effects.magnet > 0) {
      ctx.strokeStyle = '#ff00aa66';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#ff00aa';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(headPos.x, headPos.y, CELL * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }

  private drawObstacles(s: MatchState): void {
    const { ctx } = this;
    const halfW = CELL / 2;
    const inset = halfW / 2; // center the half-width rect
    for (const o of s.obstacles) {
      const ox = o.x * CELL;
      const oy = o.y * CELL;
      const lifeRatio = Math.max(0, o.life / WALL_LIFE);
      const fade = lifeRatio < 0.3 ? lifeRatio / 0.3 : 1; // fade out in last 30% of life
      const pulse = (0.6 + Math.sin(s.time * 6) * 0.2) * fade;

      ctx.fillStyle = `rgba(180, 40, 20, ${pulse})`;
      ctx.shadowColor = '#ff4400';
      ctx.shadowBlur = 4 * fade;
      ctx.fillRect(ox + inset, oy + inset, halfW, halfW);

      ctx.strokeStyle = `rgba(255, 100, 30, ${(0.4 + Math.sin(s.time * 4) * 0.2) * fade})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + inset, oy + inset, halfW, halfW);
    }
    ctx.shadowBlur = 0;

    // Warning flash
    if (s.obstacleWarning > 0) {
      const alpha = s.obstacleWarning * 0.15;
      ctx.fillStyle = `rgba(255, 80, 0, ${alpha})`;
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      s.obstacleWarning = Math.max(0, s.obstacleWarning - 0.05);
    }
  }

  private drawModeHUD(s: MatchState, opts: GameOptions): void {
    const { ctx } = this;
    const cx = CANVAS_SIZE / 2;

    // Survival: wave indicator
    if (opts.gameMode === 2) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px Orbitron';
      ctx.fillStyle = '#ffcc00';
      ctx.shadowColor = '#ffcc00';
      ctx.shadowBlur = 6;
      ctx.fillText(`WAVE ${s.survivalWave}`, cx, CANVAS_SIZE - 10);
      ctx.shadowBlur = 0;
    }

    // Time Attack: countdown
    if (opts.gameMode === 3) {
      const secs = Math.ceil(s.timeRemaining);
      const urgent = secs <= 10;
      ctx.textAlign = 'center';
      ctx.font = `bold ${urgent ? 18 : 14}px Orbitron`;
      ctx.fillStyle = urgent ? '#ff4444' : '#ffffff';
      ctx.shadowColor = urgent ? '#ff0000' : '#ffffff';
      ctx.shadowBlur = urgent ? 12 : 6;
      ctx.fillText(`${secs}s`, cx, CANVAS_SIZE - 8);
      ctx.shadowBlur = 0;
    }
  }

  private drawMovingObstacles(s: MatchState): void {
    const { ctx } = this;
    for (const mo of s.movingObstacles) {
      // Lerp between previous and current position
      const t = this.lerpT;
      const lx = mo.prevX + (mo.x - mo.prevX) * t;
      const ly = mo.prevY + (mo.y - mo.prevY) * t;
      const ox = lx * CELL + CELL / 4;
      const oy = ly * CELL + CELL / 4;

      ctx.fillStyle = 'rgba(255, 100, 50, 0.8)';
      ctx.shadowColor = '#ff6633';
      ctx.shadowBlur = 6;
      ctx.fillRect(ox, oy, CELL / 2, CELL / 2);
      ctx.strokeStyle = 'rgba(255, 200, 100, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, oy, CELL / 2, CELL / 2);
    }
    ctx.shadowBlur = 0;
  }

  private drawBombs(s: MatchState): void {
    const { ctx } = this;
    for (const bomb of s.bombs) {
      const bx = bomb.x * CELL + CELL / 2;
      const by = bomb.y * CELL + CELL / 2;
      const urgency = 1 - bomb.timer / 5;
      const pulse = 1 + Math.sin(s.time * (10 + urgency * 20)) * 0.2;

      // Bomb body
      ctx.fillStyle = `rgb(${180 + urgency * 75}, ${40 - urgency * 40}, 0)`;
      ctx.shadowColor = '#ff3300';
      ctx.shadowBlur = 8 + urgency * 10;
      ctx.beginPath();
      ctx.arc(bx, by, (CELL / 2 - 2) * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Inner highlight
      ctx.fillStyle = '#ff6633';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, 3, 0, Math.PI * 2);
      ctx.fill();

      // Danger radius preview (faint)
      ctx.strokeStyle = `rgba(255, 50, 0, ${0.1 + urgency * 0.2})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(bx, by, CELL * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.shadowBlur = 0;
  }

  private drawProjectiles(s: MatchState): void {
    const { ctx } = this;
    for (const proj of s.projectiles) {
      const px = proj.x * CELL + CELL / 2;
      const py = proj.y * CELL + CELL / 2;

      // Projectile glow
      ctx.fillStyle = '#33ffcc';
      ctx.shadowColor = '#33ffcc';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, py, CELL / 3, 0, Math.PI * 2);
      ctx.fill();

      // Trail
      ctx.fillStyle = 'rgba(51, 255, 204, 0.3)';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(px - proj.dir.x * CELL * 0.5, py - proj.dir.y * CELL * 0.5, CELL / 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  private drawRoundIndicator(s: MatchState): void {
    const { ctx } = this;
    const cx = CANVAS_SIZE / 2;
    const y = 14;
    const dotR = 5;
    const gap = 16;
    const totalW = (s.totalRounds * 2 - 1) * gap;

    // P1 wins (left)
    for (let i = 0; i < s.totalRounds; i++) {
      const dx = cx - 80 - totalW / 2 + i * gap;
      ctx.beginPath();
      ctx.arc(dx, y, dotR, 0, Math.PI * 2);
      if (i < s.p1Wins) {
        ctx.fillStyle = '#0ff';
        ctx.shadowColor = '#0ff';
        ctx.shadowBlur = 8;
        ctx.fill();
      } else {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(0,255,255,0.3)';
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    // Round number
    ctx.textAlign = 'center';
    ctx.font = '10px Orbitron';
    ctx.fillStyle = '#888';
    ctx.fillText(`ROUND ${s.currentRound}/${s.totalRounds}`, cx, y + 4);

    // P2 wins (right)
    for (let i = 0; i < s.totalRounds; i++) {
      const dx = cx + 80 - totalW / 2 + i * gap;
      ctx.beginPath();
      ctx.arc(dx, y, dotR, 0, Math.PI * 2);
      if (i < s.p2Wins) {
        ctx.fillStyle = '#f0f';
        ctx.shadowColor = '#f0f';
        ctx.shadowBlur = 8;
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,0,255,0.3)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
  }

  private drawParticles(s: MatchState): void {
    const { ctx } = this;
    for (const p of s.particles) {
      ctx.globalAlpha = p.life;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  private drawFloatingTexts(s: MatchState): void {
    const { ctx } = this;
    for (const ft of s.floatingTexts) {
      ctx.globalAlpha = ft.life;
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 10;
      const scale = ft.scale ?? 1;
      const fontSize = Math.round(14 * scale);
      ctx.font = `bold ${fontSize}px Orbitron`;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}
