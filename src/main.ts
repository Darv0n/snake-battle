import { Game } from './core/game.js';
import { KeyboardInput, applyDirection } from './core/input.js';
import { AudioEngine } from './audio/engine.js';
import { Renderer } from './rendering/renderer.js';
import { MatrixRain } from './rendering/matrix-rain.js';
import { getVisibleOptions } from './rendering/screens.js';
import { computeAIDirection } from './ai/snake-ai.js';
import { updateTransition, drawTransition } from './rendering/transitions.js';
import { WebRTCConnection } from './network/webrtc.js';
import { NetworkHost } from './network/host.js';
import { NetworkGuest } from './network/guest.js';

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

// ---- Network ----
let netHost: NetworkHost | null = null;
let netGuest: NetworkGuest | null = null;
let netConn: WebRTCConnection | null = null;

function cleanupNetwork(): void {
  if (netHost) { netHost.close(); netHost = null; }
  if (netGuest) { netGuest.close(); netGuest = null; }
  if (netConn) { netConn.close(); netConn = null; }
  game.state.lobbyCode = '';
  game.state.lobbyRole = 'none';
  game.state.lobbyStatus = '';
}

function isOnlineMode(): boolean {
  return game.opts.gameMode === 4;
}

function isGuestMode(): boolean {
  return netGuest !== null && netGuest.connected;
}

// ---- Event bus -> Audio ----
game.events.on('playerDied', () => audio.playDeath());
game.events.on('foodEaten', ({ player }) => {
  audio.playEat(player.combo, player === game.state.p1 ? 300 : 400);
});
game.events.on('powerUpCollected', () => audio.playPowerUp());
game.events.on('roundStarted', () => audio.playStart());
game.events.on('roundEnded', () => audio.playWin());
game.events.on('matchEnded', () => audio.playWin());
game.events.on('drillThrough', () => audio.playDrillThrough());

// ---- Event bus -> HUD ----
function updateHudScores(): void {
  p1ScoreEl.textContent = 'P1: ' + game.state.p1.score;
  const p2Label = game.opts.gameMode === 1 ? 'AI: ' : 'P2: ';
  p2ScoreEl.textContent = p2Label + game.state.p2.score;
}

game.events.on('foodEaten', updateHudScores);
game.events.on('playerDied', updateHudScores);

game.events.on('roundStarted', ({ round }) => {
  p1ScoreEl.textContent = 'P1: 0';
  const p2Label = game.opts.gameMode === 1 ? 'AI: 0' : 'P2: 0';
  p2ScoreEl.textContent = p2Label;
  const controls = game.opts.gameMode >= 1 && game.opts.gameMode <= 3
    ? 'ARROW KEYS'
    : 'P1: ARROWS \u00a0\u00a0 P2: WASD';
  msgEl.textContent = `ROUND ${round}/${game.state.totalRounds} \u00a0\u00a0 ${controls}`;
});

game.events.on('matchEnded', ({ winner }) => {
  const label = winner === 'DRAW' ? 'DRAW' : winner;
  msgEl.textContent = `${label} \u00a0\u00a0 [ SPACE FOR NEW MATCH ]`;
});

game.events.on('roundEnded', () => {
  msgEl.textContent = '[ SPACE FOR NEXT ROUND ]';
});

// ---- Network: Host Flow ----
async function startHost(): Promise<void> {
  const s = game.state;
  s.lobbyRole = 'host';
  s.lobbyStatus = 'GENERATING OFFER...';

  netConn = new WebRTCConnection();
  netConn.onStatusChange = (status) => {
    renderer.netStatus = status;
    if (status === 'connected') {
      s.lobbyStatus = 'OPPONENT CONNECTED!';
    } else if (status === 'disconnected' && s.gameState === 'lobby') {
      s.lobbyStatus = 'DISCONNECTED';
    }
  };

  try {
    const offer = await netConn.createOffer();
    s.lobbyCode = offer;
    s.lobbyStatus = 'WAITING FOR OPPONENT TO PASTE ANSWER...';
    netHost = new NetworkHost(netConn);
  } catch {
    s.lobbyStatus = 'FAILED TO CREATE OFFER';
  }
}

async function hostAcceptAnswer(answerStr: string): Promise<void> {
  if (!netConn) return;
  const s = game.state;
  s.lobbyStatus = 'CONNECTING...';
  try {
    await netConn.acceptAnswer(answerStr);
    s.lobbyStatus = 'HANDSHAKE COMPLETE - WAITING...';
  } catch {
    s.lobbyStatus = 'INVALID ANSWER CODE';
  }
}

// ---- Network: Guest Flow ----
async function startGuest(): Promise<void> {
  const s = game.state;
  s.lobbyRole = 'guest';
  s.lobbyStatus = 'PASTE HOST CODE AND PRESS ENTER';
  s.lobbyCode = '';
}

