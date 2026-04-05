export class Preprocessor {
  /**
   * Split text into words with space prefixes
   * "hello world" → ["hello", " world"]
   * This matches GPT-style BPE handling of spaces
   */
  splitIntoWords(text: string): string[] {
    // Split on whitespace but preserve punctuation attached to words
    const words = text.split(/\s+/).filter((word) => word.length > 0);

    if (words.length === 0) return [];

    // First word has no space prefix, subsequent words do
    return [words[0], ...words.slice(1).map((word) => " " + word)];
  }

  /**
   * Normalize text
   */
  normalizeText(text: string): string {
    // Normalize unicode whitespace to regular spaces
    let normalized = text.replace(/[\u00A0\u2000-\u200B\uFEFF]/g, " ");

    // Normalize newlines and multiple spaces
    normalized = normalized.replace(/\n+/g, " ").replace(/\s+/g, " ");

    // Trim leading/trailing whitespace
    return normalized.trim();
  }

  /**
   * Get word frequencies from corpus
   * Returns a map of word → frequency count
   */
  getWordFrequencies(text: string): Map<string, number> {
    const normalized = this.normalizeText(text);
    const words = this.splitIntoWords(normalized);

    const frequencies = new Map<string, number>();

    for (const word of words) {
      const count = frequencies.get(word) || 0;
      frequencies.set(word, count + 1);
    }

    return frequencies;
  }

  /**
   * Get character frequencies from text
   * Used for initializing base vocabulary
   */
  getCharFrequencies(text: string): Set<string> {
    const chars = new Set<string>();
    for (const char of text) {
      chars.add(char);
    }
    return chars;
  }
}
