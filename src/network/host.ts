import type { MatchState, GameOptions, Direction } from '../types.js';
import type { NetworkConnection, NetworkMessage } from './connection.js';

const STATE_SEND_INTERVAL = 100; // ms between state snapshots (~10/sec)

/**
 * Host: runs the authoritative Game instance and sends state snapshots.
 * Guest inputs are applied as direction changes to P2.
 */
export class NetworkHost {
  private conn: NetworkConnection;
  private lastStateSend = 0;
  private _guestDir: Direction | null = null;

  constructor(conn: NetworkConnection) {
    this.conn = conn;
    this.conn.onMessage = (msg: NetworkMessage) => this.handleMessage(msg);
  }

  /** Get and consume the latest guest direction input */
  consumeGuestDirection(): Direction | null {
    const dir = this._guestDir;
    this._guestDir = null;
    return dir;
  }

  /** Send a state snapshot if enough time has passed */
  sendState(state: MatchState, opts: GameOptions): void {
    const now = performance.now();
    if (now - this.lastStateSend < STATE_SEND_INTERVAL) return;
    this.lastStateSend = now;

    if (this.conn.status !== 'connected') return;

    // Serialize a minimal state snapshot (strip functions, circular refs)
    this.conn.send({
      type: 'state',
      state: this.serializeState(state),
      opts,
    });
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
    if (msg.type === 'input') {
      this._guestDir = msg.dir;
    } else if (msg.type === 'start') {
      // Guest pressed start — handled by main.ts
    }
  }

  /**
   * Strip non-serializable data from MatchState.
   * MatchState is already plain objects, but we clone to avoid
   * modifying the live state.
   */
  private serializeState(state: MatchState): MatchState {
    // JSON round-trip strips undefined, clones cleanly
    return JSON.parse(JSON.stringify(state));
  }
}
