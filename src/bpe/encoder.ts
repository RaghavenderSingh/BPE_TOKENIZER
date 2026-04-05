import { Vocabulary } from "../vocab/vocabulary.js";
import { MergeRules } from "./mergeRules.js";
import { Preprocessor } from "../text/preprocessor.js";

export interface EncodingResult {
  tokens: string[];
  ids: number[];
}

export class BPEEncoder {
  private preprocessor = new Preprocessor();

  constructor(
    private vocabulary: Vocabulary,
    private mergeRules: MergeRules
  ) {}

  /**
   * Encode text to token IDs
   */
  encode(text: string): number[] {
    return this.encodeWithTokens(text).ids;
  }

  /**
   * Encode text and return both tokens and IDs
   */
  encodeWithTokens(text: string): EncodingResult {
    const normalized = this.preprocessor.normalizeText(text);
    const words = this.preprocessor.splitIntoWords(normalized);

    const allTokens: string[] = [];
    const allIds: number[] = [];

    for (const word of words) {
      const wordTokens = this.encodeWord(word);
      allTokens.push(...wordTokens);

      for (const token of wordTokens) {
        let id = this.vocabulary.getId(token);

        // If token not in vocabulary, use <unk> token
        if (id === null) {
          const unkId = this.vocabulary.getId("<|unk|>");
          if (unkId !== null) {
            allIds.push(unkId);
          }
        } else {
          allIds.push(id);
        }
      }
    }

    return {
      tokens: allTokens,
      ids: allIds,
    };
  }

  /**
   * Encode a single word using BPE merges
   * Start with characters, apply merges in order of priority
   */
  private encodeWord(word: string): string[] {
    // Start with individual characters, ensuring all are in vocabulary
    let tokens: string[] = [];

    for (const char of word) {
      if (!this.vocabulary.hasToken(char)) {
        // For unknown characters, use a fallback representation
        // This could be UTF-8 bytes, but for simplicity we'll use the char itself
        // and let the ID lookup handle it
        tokens.push(char);
      } else {
        tokens.push(char);
      }
    }

    // Apply merges in order of priority (lowest rank first)
    const rules = this.mergeRules.getAll();

    for (const rule of rules) {
      const [tokenA, tokenB] = rule.pair;
      const merged = rule.merged;

      // Apply this merge to current tokens
      const newTokens: string[] = [];
      let i = 0;

      while (i < tokens.length) {
        if (
          i < tokens.length - 1 &&
          tokens[i] === tokenA &&
          tokens[i + 1] === tokenB
        ) {
          newTokens.push(merged);
          i += 2;
        } else {
          newTokens.push(tokens[i]);
          i += 1;
        }
      }

      tokens = newTokens;
    }

    return tokens;
  }
}
