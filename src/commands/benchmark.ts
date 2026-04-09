import * as fs from "node:fs";
import * as readline from "node:readline";
import { TextEncoder, TextDecoder } from "node:util";
import { BPETrainer } from "../bpe/trainer.js";
import { BPEEncoder } from "../bpe/encoder.js";
import { Preprocessor } from "../text/preprocessor.js";
import { textToByteTokens } from "../text/byteEncoder.js";

export async function benchmarkCommand(args: {
  corpus: string;
  "vocab-size": number;
}): Promise<void> {
  // Validate arguments
  if (!args.corpus) {
    throw new Error("--corpus is required");
  }
  if (!args["vocab-size"]) {
    throw new Error("--vocab-size is required");
  }

  // Read corpus
  if (!fs.existsSync(args.corpus)) {
    throw new Error(`Corpus file not found: ${args.corpus}`);
  }

  const corpus = fs.readFileSync(args.corpus, "utf-8");
  const preprocessor = new Preprocessor();

  // Train
  const trainer = new BPETrainer();
  const { vocabulary, mergeRules, mergeFrequencies } = trainer.train(
    corpus,
    args["vocab-size"]
  );

  // Compute statistics
  const normalized = preprocessor.normalizeText(corpus);
  const words = preprocessor.splitIntoWords(normalized);
  const encoder = new BPEEncoder(vocabulary, mergeRules);
  const encoded = words.flatMap((w) => encoder.encode(w));

  // Count total bytes and characters (char-level baseline)
  const totalBytes = new TextEncoder().encode(corpus).length;
  const totalChars = [...corpus].length;

  const totalTokens = encoded.length;
  const tokensPerWord = totalTokens / words.length;
  const compressionRatio = totalChars / totalTokens;

  // Print results
  const padRight = (str: string, len: number) => str.padEnd(len);
  const formatNum = (num: number) => num.toLocaleString();

  console.log(`\n┌─────────────────────────────────────────────────────────┐`);
  console.log(`│ BPE TOKENIZER BENCHMARK                                 │`);
  console.log(`├─────────────────────────────────────────────────────────┤`);
  console.log(`│ Corpus size:        ${padRight(formatNum(totalBytes) + " bytes (" + formatNum(totalChars) + " chars)", 36)}│`);
  console.log(`│ Total words:        ${padRight(formatNum(words.length), 36)}│`);
  console.log(`│ Vocabulary size:    ${padRight(formatNum(vocabulary.size), 36)}│`);
  console.log(`│ Total merge rules:  ${padRight(formatNum(mergeRules.size()), 36)}│`);
  console.log(`├─────────────────────────────────────────────────────────┤`);
  console.log(`│ COMPRESSION METRICS (vs Unicode Character Baseline)     │`);
  console.log(`├─────────────────────────────────────────────────────────┤`);
  console.log(`│ Total tokens:       ${padRight(formatNum(totalTokens), 36)}│`);
  console.log(`│ Tokens per word:    ${padRight(tokensPerWord.toFixed(2), 36)}│`);
  console.log(`│ Compression ratio:  ${padRight(compressionRatio.toFixed(2) + "x", 36)}│`);
  console.log(`├─────────────────────────────────────────────────────────┤`);
  console.log(`│ TOP MERGE RULES                                         │`);
  console.log(`├──────────────────────────────┬──────────────────────────┤`);
  console.log(`│ Pair                         │ Frequency                │`);
  console.log(`├──────────────────────────────┼──────────────────────────┤`);
  
  mergeFrequencies.slice(-10).reverse().forEach(({ pair, frequency }) => {
    const pairStr = `'${pair[0]}' + '${pair[1]}'`;
    console.log(`│ ${padRight(pairStr, 29)}│ ${padRight(formatNum(frequency), 25)}│`);
  });
  
  console.log(`└──────────────────────────────┴──────────────────────────┘`);
}
