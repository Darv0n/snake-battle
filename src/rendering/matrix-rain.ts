import { MATRIX_CHARS, MATRIX_FONT_SIZE } from '../config.js';

export class MatrixRain {
  private columns = 0;
  private drops: number[] = [];
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  private resize(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.columns = Math.floor(this.canvas.width / MATRIX_FONT_SIZE);
    this.drops = Array.from({ length: this.columns }, () => Math.random() * -100);
  }

  draw(): void {
    const { ctx, canvas, drops } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = MATRIX_FONT_SIZE + 'px monospace';
    for (let i = 0; i < drops.length; i++) {
      const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
      const alpha = 0.15 + Math.random() * 0.15;
      ctx.fillStyle = `rgba(0, 255, 100, ${alpha})`;
      ctx.fillText(ch, i * MATRIX_FONT_SIZE, drops[i] * MATRIX_FONT_SIZE);
      if (drops[i] * MATRIX_FONT_SIZE > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    }
  }
}