async function guestAcceptOffer(offerStr: string): Promise<void> {
  const s = game.state;
  s.lobbyStatus = 'GENERATING ANSWER...';

  netConn = new WebRTCConnection();
  netConn.onStatusChange = (status) => {
    renderer.netStatus = status;
    if (status === 'connected') {
      s.lobbyStatus = 'CONNECTED TO HOST!';
    } else if (status === 'disconnected' && s.gameState === 'lobby') {
      s.lobbyStatus = 'DISCONNECTED';
    }
  };

  try {
    const answer = await netConn.acceptOffer(offerStr);
    s.lobbyCode = answer;
    s.lobbyStatus = 'SHARE ANSWER CODE WITH HOST';
    netGuest = new NetworkGuest(netConn);
  } catch {
    s.lobbyStatus = 'INVALID HOST CODE';
  }
}

// ---- Input handling ----
document.addEventListener('click', () => {
  audio.resume();
  if (!isGuestMode()) {
    game.handleStartInput();
  }
});

document.addEventListener('keydown', (e) => {
  audio.resume();
  const s = game.state;

  // Lobby screen input
  if (s.gameState === 'lobby') {
    if (e.key === 'Escape') {
      cleanupNetwork();
      s.gameState = 'title';
      e.preventDefault();
      return;
    }

    // Role selection (no role chosen yet)
    if (s.lobbyRole === 'none') {
      if (e.key.toLowerCase() === 'h') {
        startHost();
        e.preventDefault();
        return;
      }
      if (e.key.toLowerCase() === 'j') {
        startGuest();
        e.preventDefault();
        return;
      }
      e.preventDefault();
      return;
    }

    // Host: waiting for answer paste
    if (s.lobbyRole === 'host' && netHost && !netHost.connected) {
      if (e.key.toLowerCase() === 'c' && s.lobbyCode) {
        navigator.clipboard.writeText(s.lobbyCode).then(() => {
          s.lobbyStatus = 'COPIED! SHARE WITH OPPONENT';
        });
        e.preventDefault();
        return;
      }
      if (e.key.toLowerCase() === 'v' || (e.ctrlKey && e.key.toLowerCase() === 'v')) {
        navigator.clipboard.readText().then((text) => {
          if (text.trim()) {
            hostAcceptAnswer(text.trim());
          }
        });
        e.preventDefault();
        return;
      }
      e.preventDefault();
      return;
    }

    // Guest: paste offer code
    if (s.lobbyRole === 'guest' && !netGuest) {
      if (e.key.toLowerCase() === 'v' || (e.ctrlKey && e.key.toLowerCase() === 'v')) {
        navigator.clipboard.readText().then((text) => {
          if (text.trim()) {
            guestAcceptOffer(text.trim());
          }
        });
        e.preventDefault();
        return;
      }
      e.preventDefault();
      return;
    }

    // Guest: copy answer code
    if (s.lobbyRole === 'guest' && netGuest && !netGuest.connected && s.lobbyCode) {
      if (e.key.toLowerCase() === 'c') {
        navigator.clipboard.writeText(s.lobbyCode).then(() => {
          s.lobbyStatus = 'COPIED! SHARE WITH HOST';
        });
        e.preventDefault();
        return;
      }
      e.preventDefault();
      return;
    }

    // Connected: space to start
    if (e.key === ' ' || e.key === 'Enter') {
      if (s.lobbyRole === 'host' && netHost && netHost.connected) {
        game.handleStartInput();
        netConn?.send({ type: 'start' });
        e.preventDefault();
        return;
      }
      if (s.lobbyRole === 'guest' && netGuest && netGuest.connected) {
        netGuest.sendStart();
        e.preventDefault();
        return;
      }
    }

    e.preventDefault();
    return;
  }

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
    if (s.gameState === 'title' && isOnlineMode()) {
      // Online mode: go to lobby instead of starting game
      s.gameState = 'lobby';
      s.lobbyRole = 'none';
      s.lobbyCode = '';
      s.lobbyStatus = '';
      e.preventDefault();
      return;
    }
    if (s.gameState !== 'playing') {
      if (!isGuestMode()) {
        game.handleStartInput();
      }
      e.preventDefault();
      return;
    }
  }

  // Player input during gameplay
  if (s.gameState === 'playing') {
    // Guest mode: send inputs to host instead of applying locally
    if (isGuestMode()) {
      if (p1Input.handleKeyDown(e.key)) {
        const dir = p1Input.getDirection();
        if (dir && netGuest) netGuest.sendDirection(dir);
      }
    } else {
      // P1: Arrow keys
      if (p1Input.handleKeyDown(e.key)) {
        const dir = p1Input.getDirection();
        if (dir) applyDirection(s.p1, dir);
      }

      // P2: WASD (PVP only)
      if (game.opts.gameMode === 0 && p2Input.handleKeyDown(e.key)) {
        const dir = p2Input.getDirection();
        if (dir) applyDirection(s.p2, dir);
      }
    }
  }

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
    e.preventDefault();
  }
});

