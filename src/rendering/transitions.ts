import type { GameState } from '../types.js';

export interface TransitionState {
  active: boolean;
  from: GameState;
  to: GameState;
  progress: number;
  duration: number;
}

export function createTransition(): TransitionState {
  return {
    active: false,
    from: 'title',
    to: 'title',
    progress: 0,
    duration: 0.3,
  };
}

export function startTransition(
  transition: TransitionState,
  from: GameState,
  to: GameState,
  duration = 0.3,
): void {
  transition.active = true;
  transition.from = from;
  transition.to = to;
  transition.progress = 0;
  transition.duration = duration;
}

export function updateTransition(transition: TransitionState, dt: number): boolean {
  if (!transition.active) return false;
  transition.progress += dt / transition.duration;
  if (transition.progress >= 1) {
    transition.progress = 1;
    transition.active = false;
    return true; // transition complete
  }
  return false;
}

export function drawTransition(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  transition: TransitionState,
): void {
  if (!transition.active && transition.progress <= 0) return;

  // Fade to black at midpoint, then fade out
  let alpha: number;
  if (transition.progress < 0.5) {
    // Fading in (to black)
    alpha = transition.progress * 2;
  } else {
    // Fading out (from black)
    alpha = (1 - transition.progress) * 2;
  }

  alpha = Math.max(0, Math.min(1, alpha));

  ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
