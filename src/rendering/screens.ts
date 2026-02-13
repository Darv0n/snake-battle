import type { GameOptions, MatchState, OptionRow } from '../types.js';
import { OPTION_ROWS, ROUND_LABELS } from '../config.js';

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

  // Best of N
  ctx.shadowColor = '#ff0';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ff0';
  ctx.font = 'bold 14px Orbitron';
  ctx.fillText(ROUND_LABELS[opts.rounds], canvas.width / 2, canvas.height / 2 + 20);

  // Controls
  ctx.shadowBlur = 0;
  ctx.font = '12px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText('P1: ARROW KEYS', canvas.width / 2, canvas.height / 2 + 45);
  ctx.fillStyle = '#f0f';
  ctx.fillText('P2: WASD', canvas.width / 2, canvas.height / 2 + 63);

  // Settings summary
  ctx.font = '10px Orbitron';
  ctx.fillStyle = '#555';
  const modeStr = opts.wrapMode ? 'WRAP' : 'CLASSIC';
  const puStr = opts.powerUps ? 'ON' : 'OFF';
  const wallStr = opts.closingWalls ? 'ON' : 'OFF';
  ctx.fillText(
    `${modeStr} | POWER-UPS: ${puStr} | WALLS: ${wallStr}`,
    canvas.width / 2,
    canvas.height / 2 + 82,
  );

  // Options hint
  ctx.shadowColor = '#ff0';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ff0';
  ctx.font = '11px Orbitron';
  ctx.fillText('[TAB] OPTIONS', canvas.width / 2, canvas.height / 2 + 100);
  ctx.shadowBlur = 0;

  // Blink
  ctx.shadowColor = '#0ff';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#0ff';
  ctx.font = '14px Orbitron';
  if (Math.sin(s.time * 4) > 0) {
    ctx.fillText('PRESS SPACE', canvas.width / 2, canvas.height / 2 + 125);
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

  visible.forEach((row, i) => {
    const y = startY + i * rowH;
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

  // Footer
  ctx.textAlign = 'center';
  ctx.font = '10px Orbitron';
  ctx.fillStyle = '#555';
  const footY = startY + visible.length * rowH + 20;
  ctx.fillText('UP/DOWN: NAVIGATE    ENTER/LEFT/RIGHT: CHANGE', canvas.width / 2, footY);
  ctx.fillText('ESC: BACK TO TITLE', canvas.width / 2, footY + 18);

  // Decorative corner brackets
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
  const bY = footY + 30;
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
  ctx.fillText(s.winner, canvas.width / 2, canvas.height / 2 - 50);

  // Tally
  ctx.shadowBlur = 0;
  ctx.font = '18px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`P1: ${s.p1Wins}`, canvas.width / 2 - 70, canvas.height / 2);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`P2: ${s.p2Wins}`, canvas.width / 2 + 70, canvas.height / 2);

  // Scores
  ctx.font = '13px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`Score: ${s.p1.score}`, canvas.width / 2 - 70, canvas.height / 2 + 25);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`Score: ${s.p2.score}`, canvas.width / 2 + 70, canvas.height / 2 + 25);

  ctx.font = '13px Orbitron';
  ctx.fillStyle = '#666';
  if (Math.sin(s.time * 4) > 0) {
    ctx.fillText('SPACE FOR NEXT ROUND', canvas.width / 2, canvas.height / 2 + 65);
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

  const isP1 = s.p1Wins >= s.winsNeeded;
  const winColor = isP1 ? '#0ff' : '#f0f';

  ctx.shadowColor = winColor;
  ctx.shadowBlur = 30;
  ctx.fillStyle = winColor;
  ctx.font = 'bold 40px Orbitron';
  ctx.fillText(isP1 ? 'P1 WINS!' : 'P2 WINS!', canvas.width / 2, canvas.height / 2 - 60);

  ctx.font = 'bold 22px Orbitron';
  ctx.fillText('MATCH CHAMPION', canvas.width / 2, canvas.height / 2 - 20);

  // Final tally
  ctx.shadowBlur = 0;
  ctx.font = '18px Orbitron';
  ctx.fillStyle = '#0ff';
  ctx.fillText(`P1: ${s.p1Wins} wins`, canvas.width / 2 - 80, canvas.height / 2 + 20);
  ctx.fillStyle = '#f0f';
  ctx.fillText(`P2: ${s.p2Wins} wins`, canvas.width / 2 + 80, canvas.height / 2 + 20);

  ctx.font = '13px Orbitron';
  ctx.fillStyle = '#666';
  if (Math.sin(s.time * 4) > 0) {
    ctx.fillText('SPACE FOR NEW MATCH', canvas.width / 2, canvas.height / 2 + 65);
  }
}
