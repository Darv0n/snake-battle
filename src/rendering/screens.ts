import type { GameOptions, MatchState, OptionRow } from '../types.js';
import type { ConnectionStatus } from '../network/connection.js';
import { OPTION_ROWS, ROUND_LABELS, MODE_LABELS, AI_DIFFICULTY_LABELS, WALL_MODE_LABELS, TIME_ATTACK_LABELS } from '../config.js';

export function getVisibleOptions(opts: GameOptions): OptionRow[] {
  return OPTION_ROWS.filter((row) => {
    if (row.parent && !(opts[row.parent] as boolean)) return false;
    return true;
  });
}

export function drawTitle(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  s: MatchState,
  opts: GameOptions,
): void {
  ctx.textAlign = 'center';

  // Animated title
  const title = 'SNAKE';
  title.split('').forEach((ch, i) => {
    const wave = Math.sin(s.time * 3 + i * 0.8) * 8;
    const h = (s.time * 60 + i * 50) % 360;
    ctx.shadowColor = `hsl(${h}, 100%, 50%)`;
    ctx.shadowBlur = 25;
    ctx.fillStyle = `hsl(${h}, 100%, 65%)`;
    ctx.font = 'bold 60px Orbitron';
    ctx.fillText(ch, canvas.width / 2 - 95 + i * 48, canvas.height / 2 - 60 + wave);
  });

  // Subtitle
  ctx.shadowColor = '#f0f';
  ctx.shadowBlur = 15;
  ctx.fillStyle = '#f0f';
  ctx.font = 'bold 24px Orbitron';
  ctx.fillText('BATTLE', canvas.width / 2, canvas.height / 2 - 10);

  // Mode + Best of N
  ctx.shadowColor = '#ff0';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ff0';
  ctx.font = 'bold 14px Orbitron';
  let modeLabel: string;
  if (opts.gameMode === 1) {
    modeLabel = `VS AI (${AI_DIFFICULTY_LABELS[opts.aiDifficulty]})`;
  } else if (opts.gameMode === 2) {
    modeLabel = 'SURVIVAL';
  } else if (opts.gameMode === 3) {
    modeLabel = `TIME ATTACK (${TIME_ATTACK_LABELS[opts.rounds] || '90s'})`;
  } else if (opts.gameMode === 4) {
    modeLabel = 'ONLINE';
  } else {
    modeLabel = MODE_LABELS[opts.gameMode];
  }
  const roundsLabel = (opts.gameMode === 3 || opts.gameMode === 4) ? '' : `  \u2022  ${ROUND_LABELS[opts.rounds]}`;
  ctx.fillText(`${modeLabel}${roundsLabel}`, canvas.width / 2, canvas.height / 2 + 20);

  // Controls
  ctx.shadowBlur = 0;
  ctx.font = '12px Orbitron';
  if (opts.gameMode >= 1 && opts.gameMode <= 3) {
    // AI modes: solo controls
    ctx.fillStyle = '#0ff';
    ctx.fillText('ARROW KEYS TO MOVE', canvas.width / 2, canvas.height / 2 + 50);
  } else if (opts.gameMode === 4) {
    // Online mode
    ctx.fillStyle = '#0ff';
    ctx.fillText('ARROW KEYS TO MOVE', canvas.width / 2, canvas.height / 2 + 50);
  } else {
    ctx.fillStyle = '#0ff';
    ctx.fillText('P1: ARROW KEYS', canvas.width / 2, canvas.height / 2 + 45);
    ctx.fillStyle = '#f0f';
    ctx.fillText('P2: WASD', canvas.width / 2, canvas.height / 2 + 63);
  }

  // Settings summary
  const summaryY = opts.gameMode === 1 ? canvas.height / 2 + 72 : canvas.height / 2 + 82;
  ctx.font = '10px Orbitron';
  ctx.fillStyle = '#555';
  const wrapStr = opts.wrapMode ? 'WRAP' : 'CLASSIC';
  const puStr = opts.powerUps ? 'ON' : 'OFF';
  const wallStr = WALL_MODE_LABELS[opts.closingWalls];
  ctx.fillText(
    `${wrapStr} | POWER-UPS: ${puStr} | WALLS: ${wallStr}`,
    canvas.width / 2,
    summaryY,
  );

  // Options hint
  const hintY = summaryY + 18;
  ctx.shadowColor = '#ff0';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ff0';
  ctx.font = '11px Orbitron';
  ctx.fillText('[TAB] OPTIONS', canvas.width / 2, hintY);
  ctx.shadowBlur = 0;

  // Blink
  ctx.shadowColor = '#0ff';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#0ff';
  ctx.font = '14px Orbitron';
  if (Math.sin(s.time * 4) > 0) {
    ctx.fillText('PRESS SPACE', canvas.width / 2, hintY + 25);
  }
  ctx.shadowBlur = 0;
}

