import type { Direction, InputSource, Player } from '../types.js';

export class KeyboardInput implements InputSource {
  private pending: Direction | null = null;
  private upKey: string;
  private downKey: string;
  private leftKey: string;
  private rightKey: string;
  private matchCase: boolean;

  constructor(upKey: string, downKey: string, leftKey: string, rightKey: string, matchCase = true) {
    this.upKey = upKey;
    this.downKey = downKey;
    this.leftKey = leftKey;
    this.rightKey = rightKey;
    this.matchCase = matchCase;
  }

  handleKeyDown(key: string): boolean {
    const k = this.matchCase ? key : key.toLowerCase();
    const up = this.matchCase ? this.upKey : this.upKey.toLowerCase();
    const down = this.matchCase ? this.downKey : this.downKey.toLowerCase();
    const left = this.matchCase ? this.leftKey : this.leftKey.toLowerCase();
    const right = this.matchCase ? this.rightKey : this.rightKey.toLowerCase();

    if (k === up) {
      this.pending = { x: 0, y: -1 };
      return true;
    }
    if (k === down) {
      this.pending = { x: 0, y: 1 };
      return true;
    }
    if (k === left) {
      this.pending = { x: -1, y: 0 };
      return true;
    }
    if (k === right) {
      this.pending = { x: 1, y: 0 };
      return true;
    }
    return false;
  }

  getDirection(): Direction | null {
    const dir = this.pending;
    this.pending = null;
    return dir;
  }
}

export function applyDirection(player: Player, dir: Direction): void {
  if (!player.alive) return;

  let target = dir;
  if (player.effects.reverse > 0) {
    target = { x: (-dir.x) as Direction['x'], y: (-dir.y) as Direction['y'] };
  }
  // Anti-180: don't allow reversing into current direction
  if (target.x === -player.dir.x && target.y === -player.dir.y) return;
  player.nextDir = target;
}
