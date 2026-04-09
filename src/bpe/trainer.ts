import { Preprocessor } from "../text/preprocessor.js";
import { Vocabulary } from "../vocab/vocabulary.js";
import { MergeRules } from "./mergeRules.js";
import { textToByteTokens } from "../text/byteEncoder.js";

export interface TrainingOptions {
  minFrequency?: number;
  onProgress?: ProgressCallback;
}

export interface MergeFrequency {
  pair: [string, string];
  frequency: number;
}

export interface TrainingResult {
  vocabulary: Vocabulary;
  mergeRules: MergeRules;
  mergeFrequencies: MergeFrequency[];
}

export type ProgressCallback = (
  step: number,
  total: number,
  pair: string
) => void;

export class BPETrainer {
  private preprocessor = new Preprocessor();

  /**
   * Train BPE on a corpus
   */
  train(
    corpus: string,
    targetVocabSize: number,
    options: TrainingOptions = {}
  ): TrainingResult {
    const { minFrequency = 1, onProgress } = options;
    const startTime = Date.now();

    // Step 1: Get word frequencies (convert to byte-mapped tokens)
    const wordFreqs = this.getWordFrequencies(corpus);

    // Step 2: Initialize base vocabulary
    const vocabulary = new Vocabulary();
    
    // Base vocab size is already set in Vocabulary constructor (2 special + 256 bytes)
    const baseVocabSize = vocabulary.size;
    const mergesNeeded = Math.max(0, targetVocabSize - baseVocabSize);
    const mergeFrequencies: MergeFrequency[] = [];

    // Step 3: Perform iterative merges
    const mergeRules = new MergeRules();
    let currentWordFreqs = new Map(wordFreqs);

    for (let step = 0; step < mergesNeeded; step++) {
      // Get current pair frequencies
      const pairFreqs = this.getPairFrequencies(currentWordFreqs);

      if (pairFreqs.size === 0) break;

      // Find best pair
      const bestPair = this.findBestPair(pairFreqs);
      if (!bestPair) break;

      const [tokenA, tokenB] = bestPair;
      const freq = pairFreqs.get(`${tokenA} ${tokenB}`) || 0;

      // Check min-frequency constraint
      if (freq < minFrequency) break;

      const mergedToken = tokenA + tokenB;

      // Add merge rule
      mergeRules.add(tokenA, tokenB);
      vocabulary.addToken(mergedToken);
      mergeFrequencies.push({ pair: [tokenA, tokenB], frequency: freq });

      // Apply merge to word frequencies
      currentWordFreqs = this.applyMerge(currentWordFreqs, tokenA, tokenB);

      // Progress callback
      if (onProgress) {
        const pairStr = `('${tokenA}', '${tokenB}')`;
        onProgress(step + 1, mergesNeeded, `${pairStr} freq=${freq}`);
      }
    }

    const elapsed = Date.now() - startTime;
    if (onProgress) {
      onProgress(
        mergesNeeded,
        mergesNeeded,
        `Complete in ${(elapsed / 1000).toFixed(1)}s`
      );
    }

    return { vocabulary, mergeRules, mergeFrequencies };
  }

  /**
   * Get word frequencies from corpus
   * Each word is stored as a space-separated sequence of byte-mapped tokens
   */
  private getWordFrequencies(corpus: string): Map<string, number> {
    const normalized = this.preprocessor.normalizeText(corpus);
    const words = this.preprocessor.splitIntoWords(normalized);

    const wordFreqs = new Map<string, number>();

    for (const word of words) {
      // Convert raw word to byte-mapped Unicode sequence
      const byteTokens = textToByteTokens(word);
      const key = byteTokens.join(" ");
      wordFreqs.set(key, (wordFreqs.get(key) || 0) + 1);
    }

    return wordFreqs;
  }

  /**
   * Count adjacent pair frequencies weighted by word frequency
   */
  private getPairFrequencies(
    wordFreqs: Map<string, number>
  ): Map<string, number> {
    const pairFreqs = new Map<string, number>();

    for (const [word, wordFreq] of wordFreqs) {
      const tokens = word.split(" ");
      if (tokens.length < 2) continue;

      for (let i = 0; i < tokens.length - 1; i++) {
        const pair = `${tokens[i]} ${tokens[i + 1]}`;
        pairFreqs.set(pair, (pairFreqs.get(pair) || 0) + wordFreq);
      }
    }

    return pairFreqs;
  }

  /**
   * Apply a merge to all words
   */
  private applyMerge(
    wordFreqs: Map<string, number>,
    tokenA: string,
    tokenB: string
  ): Map<string, number> {
    const newWordFreqs = new Map<string, number>();
    const merged = tokenA + tokenB;

    for (const [word, wordFreq] of wordFreqs) {
      const tokens = word.split(" ");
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

      const newWord = newTokens.join(" ");
      newWordFreqs.set(newWord, wordFreq);
    }

    return newWordFreqs;
  }

  /**
   * Find the pair with highest frequency
   */
  private findBestPair(pairFreqs: Map<string, number>): [string, string] | null {
    let maxFreq = -1;
    let bestPair: [string, string] | null = null;

    for (const [pair, freq] of pairFreqs) {
      if (freq > maxFreq) {
        maxFreq = freq;
        const [a, b] = pair.split(" ");
        bestPair = [a, b];
      }
    }

    return bestPair;
  }
}
