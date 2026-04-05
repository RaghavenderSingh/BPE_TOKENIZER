import { VocabSerializer } from "../vocab/serializer.js";

export function statsCommand(args: { vocab: string }): void {
  // Validate arguments
  if (!args.vocab) {
    throw new Error("--vocab is required");
  }

  // Load vocab
  const { vocabulary, mergeRules } = VocabSerializer.loadVocab(args.vocab);

  // Calculate stats
  const vocabSize = vocabulary.size;
  const mergeCount = mergeRules.size();
  const avgTokensPerWord = mergeCount > 0 ? vocabSize / (mergeCount + 1) : 1;

  // Print stats
  console.log(`Vocabulary size: ${vocabSize}`);
  console.log(`Unique merges: ${mergeCount}`);
  console.log(`Avg tokens/word: ${avgTokensPerWord.toFixed(2)}`);

  // Print most common base tokens (first 20 characters)
  const tokens = vocabulary.getAllTokens();
  const baseTokens = tokens.filter((t) => t.length === 1).slice(0, 20);

  if (baseTokens.length > 0) {
    console.log(`\nBase tokens (sample): ${baseTokens.join("")}`);
  }

  // Print some high-rank merged tokens
  const merges = mergeRules.getAll();
  if (merges.length > 0) {
    const sampleMerges = merges.slice(-10);
    console.log(`\nRecent merges (last 10):`);
    for (const merge of sampleMerges) {
      const [a, b] = merge.pair;
      console.log(`  '${a}' + '${b}' = '${merge.merged}'`);
    }
  }
}
