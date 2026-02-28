import type { Direction, MatchState, GameOptions } from '../types.js';

// ---- Network Messages ----

export interface InputMessage {
  type: 'input';
  dir: Direction;
}

export interface StateMessage {
  type: 'state';
  state: MatchState;
  opts: GameOptions;
}

export interface PingMessage {
  type: 'ping';
  ts: number;
}

export interface PongMessage {
  type: 'pong';
  ts: number;
}

export interface StartMessage {
  type: 'start';
}

export type NetworkMessage = InputMessage | StateMessage | PingMessage | PongMessage | StartMessage;

// ---- Connection Interface ----

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface NetworkConnection {
  status: ConnectionStatus;
  ping: number;
  send(msg: NetworkMessage): void;
  onMessage: ((msg: NetworkMessage) => void) | null;
  onStatusChange: ((status: ConnectionStatus) => void) | null;
  close(): void;
}
