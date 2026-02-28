import type { MatchState, GameOptions, Direction } from '../types.js';
import type { NetworkConnection, NetworkMessage } from './connection.js';

/**
 * Guest: receives state snapshots from host and sends direction inputs.
 * Does not run any game logic — pure display + input forwarding.
 */
export class NetworkGuest {
  private conn: NetworkConnection;
  private _latestState: MatchState | null = null;
  private _latestOpts: GameOptions | null = null;
  private _startRequested = false;

  constructor(conn: NetworkConnection) {
    this.conn = conn;
    this.conn.onMessage = (msg: NetworkMessage) => this.handleMessage(msg);
  }

  /** Send a direction input to the host */
  sendDirection(dir: Direction): void {
    this.conn.send({ type: 'input', dir });
  }

  /** Send a start/space press to the host */
  sendStart(): void {
    this.conn.send({ type: 'start' });
  }

  /** Get the latest state snapshot (consumed on read) */
  consumeState(): { state: MatchState; opts: GameOptions } | null {
    if (!this._latestState || !this._latestOpts) return null;
    const result = { state: this._latestState, opts: this._latestOpts };
    this._latestState = null;
    this._latestOpts = null;
    return result;
  }

  /** Check if a start was requested from host side */
  consumeStartRequest(): boolean {
    const r = this._startRequested;
    this._startRequested = false;
    return r;
  }

  get ping(): number {
    return this.conn.ping;
  }

  get connected(): boolean {
    return this.conn.status === 'connected';
  }

  close(): void {
    this.conn.close();
  }

  private handleMessage(msg: NetworkMessage): void {
    if (msg.type === 'state') {
      this._latestState = msg.state;
      this._latestOpts = msg.opts;
    } else if (msg.type === 'start') {
      this._startRequested = true;
    }
  }
}
