import { describe, it, expect } from 'vitest';
import { isMatchOver, getMatchWinner, getTotalRounds } from '../systems/match.js';
import { ROUND_VALUES } from '../config.js';

describe('getTotalRounds', () => {
  it('returns 3 for 3 Rounds', () => {
    expect(getTotalRounds(0, ROUND_VALUES)).toBe(3);
  });

  it('returns 5 for 5 Rounds', () => {
    expect(getTotalRounds(1, ROUND_VALUES)).toBe(5);
  });

  it('returns 7 for 7 Rounds', () => {
    expect(getTotalRounds(2, ROUND_VALUES)).toBe(7);
  });
});

describe('isMatchOver', () => {
  it('returns true when current round equals total rounds', () => {
    expect(isMatchOver(5, 5)).toBe(true);
  });

  it('returns true when current round exceeds total rounds', () => {
    expect(isMatchOver(6, 5)).toBe(true);
  });

  it('returns false when rounds remain', () => {
    expect(isMatchOver(3, 5)).toBe(false);
  });
});

describe('getMatchWinner', () => {
  it('returns P1 when P1 has higher match score', () => {
    expect(getMatchWinner(350, 200)).toBe('P1');
  });

  it('returns P2 when P2 has higher match score', () => {
    expect(getMatchWinner(150, 400)).toBe('P2');
  });

  it('returns DRAW when scores are equal', () => {
    expect(getMatchWinner(250, 250)).toBe('DRAW');
  });
});