export function drawOptions(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  s: MatchState,
  opts: GameOptions,
): void {
  ctx.textAlign = 'center';

  // Title
  ctx.shadowColor = '#0ff';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#0ff';
  ctx.font = 'bold 28px Orbitron';
  ctx.fillText('CONTROL PANEL', canvas.width / 2, 60);

  // Decorative line
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(0,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(100, 75);
  ctx.lineTo(canvas.width - 100, 75);
  ctx.stroke();

  const visible = getVisibleOptions(opts);
  const startY = 120;
  const rowH = 38;
  const panelX = 80;
  const panelW = canvas.width - 160;

  // Scroll: keep cursor row visible within the panel area
  const maxVisibleY = canvas.height - 80; // leave room for footer
  const panelH = maxVisibleY - startY;
  const maxVisibleRows = Math.floor(panelH / rowH);
  let scrollOffset = 0;
  if (visible.length > maxVisibleRows) {
    // Scroll so cursor stays centered when possible
    const idealTop = s.optCursor - Math.floor(maxVisibleRows / 2);
    const maxScroll = visible.length - maxVisibleRows;
    scrollOffset = Math.max(0, Math.min(idealTop, maxScroll));
  }

  // Clip to panel area so scrolled-off rows don't bleed into header
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, startY - 22, canvas.width, maxVisibleY - startY + 22);
  ctx.clip();

  visible.forEach((row, i) => {
    const y = startY + (i - scrollOffset) * rowH;
    // Skip rows outside visible area
    if (y < startY - rowH || y > maxVisibleY + rowH) return;
    const selected = i === s.optCursor;
    const isChild = !!row.parent;

    // Selection highlight
    if (selected) {
      const grd = ctx.createLinearGradient(panelX, y - 14, panelX + panelW, y - 14);
      grd.addColorStop(0, 'rgba(0,255,255,0.0)');
      grd.addColorStop(0.15, 'rgba(0,255,255,0.08)');
      grd.addColorStop(0.85, 'rgba(0,255,255,0.08)');
      grd.addColorStop(1, 'rgba(0,255,255,0.0)');
      ctx.fillStyle = grd;
      ctx.fillRect(panelX, y - 14, panelW, rowH - 4);

      // Cursor arrow
      ctx.fillStyle = '#0ff';
      ctx.shadowColor = '#0ff';
      ctx.shadowBlur = 8;
      ctx.font = '14px Orbitron';
      ctx.textAlign = 'left';
      ctx.fillText('>', panelX + 6, y + 5);
      ctx.shadowBlur = 0;
    }

    // Label
    ctx.textAlign = 'left';
    const labelX = panelX + (isChild ? 40 : 24);
    ctx.font = (row.group === 'header' ? 'bold ' : '') + '13px Orbitron';
    ctx.fillStyle = selected ? '#fff' : isChild ? '#999' : '#ccc';
    ctx.fillText(row.label, labelX, y + 5);

    // Value
    ctx.textAlign = 'right';
    const valX = panelX + panelW - 16;

    if (row.type === 'toggle') {
      const on = opts[row.key] as boolean;
      const trackW = 28;
      const trackH = 14;
      const tx = valX - trackW;
      const ty = y - 2;

      // Track
      ctx.fillStyle = on ? 'rgba(0,255,100,0.25)' : 'rgba(255,60,60,0.15)';
      ctx.beginPath();
      const rr = 7;
      ctx.moveTo(tx + rr, ty);
      ctx.arcTo(tx + trackW, ty, tx + trackW, ty + trackH, rr);
      ctx.arcTo(tx + trackW, ty + trackH, tx, ty + trackH, rr);
      ctx.arcTo(tx, ty + trackH, tx, ty, rr);
      ctx.arcTo(tx, ty, tx + trackW, ty, rr);
      ctx.closePath();
      ctx.fill();

      // Knob
      const dotR = 7;
      const knobX = on ? tx + trackW - dotR - 1 : tx + dotR + 1;
      ctx.fillStyle = on ? '#0f0' : '#f44';
      ctx.shadowColor = on ? '#0f0' : '#f44';
      ctx.shadowBlur = selected ? 10 : 4;
      ctx.beginPath();
      ctx.arc(knobX, ty + trackH / 2, dotR - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // ON/OFF text
      ctx.font = '9px Orbitron';
      ctx.fillStyle = on ? '#0f0' : '#f44';
      ctx.fillText(on ? 'ON' : 'OFF', tx - 6, y + 4);
    } else if (row.type === 'cycle') {
      const val = opts[row.key] as number;
      const label = row.labels[val];
      ctx.font = '13px Orbitron';
      ctx.textAlign = 'right';
      const arrowColor = selected ? '#0ff' : '#555';
      ctx.fillStyle = arrowColor;
      ctx.fillText('<  ' + label + '  >', valX, y + 5);
    }

    // Separator line for headers
    if (row.group === 'header' && i > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(panelX + 10, y - 18);
      ctx.lineTo(panelX + panelW - 10, y - 18);
      ctx.stroke();
    }
  });

  // Restore from clip region
  ctx.restore();

  // Scroll indicator arrows
  if (visible.length > maxVisibleRows) {
    ctx.textAlign = 'center';
    ctx.font = '10px Orbitron';
    ctx.fillStyle = '#555';
    if (scrollOffset > 0) {
      ctx.fillText('\u25B2', canvas.width / 2, startY - 8);
    }
    if (scrollOffset < visible.length - maxVisibleRows) {
      ctx.fillText('\u25BC', canvas.width / 2, maxVisibleY + 14);
    }
  }

  // Footer (fixed position at bottom)
  ctx.textAlign = 'center';
  ctx.font = '10px Orbitron';
  ctx.fillStyle = '#555';
  const footY = canvas.height - 40;
  ctx.fillText('UP/DOWN: NAVIGATE    ENTER/LEFT/RIGHT: CHANGE', canvas.width / 2, footY);
  ctx.fillText('ESC: BACK TO TITLE', canvas.width / 2, footY + 18);

  // Decorative corner brackets (fixed to panel edges)
  const bSz = 12;
  ctx.strokeStyle = 'rgba(0,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(panelX, startY - 22 + bSz);
  ctx.lineTo(panelX, startY - 22);
  ctx.lineTo(panelX + bSz, startY - 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(panelX + panelW - bSz, startY - 22);
  ctx.lineTo(panelX + panelW, startY - 22);
  ctx.lineTo(panelX + panelW, startY - 22 + bSz);
  ctx.stroke();
  const bY = footY - 8;
  ctx.beginPath();
  ctx.moveTo(panelX, bY - bSz);
  ctx.lineTo(panelX, bY);
  ctx.lineTo(panelX + bSz, bY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(panelX + panelW - bSz, bY);
  ctx.lineTo(panelX + panelW, bY);
  ctx.lineTo(panelX + panelW, bY - bSz);
  ctx.stroke();
}

export function drawRoundEnd(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  s: MatchState,
): void {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';

  const winColor = s.winner.startsWith('P1')
    ? '#0ff'
    : s.winner.startsWith('P2')
      ? '#f0f'
      : '#ff4444';
  ctx.shadowColor = winColor;
  ctx.shadowBlur = 30;
  ctx.fillStyle = winColor;
  ctx.font = 'bold 36px Orbitron';
  ctx.fillText(s.winner, canvas.width / 2, canvas.height / 2 - 60);

  // Round counter
  ctx.shadowBlur = 0;
  ctx.font = '12px Orbitron';
  ctx.fillStyle = '#888';
  ctx.fillText(`ROUND ${s.currentRound} OF ${s.totalRounds}`, canvas.width / 2, canvas.height / 2 - 35);

  // Round scores
  ctx.font = '13px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`Round: ${s.p1.score}`, canvas.width / 2 - 80, canvas.height / 2 - 10);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`Round: ${s.p2.score}`, canvas.width / 2 + 80, canvas.height / 2 - 10);

  // Running match total
  ctx.font = 'bold 16px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`${s.p1MatchScore}`, canvas.width / 2 - 80, canvas.height / 2 + 15);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`${s.p2MatchScore}`, canvas.width / 2 + 80, canvas.height / 2 + 15);
  ctx.font = '10px Orbitron';
  ctx.fillStyle = '#666';
  ctx.fillText('MATCH TOTAL', canvas.width / 2 - 80, canvas.height / 2 + 30);
  ctx.fillText('MATCH TOTAL', canvas.width / 2 + 80, canvas.height / 2 + 30);

  // Round wins tally
  ctx.font = '11px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`${s.p1Wins} wins`, canvas.width / 2 - 80, canvas.height / 2 + 48);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`${s.p2Wins} wins`, canvas.width / 2 + 80, canvas.height / 2 + 48);

  ctx.font = '13px Orbitron';
  ctx.fillStyle = '#666';
  if (Math.sin(s.time * 4) > 0) {
    ctx.fillText('SPACE FOR NEXT ROUND', canvas.width / 2, canvas.height / 2 + 75);
  }
}

export function drawMatchEnd(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  s: MatchState,
): void {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';

  const isDraw = s.winner === 'DRAW';
  const isP1 = s.p1MatchScore > s.p2MatchScore;
  const winColor = isDraw ? '#ff4444' : isP1 ? '#0ff' : '#f0f';

  ctx.shadowColor = winColor;
  ctx.shadowBlur = 30;
  ctx.fillStyle = winColor;
  ctx.font = 'bold 40px Orbitron';
  ctx.fillText(isDraw ? 'DRAW!' : isP1 ? 'P1 WINS!' : 'P2 WINS!', canvas.width / 2, canvas.height / 2 - 60);

  ctx.font = 'bold 22px Orbitron';
  ctx.fillText(isDraw ? 'NO WINNER' : 'MATCH CHAMPION', canvas.width / 2, canvas.height / 2 - 20);

  // Final scores
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`${s.p1MatchScore}`, canvas.width / 2 - 80, canvas.height / 2 + 15);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`${s.p2MatchScore}`, canvas.width / 2 + 80, canvas.height / 2 + 15);

  ctx.font = '11px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`${s.p1Wins} rounds won`, canvas.width / 2 - 80, canvas.height / 2 + 35);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`${s.p2Wins} rounds won`, canvas.width / 2 + 80, canvas.height / 2 + 35);

  ctx.font = '13px Orbitron';
  ctx.fillStyle = '#666';
  if (Math.sin(s.time * 4) > 0) {
    ctx.fillText('SPACE FOR NEW MATCH', canvas.width / 2, canvas.height / 2 + 70);
  }
}

export function drawLobby(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  s: MatchState,
  _opts: GameOptions,
  connStatus: ConnectionStatus,
  ping: number,
): void {
  ctx.textAlign = 'center';
  const cx = canvas.width / 2;

  // Title
  ctx.shadowColor = '#0ff';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#0ff';
  ctx.font = 'bold 28px Orbitron';
  ctx.fillText('ONLINE', cx, 60);

  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(0,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(100, 75);
  ctx.lineTo(canvas.width - 100, 75);
  ctx.stroke();

  // Role indicator
  ctx.font = 'bold 16px Orbitron';
  if (s.lobbyRole === 'host') {
    ctx.fillStyle = '#0ff';
    ctx.fillText('HOST', cx, 110);
  } else if (s.lobbyRole === 'guest') {
    ctx.fillStyle = '#f0f';
    ctx.fillText('GUEST', cx, 110);
  } else {
    ctx.fillStyle = '#888';
    ctx.fillText('CHOOSE ROLE', cx, 110);

    // Host/Guest buttons
    ctx.font = '14px Orbitron';
    ctx.fillStyle = '#0ff';
    ctx.shadowColor = '#0ff';
    ctx.shadowBlur = 8;
    ctx.fillText('[H] HOST GAME', cx, 160);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#f0f';
    ctx.shadowColor = '#f0f';
    ctx.shadowBlur = 8;
    ctx.fillText('[J] JOIN GAME', cx, 195);
    ctx.shadowBlur = 0;

    ctx.font = '10px Orbitron';
    ctx.fillStyle = '#555';
    ctx.fillText('ESC: BACK TO TITLE', cx, canvas.height - 30);
    return;
  }

  // Connection status
  const statusY = 140;
  ctx.font = '12px Orbitron';
  if (connStatus === 'connected') {
    ctx.fillStyle = '#0f0';
    ctx.shadowColor = '#0f0';
    ctx.shadowBlur = 6;
    ctx.fillText('CONNECTED', cx, statusY);
    ctx.shadowBlur = 0;

    // Ping display
    ctx.font = '10px Orbitron';
    ctx.fillStyle = ping < 50 ? '#0f0' : ping < 100 ? '#ff0' : '#f44';
    ctx.fillText(`PING: ${ping}ms`, cx, statusY + 18);

    // Ready to play
    ctx.font = '14px Orbitron';
    ctx.fillStyle = '#0ff';
    if (Math.sin(s.time * 4) > 0) {
      ctx.shadowColor = '#0ff';
      ctx.shadowBlur = 10;
      ctx.fillText('PRESS SPACE TO START', cx, canvas.height / 2 + 40);
      ctx.shadowBlur = 0;
    }
  } else if (connStatus === 'connecting') {
    ctx.fillStyle = '#ff0';
    const dots = '.'.repeat(Math.floor(s.time * 2) % 4);
    ctx.fillText('CONNECTING' + dots, cx, statusY);
  } else {
    ctx.fillStyle = '#888';
    ctx.fillText('WAITING', cx, statusY);
  }

  // Lobby code display
  if (s.lobbyCode) {
    const codeY = 200;
    ctx.font = '10px Orbitron';
    ctx.fillStyle = '#888';

    if (s.lobbyRole === 'host' && connStatus !== 'connected') {
      ctx.fillText('1. COPY THIS OFFER CODE AND SHARE IT:', cx, codeY);
    } else if (s.lobbyRole === 'guest' && connStatus !== 'connected') {
      ctx.fillText('YOUR ANSWER CODE (SHARE WITH HOST):', cx, codeY);
    }

    // Code box
    const codeBoxY = codeY + 15;
    const boxW = 420;
    const boxH = 28;
    ctx.fillStyle = 'rgba(0,255,255,0.05)';
    ctx.fillRect(cx - boxW / 2, codeBoxY, boxW, boxH);
    ctx.strokeStyle = 'rgba(0,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - boxW / 2, codeBoxY, boxW, boxH);

    // Code text (truncated for display)
    ctx.font = '8px monospace';
    ctx.fillStyle = '#0ff';
    const displayCode = s.lobbyCode.length > 60
      ? s.lobbyCode.substring(0, 57) + '...'
      : s.lobbyCode;
    ctx.fillText(displayCode, cx, codeBoxY + 18);

    // Action hints
    ctx.font = '9px Orbitron';
    ctx.fillStyle = '#555';
    if (s.lobbyRole === 'host' && connStatus !== 'connected') {
      ctx.fillText('[C] COPY  |  [V] PASTE ANSWER FROM GUEST', cx, codeBoxY + boxH + 16);
    } else if (s.lobbyRole === 'guest' && connStatus !== 'connected') {
      ctx.fillText('[C] COPY ANSWER  |  [V] PASTE HOST OFFER', cx, codeBoxY + boxH + 16);
    }
  }

  // Status message
  if (s.lobbyStatus) {
    ctx.font = '11px Orbitron';
    ctx.fillStyle = '#ff0';
    ctx.fillText(s.lobbyStatus, cx, canvas.height / 2 + 10);
  }

  // Footer
  ctx.font = '10px Orbitron';
  ctx.fillStyle = '#555';
  ctx.fillText('ESC: BACK TO TITLE', cx, canvas.height - 30);
}
