import { Preprocessor } from "../text/preprocessor.js";
import { Vocabulary } from "../vocab/vocabulary.js";
import { MergeRules } from "./mergeRules.js";

export interface TrainingResult {
  vocabulary: Vocabulary;
  mergeRules: MergeRules;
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
    onProgress?: ProgressCallback
  ): TrainingResult {
    const startTime = Date.now();

    // Step 1: Get word frequencies
    const wordFreqs = this.getWordFrequencies(corpus);

    // Step 2: Initialize base vocabulary with all characters
    const vocabulary = new Vocabulary();
    const chars = new Set<string>();

    // Add all characters from corpus
    for (const [word] of wordFreqs) {
      for (const char of word) {
        chars.add(char);
      }
    }

    // Also add common ASCII characters to ensure coverage
    const asciiChars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!\"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
    for (const char of asciiChars) {
      chars.add(char);
    }

    vocabulary.addTokens(chars);

    // Current base vocab size is characters + 2 special tokens
    const baseVocabSize = vocabulary.size;
    const mergesNeeded = Math.max(0, targetVocabSize - baseVocabSize);

    // Step 3: Perform iterative merges
    const mergeRules = new MergeRules();
    let currentWordFreqs = new Map(wordFreqs);

    for (let step = 0; step < mergesNeeded; step++) {
      // Get current pair frequencies
      const pairFreqs = this.getPairFrequencies(currentWordFreqs);

      if (pairFreqs.size === 0) {
        // No more pairs to merge
        break;
      }

      // Find best pair
      const [tokenA, tokenB] = this.findBestPair(pairFreqs);
      const mergedToken = tokenA + tokenB;

      // Add merge rule
      mergeRules.add(tokenA, tokenB);
      vocabulary.addToken(mergedToken);

      // Apply merge to word frequencies
      currentWordFreqs = this.applyMerge(currentWordFreqs, tokenA, tokenB);

      // Progress callback
      if (onProgress) {
        const pair = `('${tokenA}', '${tokenB}')`;
        const freq = pairFreqs.get(`${tokenA} ${tokenB}`) || 0;
        onProgress(step + 1, mergesNeeded, `${pair} freq=${freq}`);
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

    return { vocabulary, mergeRules };
  }

  /**
   * Get word frequencies from corpus
   * Returns word (with space prefix) → frequency
   */
  private getWordFrequencies(
    corpus: string
  ): Map<string, string> {
    const normalized = this.preprocessor.normalizeText(corpus);
    const words = this.preprocessor.splitIntoWords(normalized);

    const wordFreqs = new Map<string, string>();

    for (const word of words) {
      // Split word into characters
      const chars = Array.from(word).join(" ");
      const key = chars;

      if (!wordFreqs.has(key)) {
        wordFreqs.set(key, key);
      }
    }

    // Build frequency map by counting unique words in corpus
    const freqMap = new Map<string, string>();
    const normalized2 = this.preprocessor.normalizeText(corpus);
    const words2 = this.preprocessor.splitIntoWords(normalized2);

    for (const word of words2) {
      const chars = Array.from(word).join(" ");
      freqMap.set(chars, chars);
    }

    return freqMap;
  }

  /**
   * Count adjacent pair frequencies weighted by word frequency
   */
  private getPairFrequencies(
    wordFreqs: Map<string, string>
  ): Map<string, number> {
    const pairFreqs = new Map<string, number>();

    for (const [word] of wordFreqs) {
      const tokens = word.split(" ");

      // Count adjacent pairs
      for (let i = 0; i < tokens.length - 1; i++) {
        const pair = `${tokens[i]} ${tokens[i + 1]}`;
        const count = pairFreqs.get(pair) || 0;
        pairFreqs.set(pair, count + 1);
      }
    }

    return pairFreqs;
  }

  /**
   * Apply a merge to all words
   */
  private applyMerge(
    wordFreqs: Map<string, string>,
    tokenA: string,
    tokenB: string
  ): Map<string, string> {
    const newWordFreqs = new Map<string, string>();
    const merged = tokenA + tokenB;

    for (const [word] of wordFreqs) {
      const tokens = word.split(" ");
      const newTokens = [];

      let i = 0;
      while (i < tokens.length) {
        if (i < tokens.length - 1 && tokens[i] === tokenA && tokens[i + 1] === tokenB) {
          newTokens.push(merged);
          i += 2;
        } else {
          newTokens.push(tokens[i]);
          i += 1;
        }
      }

      const newWord = newTokens.join(" ");
      newWordFreqs.set(newWord, newWord);
    }

    return newWordFreqs;
  }

  /**
   * Find the pair with highest frequency
   */
  private findBestPair(
    pairFreqs: Map<string, number>
  ): [string, string] {
    let maxFreq = 0;
    let bestPair: [string, string] = ["", ""];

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
