import type { Diagnostic } from "../common";
import type { LexerDiagnosticCode, Token } from "../lexer";
import type { ParserDiagnosticCode, ProgramNode } from "../parser";
import type { ItState, SemanticDiagnosticCode, SymbolTable } from "../semantic";

export type DiagnosticCode =
  LexerDiagnosticCode | ParserDiagnosticCode | SemanticDiagnosticCode;

export type AnalysisDiagnostic = Diagnostic<DiagnosticCode>;

export interface AnalysisResult {
  source: string;
  tokens: Token[];
  ast: ProgramNode;
  /** All diagnostics from every stage, ordered by source position. */
  diagnostics: AnalysisDiagnostic[];
  semantic: {
    symbols: SymbolTable;
    it: ItState;
  };
  errorCount: number;
  warningCount: number;
  hasErrors: boolean;
}
