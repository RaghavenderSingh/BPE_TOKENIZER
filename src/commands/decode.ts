import { VocabSerializer } from "../vocab/serializer.js";
import { BPEDecoder } from "../bpe/decoder.js";

export function decodeCommand(args: { vocab: string; ids: string }): void {
  // Validate arguments
  if (!args.vocab) {
    throw new Error("--vocab is required");
  }
  if (!args.ids) {
    throw new Error("Token IDs are required");
  }

  // Parse token IDs
  const ids = args.ids.split(/\s+/).map((id) => {
    const num = parseInt(id, 10);
    if (isNaN(num)) {
      throw new Error(`Invalid token ID: ${id}`);
    }
    return num;
  });

  // Load vocab
  const { vocabulary } = VocabSerializer.loadVocab(args.vocab);

  // Decode
  const decoder = new BPEDecoder(vocabulary);
  const text = decoder.decode(ids);

  console.log(text);
}
