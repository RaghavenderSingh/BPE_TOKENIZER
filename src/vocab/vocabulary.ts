import { getBaseByteTokens } from "../text/byteEncoder.js";

export class Vocabulary {
  private tokenToId: Map<string, number> = new Map();
  private idToToken: string[] = [];

  constructor() {
    // Initialize with special tokens (GPT-2 style)
    this.addTokenInternal("<|endoftext|>");
    this.addTokenInternal("<|pad|>");

    // Initialize with 256 byte tokens
    this.addTokens(getBaseByteTokens());
  }

  /**
   * Internal method to add token and get its ID
   */
  private addTokenInternal(token: string): number {
    if (!this.tokenToId.has(token)) {
      const id = this.idToToken.length;
      this.tokenToId.set(token, id);
      this.idToToken.push(token);
      return id;
    }
    return this.tokenToId.get(token)!;
  }

  /**
   * Add a token to vocabulary and return its ID
   */
  addToken(token: string): number {
    return this.addTokenInternal(token);
  }

  /**
   * Add multiple tokens efficiently
   */
  addTokens(tokens: Iterable<string>): void {
    for (const token of tokens) {
      this.addToken(token);
    }
  }

  /**
   * Get token by ID
   */
  getToken(id: number): string | null {
    return this.idToToken[id] || null;
  }

  /**
   * Get ID for token
   */
  getId(token: string): number | null {
    return this.tokenToId.get(token) || null;
  }

  /**
   * Check if token exists
   */
  hasToken(token: string): boolean {
    return this.tokenToId.has(token);
  }

  /**
   * Get all tokens in order
   */
  getAllTokens(): string[] {
    return [...this.idToToken];
  }

  /**
   * Get vocabulary size
   */
  get size(): number {
    return this.idToToken.length;
  }

  /**
   * Get mapping for serialization
   */
  getTokenToIdMap(): Record<string, number> {
    const map: Record<string, number> = {};
    for (const [token, id] of this.tokenToId) {
      map[token] = id;
    }
    return map;
  }

  /**
   * Load from token->id mapping
   */
  static fromTokenMap(tokenToIdMap: Record<string, number>): Vocabulary {
    const vocab = new Vocabulary();
    vocab.tokenToId.clear();
    vocab.idToToken = [];

    // Sort by ID to ensure correct order
    const entries = Object.entries(tokenToIdMap).sort((a, b) => a[1] - b[1]);

    for (const [token, id] of entries) {
      vocab.tokenToId.set(token, id);
      vocab.idToToken[id] = token;
    }

    return vocab;
  }
}