// ---- Game Loop ----
function gameLoop(ts: number): void {
  rain.draw();

  const s = game.state;

  // Guest mode: receive state snapshots from host, render them, skip local game logic
  if (isGuestMode() && netGuest) {
    renderer.netStatus = netConn?.status ?? 'disconnected';
    renderer.netPing = netGuest.ping;

    // Check for start signal from host
    if (netGuest.consumeStartRequest()) {
      // Host started the game — we'll receive state shortly
    }

    const snapshot = netGuest.consumeState();
    if (snapshot) {
      // Apply received state
      Object.assign(game.state, snapshot.state);
      Object.assign(game.opts, snapshot.opts);
      // Restore lobby fields (not sent from host)
      game.state.lobbyRole = 'guest';
    }

    const lerpT = s.gameState === 'playing'
      ? Math.min(1, (ts - s.lastTick) / s.speed)
      : 1;

    renderer.draw(s, game.opts, lerpT);
    updateTransition(game.transition, 0.016);
    drawTransition(ctx, canvas, game.transition);

    // Ping display overlay for guest
    if (s.gameState === 'playing' && netGuest.connected) {
      drawNetPing(ctx, netGuest.ping);
    }

    // Disconnect detection
    if (!netGuest.connected && s.gameState === 'playing') {
      s.gameState = 'lobby';
      s.lobbyStatus = 'HOST DISCONNECTED';
    }

    requestAnimationFrame(gameLoop);
    return;
  }

  // Hit pause: skip game ticks but keep rendering
  if (s.hitPause > 0) {
    s.hitPause--;
    renderer.draw(s, game.opts, 1);
    requestAnimationFrame(gameLoop);
    return;
  }

  if (ts - s.lastTick >= s.speed) {
    // Online host: apply guest direction to P2
    if (isOnlineMode() && netHost && s.gameState === 'playing') {
      const guestDir = netHost.consumeGuestDirection();
      if (guestDir) applyDirection(s.p2, guestDir);

      // Check for disconnect
      if (!netHost.connected) {
        s.gameState = 'lobby';
        s.lobbyStatus = 'OPPONENT DISCONNECTED';
      }
    }

    // AI computes P2 direction before update (VS AI, Survival, Time Attack with AI)
    const aiModes = [1, 2, 3]; // VS AI, Survival, Time Attack (P2 is always AI in these)
    if (aiModes.includes(game.opts.gameMode) && s.gameState === 'playing' && s.p2.alive) {
      // Survival mode: difficulty scales with wave
      const difficulty = game.opts.gameMode === 2
        ? Math.min(3, Math.floor(s.survivalWave / 3))
        : game.opts.aiDifficulty;
      const aiDir = computeAIDirection(
        s,
        s.p2,
        s.p1,
        difficulty,
      );
      if (aiDir) applyDirection(s.p2, aiDir);
    }
    game.update();
    s.lastTick = ts;

    // Host: send state to guest after each game tick
    if (isOnlineMode() && netHost && netHost.connected) {
      netHost.sendState(s, game.opts);
    }
  }

  // Compute interpolation factor between ticks
  const lerpT = s.gameState === 'playing'
    ? Math.min(1, (ts - s.lastTick) / s.speed)
    : 1;

  // Update renderer network status for lobby screen
  if (netHost) {
    renderer.netStatus = netConn?.status ?? 'disconnected';
    renderer.netPing = netHost.ping;
  }

  renderer.draw(s, game.opts, lerpT);

  // Screen transitions
  updateTransition(game.transition, 0.016);
  drawTransition(ctx, canvas, game.transition);

  // Host: ping overlay during gameplay
  if (isOnlineMode() && netHost && netHost.connected && s.gameState === 'playing') {
    drawNetPing(ctx, netHost.ping);
  }

  requestAnimationFrame(gameLoop);
}

/** Draw a small ping indicator in the top-right corner */
function drawNetPing(ctx2d: CanvasRenderingContext2D, ping: number): void {
  ctx2d.save();
  ctx2d.textAlign = 'right';
  ctx2d.font = '9px Orbitron';
  ctx2d.fillStyle = ping < 50 ? '#0f0' : ping < 100 ? '#ff0' : '#f44';
  ctx2d.globalAlpha = 0.7;
  ctx2d.fillText(`${ping}ms`, canvas.width - 8, canvas.height - 8);
  ctx2d.globalAlpha = 1;
  ctx2d.restore();
}

game.state.lastTick = 0;
requestAnimationFrame(gameLoop);
