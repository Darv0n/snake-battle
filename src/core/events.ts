import type { GameEventMap } from '../types.js';

type Listener<T> = (data: T) => void;

export class EventBus {
  private listeners = new Map<string, Listener<never>[]>();

  on<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): void {
    const list = this.listeners.get(event) ?? [];
    list.push(listener as Listener<never>);
    this.listeners.set(event, list);
  }

  off<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): void {
    const list = this.listeners.get(event);
    if (!list) return;
    const idx = list.indexOf(listener as Listener<never>);
    if (idx >= 0) list.splice(idx, 1);
  }

  emit<K extends keyof GameEventMap>(event: K, data: GameEventMap[K]): void {
    const list = this.listeners.get(event);
    if (!list) return;
    for (const fn of list) {
      (fn as Listener<GameEventMap[K]>)(data);
    }
  }
}
