import type { GameOptions, MatchState, Player } from '../types.js';
import { GRID, CELL, CANVAS_SIZE, POWER_UP_TYPES } from '../config.js';
import { updateParticles, updateFloatingTexts } from '../systems/particles.js';
import { drawTitle, drawOptions, drawRoundEnd, drawMatchEnd } from './screens.js';

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.ctx = ctx;
  }

  draw(state: MatchState, opts: GameOptions): void {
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

    // Snakes
    this.drawSnake(s.p1);
    this.drawSnake(s.p2);
    this.drawEffectIndicators(s.p1);
    this.drawEffectIndicators(s.p2);

    // Power-up
    this.drawPowerUp(s);

    // Round indicator
    this.drawRoundIndicator(s);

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

  private drawSnake(player: Player): void {
    if (!player.alive) return;
    const { ctx } = this;
    const d = player.dir;

    // Glow trail
    player.snake.forEach((seg, i) => {
      if (i > player.snake.length * 0.7) return;
      const alpha = 0.08 * (1 - i / player.snake.length);
      ctx.fillStyle = `hsla(${(player.hue + i * 3) % 360}, 100%, 50%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(seg.x * CELL + CELL / 2, seg.y * CELL + CELL / 2, CELL, 0, Math.PI * 2);
      ctx.fill();
    });

    // Body
    player.snake.forEach((seg, i) => {
      const segHue = (player.hue + i * 4) % 360;
      const light = i === 0 ? 65 : Math.max(35, 60 - i * 0.8);
      const sat = i === 0 ? 100 : 85;

      ctx.shadowColor = `hsl(${segHue}, 100%, 50%)`;
      ctx.shadowBlur = i === 0 ? 15 : 6;

      const pad = 1.5;
      const r = 3;
      const x = seg.x * CELL + pad;
      const y = seg.y * CELL + pad;
      const w = CELL - pad * 2;
      const h = CELL - pad * 2;

      ctx.fillStyle = `hsl(${segHue}, ${sat}%, ${light}%)`;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      ctx.fill();

      // Eyes on head
      if (i === 0) {
        ctx.shadowBlur = 0;
        const cx = seg.x * CELL + CELL / 2;
        const cy = seg.y * CELL + CELL / 2;
        const eyeOff = 3;
        let e1x: number, e1y: number, e2x: number, e2y: number;
        if (d.x === 1) {
          e1x = cx + 3;
          e1y = cy - eyeOff;
          e2x = cx + 3;
          e2y = cy + eyeOff;
        } else if (d.x === -1) {
          e1x = cx - 3;
          e1y = cy - eyeOff;
          e2x = cx - 3;
          e2y = cy + eyeOff;
        } else if (d.y === -1) {
          e1x = cx - eyeOff;
          e1y = cy - 3;
          e2x = cx + eyeOff;
          e2y = cy - 3;
        } else {
          e1x = cx - eyeOff;
          e1y = cy + 3;
          e2x = cx + eyeOff;
          e2y = cy + 3;
        }
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(e1x, e1y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e2x, e2y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(e1x + d.x * 0.7, e1y + d.y * 0.7, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e2x + d.x * 0.7, e2y + d.y * 0.7, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.shadowBlur = 0;
  }

  private drawFood(s: MatchState): void {
    const { ctx } = this;
    const fPulse = 1 + Math.sin(s.foodPulse) * 0.15;
    const fx = s.food.x * CELL + CELL / 2;
    const fy = s.food.y * CELL + CELL / 2;

    const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, CELL * 1.5);
    grad.addColorStop(0, s.currentFood.glow + '33');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(fx - CELL * 1.5, fy - CELL * 1.5, CELL * 3, CELL * 3);

    ctx.shadowColor = s.currentFood.glow;
    ctx.shadowBlur = 20;
    ctx.fillStyle = s.currentFood.color;
    ctx.beginPath();
    ctx.arc(fx, fy, (CELL / 2 - 2) * fPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(fx - 2, fy - 2, 3 * fPulse, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPowerUp(s: MatchState): void {
    if (!s.powerUp) return;
    const { ctx } = this;
    const px = s.powerUp.x * CELL + CELL / 2;
    const py = s.powerUp.y * CELL + CELL / 2;
    const rot = s.time * 3;
    const pulse = 1 + Math.sin(s.time * 5) * 0.15;
    const sz = (CELL / 2 - 1) * pulse;

    // Glow
    const grad = ctx.createRadialGradient(px, py, 0, px, py, CELL * 1.5);
    grad.addColorStop(0, s.powerUp.type.color + '44');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(px - CELL * 1.5, py - CELL * 1.5, CELL * 3, CELL * 3);

    // Diamond shape
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.shadowColor = s.powerUp.type.color;
    ctx.shadowBlur = 15;
    ctx.fillStyle = s.powerUp.type.color;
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
    ctx.fillText(s.powerUp.type.icon, 0, 1);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  }

  private drawEffectIndicators(player: Player): void {
    if (!player.alive) return;
    const { ctx } = this;
    const head = player.snake[0];
    const hx = head.x * CELL + CELL / 2;
    const hy = head.y * CELL - 4;
    let offsetX = -8;

    for (const type of POWER_UP_TYPES) {
      if (player.effects[type.name] > 0) {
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

    // Shield ring
    if (player.effects.shield > 0) {
      ctx.strokeStyle = '#00ff8888';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00ff88';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(head.x * CELL + CELL / 2, head.y * CELL + CELL / 2, CELL / 2 + 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Freeze overlay
    if (player.effects.freeze > 0) {
      ctx.fillStyle = 'rgba(68,170,255,0.3)';
      ctx.fillRect(head.x * CELL, head.y * CELL, CELL, CELL);
    }
  }

  private drawObstacles(s: MatchState): void {
    const { ctx } = this;
    for (const o of s.obstacles) {
      const ox = o.x * CELL;
      const oy = o.y * CELL;
      const pulse = 0.6 + Math.sin(s.time * 6) * 0.2;

      ctx.fillStyle = `rgba(180, 40, 20, ${pulse})`;
      ctx.shadowColor = '#ff4400';
      ctx.shadowBlur = 4;
      ctx.fillRect(ox + 1, oy + 1, CELL - 2, CELL - 2);

      ctx.strokeStyle = `rgba(255, 100, 30, ${0.4 + Math.sin(s.time * 4) * 0.2})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + 1, oy + 1, CELL - 2, CELL - 2);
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

  private drawRoundIndicator(s: MatchState): void {
    const { ctx } = this;
    const cx = CANVAS_SIZE / 2;
    const y = 14;
    const dotR = 5;
    const gap = 16;
    const totalW = (s.winsNeeded * 2 - 1) * gap;

    // P1 wins (left)
    for (let i = 0; i < s.winsNeeded; i++) {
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
    ctx.fillText(`ROUND ${s.currentRound}`, cx, y + 4);

    // P2 wins (right)
    for (let i = 0; i < s.winsNeeded; i++) {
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
      ctx.font = 'bold 14px Orbitron';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}
