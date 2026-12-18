import type { SourceSpan } from "../common";

/** Static types. `UNKNOWN` marks values whose type could not be inferred (e.g. after an error). */
export type SemanticType =
  "NUMBR" | "NUMBAR" | "YARN" | "TROOF" | "NOOB" | "UNKNOWN";

export interface SymbolInfo {
  name: string;
  type: SemanticType;
  initialized: boolean;
  /** Span of the variable name in its `I HAS A` declaration. */
  declarationSpan: SourceSpan;
}

export type SymbolTable = Map<string, SymbolInfo>;

/** Inferred state of the implicit `IT` variable. */
export interface ItState {
  type: SemanticType;
  initialized: boolean;
}
