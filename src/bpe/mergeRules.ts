export interface MergeRule {
  pair: [string, string];
  merged: string;
  rank: number;
}

export class MergeRules {
  private rules: MergeRule[] = [];
  private pairToRank: Map<string, number> = new Map();

  /**
   * Add a merge rule
   * @param tokenA First token in pair
   * @param tokenB Second token in pair
   */
  add(tokenA: string, tokenB: string): void {
    const rank = this.rules.length;
    const pairKey = `${tokenA} ${tokenB}`;

    const rule: MergeRule = {
      pair: [tokenA, tokenB],
      merged: tokenA + tokenB,
      rank,
    };

    this.rules.push(rule);
    this.pairToRank.set(pairKey, rank);
  }

  /**
   * Get rank of a pair (lower = learned first = higher priority)
   */
  getRank(tokenA: string, tokenB: string): number | null {
    const pairKey = `${tokenA} ${tokenB}`;
    return this.pairToRank.get(pairKey) ?? null;
  }

  /**
   * Check if pair has a merge rule
   */
  hasRule(tokenA: string, tokenB: string): boolean {
    const pairKey = `${tokenA} ${tokenB}`;
    return this.pairToRank.has(pairKey);
  }

  /**
   * Get the merged token from a pair
   */
  getMerged(tokenA: string, tokenB: string): string | null {
    const pairKey = `${tokenA} ${tokenB}`;
    const rank = this.pairToRank.get(pairKey);
    if (rank !== undefined) {
      return this.rules[rank].merged;
    }
    return null;
  }

  /**
   * Get all rules
   */
  getAll(): MergeRule[] {
    return [...this.rules];
  }

  /**
   * Get number of rules
   */
  size(): number {
    return this.rules.length;
  }

  /**
   * Get merge rules as pairs in order
   */
  getPairs(): Array<[string, string]> {
    return this.rules.map((r) => r.pair);
  }

  /**
   * Check if empty
   */
  isEmpty(): boolean {
    return this.rules.length === 0;
  }
}
