import * as fs from "node:fs";
import * as readline from "node:readline";
import { VocabSerializer } from "../vocab/serializer.js";
import { BPEDecoder } from "../bpe/decoder.js";

export async function decodeCommand(args: {
  vocab: string;
  ids?: string;
  file?: string;
}): Promise<void> {
  // Validate arguments
  if (!args.vocab) {
    throw new Error("--vocab is required");
  }

  // Load vocab
  const { vocabulary } = VocabSerializer.loadVocab(args.vocab);
  const decoder = new BPEDecoder(vocabulary);

  const decodeLine = (line: string) => {
    const ids = line
      .trim()
      .split(/\s+/)
      .map((id) => {
        const num = parseInt(id, 10);
        if (isNaN(num)) {
          throw new Error(`Invalid token ID: ${id}`);
        }
        return num;
      });
    const text = decoder.decode(ids);
    console.log(text);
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
        decodeLine(line);
      }
    }
  } else if (args.ids) {
    decodeLine(args.ids);
  } else {
    throw new Error("Either ids or --file is required");
  }
}
