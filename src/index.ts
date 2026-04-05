#!/usr/bin/env node

import { trainCommand } from "./commands/train.js";
import { encodeCommand } from "./commands/encode.js";
import { decodeCommand } from "./commands/decode.js";
import { statsCommand } from "./commands/stats.js";

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    printHelp();
    process.exit(0);
  }

  const command = args[0];

  try {
    switch (command) {
      case "train":
        await handleTrain(args.slice(1));
        break;
      case "encode":
        handleEncode(args.slice(1));
        break;
      case "decode":
        handleDecode(args.slice(1));
        break;
      case "stats":
        handleStats(args.slice(1));
        break;
      case "--help":
      case "-h":
        printHelp();
        break;
      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

async function handleTrain(args: string[]) {
  const parsed = parseArgs(args);

  if (!parsed.corpus || !parsed["vocab-size"] || !parsed.save) {
    console.error("Usage: bpe train --corpus <file> --vocab-size <number> --save <file>");
    process.exit(1);
  }

  await trainCommand({
    corpus: parsed.corpus,
    "vocab-size": parseInt(parsed["vocab-size"]),
    save: parsed.save,
  });
}

function handleEncode(args: string[]) {
  const parsed = parseArgs(args);

  if (!parsed.vocab || !parsed.text) {
    // Try to get text from remaining args
    const textStart = args.indexOf("--vocab") + 2;
    if (textStart < args.length) {
      parsed.text = args.slice(textStart).join(" ");
    }
  }

  if (!parsed.vocab) {
    console.error("Usage: bpe encode --vocab <file> [--show-tokens] <text>");
    process.exit(1);
  }

  // If text is still empty, get it from the last positional argument
  if (!parsed.text) {
    // Find the position after all --flags
    let lastFlagIndex = -1;
    for (let i = 0; i < args.length; i++) {
      if (args[i].startsWith("--")) {
        lastFlagIndex = i + 1;
      }
    }

    if (lastFlagIndex < args.length) {
      parsed.text = args.slice(lastFlagIndex).join(" ");
    }
  }

  if (!parsed.text) {
    console.error("Usage: bpe encode --vocab <file> [--show-tokens] <text>");
    process.exit(1);
  }

  encodeCommand({
    vocab: parsed.vocab,
    "show-tokens": "show-tokens" in parsed,
    text: parsed.text,
  });
}

function handleDecode(args: string[]) {
  const parsed = parseArgs(args);

  if (!parsed.vocab) {
    console.error("Usage: bpe decode --vocab <file> <token_ids>");
    process.exit(1);
  }

  // Get remaining arguments as token IDs
  let ids = "";
  let skipNext = false;
  for (let i = 0; i < args.length; i++) {
    if (skipNext) {
      skipNext = false;
      continue;
    }

    if (args[i] === "--vocab") {
      skipNext = true;
      continue;
    }

    if (!args[i].startsWith("--")) {
      ids = args.slice(i).join(" ");
      break;
    }
  }

  if (!ids) {
    console.error("Usage: bpe decode --vocab <file> <token_ids>");
    process.exit(1);
  }

  decodeCommand({
    vocab: parsed.vocab,
    ids,
  });
}

function handleStats(args: string[]) {
  const parsed = parseArgs(args);

  if (!parsed.vocab) {
    console.error("Usage: bpe stats --vocab <file>");
    process.exit(1);
  }

  statsCommand({
    vocab: parsed.vocab,
  });
}

function parseArgs(args: string[]): Record<string, string> {
  const parsed: Record<string, string> = {};
  let i = 0;

  while (i < args.length) {
    if (args[i].startsWith("--")) {
      const key = args[i].substring(2);

      if (key === "show-tokens") {
        parsed[key] = "true";
        i++;
      } else if (i + 1 < args.length && !args[i + 1].startsWith("--")) {
        parsed[key] = args[i + 1];
        i += 2;
      } else {
        i++;
      }
    } else if (args[i].startsWith("-")) {
      const key = args[i].substring(1);

      if (i + 1 < args.length && !args[i + 1].startsWith("-")) {
        parsed[key] = args[i + 1];
        i += 2;
      } else {
        i++;
      }
    } else {
      // Positional argument
      if (!parsed.text) {
        parsed.text = args[i];
      }
      i++;
    }
  }

  return parsed;
}

function printHelp() {
  console.log(`BPE Tokenizer — Byte Pair Encoding for GPT-style tokenization

Usage: bpe <command> [options]

Commands:

  train                  Train BPE on a corpus
    --corpus <file>        Path to corpus file
    --vocab-size <num>     Target vocabulary size
    --save <file>          Save vocab to file

  encode                 Encode text to token IDs
    --vocab <file>         Path to vocab file
    [--show-tokens]        Show human-readable tokens
    <text>                 Text to encode

  decode                 Decode token IDs to text
    --vocab <file>         Path to vocab file
    <token_ids>            Space-separated token IDs

  stats                  Show vocabulary statistics
    --vocab <file>         Path to vocab file

Examples:

  bpe train --corpus data/corpus.txt --vocab-size 5000 --save vocab.json
  bpe encode --vocab vocab.json "Hello, how are you?"
  bpe encode --vocab vocab.json --show-tokens "Hello world"
  bpe decode --vocab vocab.json "15496 11 703"
  bpe stats --vocab vocab.json`);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
