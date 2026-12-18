import type { SemanticDiagnostic } from "./diagnostic";
import type { ItState, SymbolTable } from "./types";

export interface SemanticResult {
  diagnostics: SemanticDiagnostic[];
  symbols: SymbolTable;
  /** State of `IT` at the end of the program. */
  it: ItState;
}
