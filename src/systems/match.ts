// Match system utilities — currently logic is inline in Game class.
// This module exists for future extraction and testability.

export function getWinsNeeded(roundsIndex: number, roundValues: readonly number[]): number {
  return roundValues[roundsIndex];
}

export function isMatchOver(p1Wins: number, p2Wins: number, winsNeeded: number): boolean {
  return p1Wins >= winsNeeded || p2Wins >= winsNeeded;
}

export function getMatchWinner(
  p1Wins: number,
  p2Wins: number,
  winsNeeded: number,
): string | null {
  if (p1Wins >= winsNeeded) return 'P1';
  if (p2Wins >= winsNeeded) return 'P2';
  return null;
}
