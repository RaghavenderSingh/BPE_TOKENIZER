import * as fs from "fs";
import { BPETrainer } from "../bpe/trainer.js";
import { VocabSerializer } from "../vocab/serializer.js";

export async function trainCommand(args: {
  corpus: string;
  "vocab-size": number;
  save: string;
}): Promise<void> {
  // Validate arguments
  if (!args.corpus) {
    throw new Error("--corpus is required");
  }
  if (!args["vocab-size"]) {
    throw new Error("--vocab-size is required");
  }
  if (!args.save) {
    throw new Error("--save is required");
  }

  // Read corpus
  if (!fs.existsSync(args.corpus)) {
    throw new Error(`Corpus file not found: ${args.corpus}`);
  }

  console.log(`Reading corpus from: ${args.corpus}`);
  const corpus = fs.readFileSync(args.corpus, "utf-8");
  console.log(`Corpus size: ${corpus.length} bytes`);

  // Train
  console.log(`Training BPE with target vocab size: ${args["vocab-size"]}`);
  const trainer = new BPETrainer();

  const startTime = Date.now();
  const { vocabulary, mergeRules } = trainer.train(
    corpus,
    args["vocab-size"],
    (step, total, pair) => {
      if (step % 100 === 0 || step === total) {
        process.stderr.write(`\rMerge ${step}/${total}: ${pair}`);
      }
    }
  );
  const elapsed = Date.now() - startTime;

  process.stderr.write("\n");

  // Save
  console.log(`Saving vocabulary to: ${args.save}`);
  VocabSerializer.saveVocab(vocabulary, mergeRules, args.save);

  // Print summary
  const originalTokens = corpus.split(/\s+/).length;
  const compressionRatio = originalTokens / mergeRules.size();

  console.log(`\n✓ Training complete!`);
  console.log(`  Vocabulary size: ${vocabulary.size}`);
  console.log(`  Merge rules: ${mergeRules.size()}`);
  console.log(`  Time: ${(elapsed / 1000).toFixed(1)}s`);
  console.log(`  Estimated compression: ${compressionRatio.toFixed(1)}x`);
}
