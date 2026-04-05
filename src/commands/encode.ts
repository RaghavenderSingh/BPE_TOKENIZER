import { VocabSerializer } from "../vocab/serializer.js";
import { BPEEncoder } from "../bpe/encoder.js";

export function encodeCommand(args: {
  vocab: string;
  "show-tokens"?: boolean;
  text: string;
}): void {
  // Validate arguments
  if (!args.vocab) {
    throw new Error("--vocab is required");
  }
  if (!args.text) {
    throw new Error("Text to encode is required");
  }

  // Load vocab
  const { vocabulary, mergeRules } = VocabSerializer.loadVocab(args.vocab);

  // Encode
  const encoder = new BPEEncoder(vocabulary, mergeRules);

  if (args["show-tokens"]) {
    const { tokens, ids } = encoder.encodeWithTokens(args.text);
    const formattedTokens = tokens.map((t) => `[${t}]`).join(" ");
    console.log(formattedTokens);
  } else {
    const ids = encoder.encode(args.text);
    console.log(ids.join(" "));
  }
}
