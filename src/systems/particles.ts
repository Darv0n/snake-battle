import type { FloatingText, Particle } from '../types.js';
import { CELL } from '../config.js';

export function spawnParticles(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  count = 15,
): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = 1 + Math.random() * 4;
    particles.push({
      x: x * CELL + CELL / 2,
      y: y * CELL + CELL / 2,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      life: 1,
      decay: 0.015 + Math.random() * 0.025,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

export function spawnFloatingText(
  texts: FloatingText[],
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
): void {
  texts.push({
    x: x * CELL + CELL / 2,
    y: y * CELL + CELL / 2,
    text,
    color,
    life: 1,
    decay: 0.02,
    scale,
  });
}

export function updateParticles(particles: Particle[]): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updateFloatingTexts(texts: FloatingText[]): void {
  for (let i = texts.length - 1; i >= 0; i--) {
    const ft = texts[i];
    ft.y -= 1.2;
    ft.life -= ft.decay;
    if (ft.life <= 0) texts.splice(i, 1);
  }
}
