import { Vocabulary } from "../vocab/vocabulary.js";

export class BPEDecoder {
  constructor(private vocabulary: Vocabulary) {}

  /**
   * Decode token IDs back to text
   */
  decode(ids: number[]): string {
    const tokens: string[] = [];

    for (const id of ids) {
      const token = this.vocabulary.getToken(id);
      if (token !== null) {
        tokens.push(token);
      }
    }

    return this.joinTokens(tokens);
  }

  /**
   * Decode a single token ID
   */
  decodeToken(id: number): string {
    return this.vocabulary.getToken(id) || "";
  }

  /**
   * Join tokens back into text, handling space prefixes
   */
  private joinTokens(tokens: string[]): string {
    let result = "";

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      // If token starts with space, strip the space and add the content
      if (token.startsWith(" ")) {
        // Add space before the token content (the space was part of the token)
        result += token;
      } else {
        // Token doesn't start with space - concatenate directly
        result += token;
      }
    }

    return result;
  }
}
