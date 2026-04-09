import { TextEncoder, TextDecoder } from "node:util";

export function getByteToUnicodeMap(): Map<number, string> {
  const bs: number[] = [
    ...range(ord("!"), ord("~") + 1),
    ...range(ord("¡"), ord("¬") + 1),
    ...range(ord("®"), ord("ÿ") + 1),
  ];
  const cs: number[] = [...bs];
  let n = 0;
  for (let b = 0; b < 256; b++) {
    if (!bs.includes(b)) {
      bs.push(b);
      cs.push(256 + n);
      n++;
    }
  }
  const result = new Map<number, string>();
  for (let i = 0; i < bs.length; i++) {
    result.set(bs[i], String.fromCharCode(cs[i]));
  }
  return result;
}

function range(start: number, end: number): number[] {
  const res = [];
  for (let i = start; i < end; i++) res.push(i);
  return res;
}

function ord(char: string): number {
  return char.charCodeAt(0);
}

const byteToUnicode = getByteToUnicodeMap();
const unicodeToByte = new Map<string, number>();
for (const [byte, char] of byteToUnicode) {
  unicodeToByte.set(char, byte);
}

export function textToByteTokens(text: string): string[] {
  const bytes = new TextEncoder().encode(text);
  return Array.from(bytes).map((b) => byteToUnicode.get(Number(b))!);
}

export function byteTokensToText(tokens: string[]): string {
  const bytes = new Uint8Array(tokens.map((t) => unicodeToByte.get(t)!));
  return new TextDecoder().decode(bytes);
}

export function getBaseByteTokens(): string[] {
  return Array.from(byteToUnicode.values());
}
