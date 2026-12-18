import type { SourceSpan } from "../common";
import type { TokenType } from "./token-types";

export type TokenValue = string | number | boolean | null;

export interface Token {
  type: TokenType;
  /** Exact source text of the token. */
  lexeme: string;
  /** Decoded literal value (numbers, strings, TROOF and NOOB literals, version). */
  value?: TokenValue;
  span: SourceSpan;
}
