import * as fs from "node:fs";
import * as readline from "node:readline";
import { VocabSerializer } from "../vocab/serializer.js";
import { BPEEncoder } from "../bpe/encoder.js";

export async function encodeCommand(args: {
  vocab: string;
  "show-tokens"?: boolean;
  text?: string;
  file?: string;
}): Promise<void> {
  // Validate arguments
  if (!args.vocab) {
    throw new Error("--vocab is required");
  }

  // Load vocab
  const { vocabulary, mergeRules } = VocabSerializer.loadVocab(args.vocab);
  const encoder = new BPEEncoder(vocabulary, mergeRules);

  const encodeLine = (line: string) => {
    if (args["show-tokens"]) {
      const { tokens } = encoder.encodeWithTokens(line);
      console.log(tokens.map((t) => `[${t}]`).join(" "));
    } else {
      const ids = encoder.encode(line);
      console.log(ids.join(" "));
    }
  };

  if (args.file) {
    if (!fs.existsSync(args.file)) {
      throw new Error(`File not found: ${args.file}`);
    }
    const rl = readline.createInterface({
      input: fs.createReadStream(args.file),
      terminal: false,
    });

    for await (const line of rl) {
      if (line.trim()) {
        encodeLine(line);
      }
    }
  } else if (args.text) {
    encodeLine(args.text);
  } else {
    throw new Error("Either --text or --file is required");
  }
}
