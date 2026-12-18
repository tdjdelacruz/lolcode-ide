import type { LexerResult } from "./result";
import { Scanner } from "./scanner";

/** Converts LOLCODE source text into tokens. Never throws on bad input. */
export function tokenize(source: string): LexerResult {
  return new Scanner(source).scanTokens();
}
