import { describe, it, expect } from 'vitest';
import { isMatchOver, getMatchWinner, getWinsNeeded } from '../systems/match.js';
import { ROUND_VALUES } from '../config.js';

describe('getWinsNeeded', () => {
  it('returns 2 for Best of 3', () => {
    expect(getWinsNeeded(0, ROUND_VALUES)).toBe(2);
  });

  it('returns 3 for Best of 5', () => {
    expect(getWinsNeeded(1, ROUND_VALUES)).toBe(3);
  });

  it('returns 4 for Best of 7', () => {
    expect(getWinsNeeded(2, ROUND_VALUES)).toBe(4);
  });
});

describe('isMatchOver', () => {
  it('returns true when P1 reaches needed wins', () => {
    expect(isMatchOver(3, 1, 3)).toBe(true);
  });

  it('returns true when P2 reaches needed wins', () => {
    expect(isMatchOver(1, 3, 3)).toBe(true);
  });

  it('returns false when neither has enough wins', () => {
    expect(isMatchOver(2, 2, 3)).toBe(false);
  });
});

describe('getMatchWinner', () => {
  it('returns P1 when P1 has enough wins', () => {
    expect(getMatchWinner(3, 1, 3)).toBe('P1');
  });

  it('returns P2 when P2 has enough wins', () => {
    expect(getMatchWinner(1, 3, 3)).toBe('P2');
  });

  it('returns null when match is ongoing', () => {
    expect(getMatchWinner(2, 2, 3)).toBeNull();
  });
});
