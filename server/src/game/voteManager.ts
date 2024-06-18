import type { VoteChoice } from '../../../shared/types.js';

export class VoteManager {
  // roundNumber -> (playerId -> choice)
  private votesByRound: Map<number, Map<string, VoteChoice>> = new Map();

  public startRound(roundNumber: number): void {
    this.votesByRound.set(roundNumber, new Map());
  }

  public hasVoted(roundNumber: number, playerId: string): boolean {
    return this.votesByRound.get(roundNumber)?.has(playerId) ?? false;
  }

  public recordVote(roundNumber: number, playerId: string, choice: VoteChoice): boolean {
    let roundVotes = this.votesByRound.get(roundNumber);
    if (!roundVotes) {
      roundVotes = new Map();
      this.votesByRound.set(roundNumber, roundVotes);
    }
    // Strictly immutable once cast
    if (roundVotes.has(playerId)) {
      return false;
    }
    roundVotes.set(playerId, choice);
    return true;
  }

  public getPlayerVote(roundNumber: number, playerId: string): VoteChoice | null {
    return this.votesByRound.get(roundNumber)?.get(playerId) ?? null;
  }

  public getVotedCount(roundNumber: number): number {
    return this.votesByRound.get(roundNumber)?.size ?? 0;
  }

  public reset(): void {
    this.votesByRound.clear();
  }
}
