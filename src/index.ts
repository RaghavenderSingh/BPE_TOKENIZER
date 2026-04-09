import { trainCommand } from "./commands/train.js";
import { encodeCommand } from "./commands/encode.js";
import { decodeCommand } from "./commands/decode.js";
import { benchmarkCommand } from "./commands/benchmark.js";

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const parsed = parseArgs(args.slice(1));

  try {
    switch (command) {
      case "train":
        await trainCommand(parsed as any);
        break;
      case "encode":
        await encodeCommand(parsed as any);
        break;
      case "decode":
        await decodeCommand(parsed as any);
        break;
      case "benchmark":
        await benchmarkCommand(parsed as any);
        break;
      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        process.exit(1);
    }
  } catch (error: any) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

function parseArgs(args: string[]): Record<string, any> {
  const result: Record<string, any> = {};
  const positional: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const nextArg = args[i + 1];
      if (nextArg && !nextArg.startsWith("--")) {
        result[key] = isNaN(Number(nextArg)) ? nextArg : Number(nextArg);
        i++;
      } else {
        result[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }

  // Map positionals to key arguments if missing
  if (positional.length > 0) {
    if (!result.text && !result.ids) {
      result.text = positional.join(" ");
      result.ids = positional.join(" ");
    }
  }

  return result;
}

function printHelp() {
  console.log(`
Byte-Level BPE Tokenizer CLI (v2.0)

Usage: bpe <command> [options]

Commands:
  train       Train a new vocabulary on a text corpus
  encode      Encode text into token IDs
  decode      Decode token IDs back into text
  benchmark   Run performance and compression analysis

Options for 'train':
  --corpus <file>        Path to text corpus
  --vocab-size <num>     Target vocabulary size
  --save <file>          Save vocab to file
  [--min-frequency <n>]  Minimum pair frequency (default: 1)

Options for 'encode':
  --vocab <file>         Path to vocab file
  --text <string>        Text to encode (or use positional args)
  [--file <path>]        Read from file instead of string
  [--show-tokens]        Show tokens instead of IDs

Options for 'decode':
  --vocab <file>         Path to vocab file
  --ids <string>         Token IDs (or use positional args)
  [--file <path>]        Read ID sequences from file (one per line)

Example:
  bpe train --corpus data.txt --vocab-size 5000 --save vocab.json
  bpe encode --vocab vocab.json "Hello world"
  bpe encode --vocab vocab.json --file test.txt > encoded.txt
  bpe benchmark --corpus data.txt --vocab-size 1000
`);
}

main();
