import type { LexerDiagnostic } from "./diagnostic";
import type { Token } from "./token";

export interface LexerResult {
  /** Always ends with exactly one EOF token. */
  tokens: Token[];
  diagnostics: LexerDiagnostic[];
}
