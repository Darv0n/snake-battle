// Match system utilities — scoring and round management.

export function getTotalRounds(roundsIndex: number, roundValues: readonly number[]): number {
  return roundValues[roundsIndex];
}

export function isMatchOver(currentRound: number, totalRounds: number): boolean {
  return currentRound >= totalRounds;
}

export function getMatchWinner(
  p1MatchScore: number,
  p2MatchScore: number,
): string {
  if (p1MatchScore > p2MatchScore) return 'P1';
  if (p2MatchScore > p1MatchScore) return 'P2';
  return 'DRAW';
}
