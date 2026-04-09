import { Vocabulary } from "./vocabulary.js";
import { MergeRules } from "../bpe/mergeRules.js";
import * as fs from "node:fs";
import * as path from "node:path";

export interface VocabFile {
  version: string;
  vocabSize: number;
  tokenToId: Record<string, number>;
  mergeRules: Array<[string, string]>;
}

export class VocabSerializer {
  /**
   * Save vocabulary and merge rules to JSON file
   */
  static saveVocab(
    vocab: Vocabulary,
    rules: MergeRules,
    filePath: string
  ): void {
    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const vocabFile: VocabFile = {
      version: "2.0",
      vocabSize: vocab.size,
      tokenToId: vocab.getTokenToIdMap(),
      mergeRules: rules.getPairs(),
    };

    fs.writeFileSync(filePath, JSON.stringify(vocabFile, null, 2), "utf-8");
  }

  /**
   * Load vocabulary and merge rules from JSON file
   */
  static loadVocab(
    filePath: string
  ): { vocabulary: Vocabulary; mergeRules: MergeRules } {
    const data = fs.readFileSync(filePath, "utf-8");
    const vocabFile: VocabFile = JSON.parse(data);

    // Version guard
    if (vocabFile.version !== "2.0") {
      throw new Error(
        `Unsupported vocab version ${vocabFile.version}. Re-train with current code (v2.0+).`
      );
    }

    // Reconstruct vocabulary
    const vocabulary = Vocabulary.fromTokenMap(vocabFile.tokenToId);

    // Reconstruct merge rules
    const mergeRules = new MergeRules();
    for (const [tokenA, tokenB] of vocabFile.mergeRules) {
      mergeRules.add(tokenA, tokenB);
    }

    return { vocabulary, mergeRules };
  }
}
