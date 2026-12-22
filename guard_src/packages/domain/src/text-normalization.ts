const COMBINING_MARKS = /[\u0300-\u036f]/g;
const HASHTAG_BOUNDARY = /#/g;
const SEPARATORS = /[\p{P}\p{S}]+/gu;
const WHITESPACE = /\s+/g;

export function normalizeText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .replace(HASHTAG_BOUNDARY, " ")
    .replace(SEPARATORS, " ")
    .toLocaleLowerCase("en-US")
    .replace(WHITESPACE, " ")
    .trim();
}

export function normalizeRuleValue(input: string): string {
  return normalizeText(input);
}

export function tokenizeNormalizedText(input: string): string[] {
  if (input.length === 0) {
    return [];
  }

  return input.split(" ");
}

export function stableContentFingerprint(input: string): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;

  for (const character of input) {
    hash ^= BigInt(character.codePointAt(0) ?? 0);
    hash = BigInt.asUintN(64, hash * prime);
  }

  return hash.toString(16).padStart(16, "0");
}
