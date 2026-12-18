import { TokenType } from "./token-types";

/** Single-word keywords. Keywords are case-sensitive. */
const SINGLE_WORD: Readonly<Record<string, TokenType>> = {
  HAI: TokenType.HAI,
  KTHXBYE: TokenType.KTHXBYE,
  ITZ: TokenType.ITZ,
  R: TokenType.R,
  VISIBLE: TokenType.VISIBLE,
  GIMMEH: TokenType.GIMMEH,
  IT: TokenType.IT,
  WIN: TokenType.WIN,
  FAIL: TokenType.FAIL,
  NOOB: TokenType.NOOB,
  NOT: TokenType.NOT,
  DIFFRINT: TokenType.DIFFRINT,
  AN: TokenType.AN,
  OIC: TokenType.OIC,
};

/**
 * Multi-word keywords. Words may be separated by any run of spaces/tabs.
 * Sorted longest-first so that the longest phrase wins.
 */
const MULTI_WORD: ReadonlyArray<readonly [string, TokenType]> = (
  [
    ["QUOSHUNT OF", TokenType.QUOSHUNT_OF],
    ["PRODUKT OF", TokenType.PRODUKT_OF],
    ["SMALLR OF", TokenType.SMALLR_OF],
    ["BOTH SAEM", TokenType.BOTH_SAEM],
    ["EITHER OF", TokenType.EITHER_OF],
    ["I HAS A", TokenType.I_HAS_A],
    ["BOTH OF", TokenType.BOTH_OF],
    ["BIGGR OF", TokenType.BIGGR_OF],
    ["DIFF OF", TokenType.DIFF_OF],
    ["SUM OF", TokenType.SUM_OF],
    ["MOD OF", TokenType.MOD_OF],
    ["WON OF", TokenType.WON_OF],
    ["YA RLY", TokenType.YA_RLY],
    ["NO WAI", TokenType.NO_WAI],
    ["O RLY?", TokenType.O_RLY],
  ] as const
)
  .slice()
  .sort((a, b) => b[0].length - a[0].length);

/** Every keyword spelling the lexer recognizes, e.g. for syntax highlighting. */
export const KEYWORD_PHRASES: readonly string[] = [
  ...MULTI_WORD.map(([phrase]) => phrase),
  ...Object.keys(SINGLE_WORD),
];

export function getSingleWordKeyword(word: string): TokenType | undefined {
  return Object.hasOwn(SINGLE_WORD, word) ? SINGLE_WORD[word] : undefined;
}

export function isIdentifierStart(c: string | undefined): boolean {
  return c !== undefined && /^[A-Za-z]$/.test(c);
}

export function isIdentifierPart(c: string | undefined): boolean {
  return c !== undefined && /^[A-Za-z0-9_]$/.test(c);
}

const isInlineSpace = (c: string | undefined) => c === " " || c === "\t";

/** Tries every multi-word keyword at `offset`; returns the first (longest) match. */
export function matchMultiWordKeyword(
  source: string,
  offset: number,
): { type: TokenType; end: number } | undefined {
  for (const [phrase, type] of MULTI_WORD) {
    const end = matchPhrase(source, offset, phrase);
    if (end !== undefined) return { type, end };
  }
  return undefined;
}

function matchPhrase(
  source: string,
  offset: number,
  phrase: string,
): number | undefined {
  let i = offset;
  for (const ch of phrase) {
    if (ch === " ") {
      if (!isInlineSpace(source[i])) return undefined;
      while (isInlineSpace(source[i])) i++;
    } else {
      if (source[i] !== ch) return undefined;
      i++;
    }
  }
  return isIdentifierPart(source[i]) ? undefined : i;
}
