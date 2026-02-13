import { Game } from './core/game.js';
import { KeyboardInput, applyDirection } from './core/input.js';
import { AudioEngine } from './audio/engine.js';
import { Renderer } from './rendering/renderer.js';
import { MatrixRain } from './rendering/matrix-rain.js';
import { getVisibleOptions } from './rendering/screens.js';

// ---- DOM ----
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const bgCanvas = document.getElementById('bgCanvas') as HTMLCanvasElement;
const bgCtx = bgCanvas.getContext('2d')!;
const p1ScoreEl = document.getElementById('p1score')!;
const p2ScoreEl = document.getElementById('p2score')!;
const msgEl = document.getElementById('msg')!;

// ---- Subsystems ----
const audio = new AudioEngine();
const renderer = new Renderer(canvas, ctx);
const rain = new MatrixRain(bgCanvas, bgCtx);
const game = new Game();

// ---- Input ----
const p1Input = new KeyboardInput('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', true);
const p2Input = new KeyboardInput('w', 's', 'a', 'd', false);

// ---- Event bus -> Audio ----
game.events.on('playerDied', () => audio.playDeath());
game.events.on('foodEaten', ({ player }) => {
  audio.playEat(player.combo, player === game.state.p1 ? 300 : 400);
});
game.events.on('powerUpCollected', () => audio.playPowerUp());
game.events.on('roundStarted', () => audio.playStart());
game.events.on('roundEnded', () => audio.playWin());
game.events.on('matchEnded', () => audio.playWin());

// ---- Event bus -> HUD ----
game.events.on('foodEaten', () => {
  p1ScoreEl.textContent = 'P1: ' + game.state.p1.score;
  p2ScoreEl.textContent = 'P2: ' + game.state.p2.score;
});

game.events.on('roundStarted', ({ round }) => {
  p1ScoreEl.textContent = 'P1: 0';
  p2ScoreEl.textContent = 'P2: 0';
  msgEl.textContent = `ROUND ${round} \u00a0\u00a0 P1: ARROWS \u00a0\u00a0 P2: WASD`;
});

game.events.on('matchEnded', () => {
  msgEl.textContent = '[ SPACE FOR NEW MATCH ]';
});

game.events.on('roundEnded', () => {
  msgEl.textContent = '[ SPACE FOR NEXT ROUND ]';
});

// ---- Input handling ----
document.addEventListener('click', () => {
  audio.resume();
  game.handleStartInput();
});

document.addEventListener('keydown', (e) => {
  audio.resume();
  const s = game.state;

  // Options screen navigation
  if (s.gameState === 'options') {
    const k = e.key.toLowerCase();
    const visible = getVisibleOptions(game.opts);

    if (e.key === 'Escape' || e.key === 'Tab') {
      s.gameState = 'title';
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowUp' || k === 'w') {
      s.optCursor = (s.optCursor - 1 + visible.length) % visible.length;
      audio.playNav();
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown' || k === 's') {
      s.optCursor = (s.optCursor + 1) % visible.length;
      audio.playNav();
      e.preventDefault();
      return;
    }
    if (
      e.key === 'Enter' ||
      e.key === 'ArrowRight' ||
      e.key === 'ArrowLeft' ||
      e.key === ' ' ||
      k === 'a' ||
      k === 'd'
    ) {
      const row = visible[s.optCursor];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const o = game.opts as any;
      if (row.type === 'toggle') {
        o[row.key] = !o[row.key];
      } else if (row.type === 'cycle') {
        const dir = e.key === 'ArrowLeft' || k === 'a' ? -1 : 1;
        const len = row.labels.length;
        o[row.key] = ((o[row.key] + dir + len) % len);
      }
      audio.playToggle();
      e.preventDefault();
      return;
    }
    e.preventDefault();
    return;
  }

  if (e.key === 'Tab') {
    if (s.gameState === 'title') {
      s.gameState = 'options';
      e.preventDefault();
      return;
    }
  }

  if (e.key === ' ' || e.key === 'Enter') {
    if (s.gameState !== 'playing') {
      game.handleStartInput();
      e.preventDefault();
      return;
    }
  }

  // Player input during gameplay
  if (s.gameState === 'playing') {
    // P1: Arrow keys
    if (p1Input.handleKeyDown(e.key)) {
      const dir = p1Input.getDirection();
      if (dir) applyDirection(s.p1, dir);
    }

    // P2: WASD
    if (p2Input.handleKeyDown(e.key)) {
      const dir = p2Input.getDirection();
      if (dir) applyDirection(s.p2, dir);
    }
  }

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
    e.preventDefault();
  }
});

// ---- Clamp options cursor when visible options change ----
// (handled in draw via getVisibleOptions; cursor auto-clamps in original too)

// ---- Game Loop ----
function gameLoop(ts: number): void {
  rain.draw();

  const effectiveSpeed = game.getEffectiveSpeed();
  if (ts - game.state.lastTick >= effectiveSpeed) {
    game.update();
    game.state.lastTick = ts;
  }

  renderer.draw(game.state, game.opts);
  requestAnimationFrame(gameLoop);
}

game.state.lastTick = 0;
requestAnimationFrame(gameLoop);
