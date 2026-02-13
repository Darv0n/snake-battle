import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../core/events.js';

describe('EventBus', () => {
  it('emits events to listeners', () => {
    const bus = new EventBus();
    const fn = vi.fn();
    bus.on('roundStarted', fn);
    bus.emit('roundStarted', { round: 1 });
    expect(fn).toHaveBeenCalledWith({ round: 1 });
  });

  it('supports multiple listeners', () => {
    const bus = new EventBus();
    const fn1 = vi.fn();
    const fn2 = vi.fn();
    bus.on('roundStarted', fn1);
    bus.on('roundStarted', fn2);
    bus.emit('roundStarted', { round: 2 });
    expect(fn1).toHaveBeenCalledTimes(1);
    expect(fn2).toHaveBeenCalledTimes(1);
  });

  it('removes listener with off', () => {
    const bus = new EventBus();
    const fn = vi.fn();
    bus.on('roundStarted', fn);
    bus.off('roundStarted', fn);
    bus.emit('roundStarted', { round: 1 });
    expect(fn).not.toHaveBeenCalled();
  });

  it('does not emit to unrelated events', () => {
    const bus = new EventBus();
    const fn = vi.fn();
    bus.on('roundStarted', fn);
    bus.emit('playerDied', { player: {} as never });
    expect(fn).not.toHaveBeenCalled();
  });
});
